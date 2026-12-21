import "server-only";

import { getMonitoredServices, type MonitoredService } from "@/lib/status/services";

export type ServiceState = "up" | "degraded" | "down";

export type ServiceStatus = MonitoredService & {
  state: ServiceState;
  httpStatus: number | null;
  latencyMs: number | null;
  note: string;
};

export type StatusSnapshot = {
  checkedAt: string;
  services: ServiceStatus[];
};

const TIMEOUT_MS = 8000;
const SLOW_MS = 3000;
// 여러 사람이 동시에 열어도 대상 서비스에 요청이 몰리지 않도록 결과를 잠깐 재사용한다.
const CACHE_MS = 15_000;

async function probeService(service: MonitoredService): Promise<ServiceStatus> {
  const startedAt = Date.now();
  try {
    const response = await fetch(service.url, {
      cache: "no-store",
      redirect: "follow",
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: { "user-agent": "comet-status-check" },
    });
    const latencyMs = Date.now() - startedAt;
    await response.body?.cancel();

    const base = { ...service, httpStatus: response.status, latencyMs };
    if (response.ok) {
      return latencyMs > SLOW_MS
        ? { ...base, state: "degraded", note: "응답 지연" }
        : { ...base, state: "up", note: "정상" };
    }
    if (response.status === 401 || response.status === 403) {
      return { ...base, state: "degraded", note: "접근 제한됨" };
    }
    return { ...base, state: "down", note: "오류 응답" };
  } catch (error) {
    const timedOut = error instanceof Error && error.name === "TimeoutError";
    return {
      ...service,
      state: "down",
      httpStatus: null,
      latencyMs: null,
      note: timedOut ? "응답 시간 초과" : "연결 실패",
    };
  }
}

let cached: { at: number; snapshot: Promise<StatusSnapshot> } | null = null;

export function getStatusSnapshot(): Promise<StatusSnapshot> {
  if (cached && Date.now() - cached.at < CACHE_MS) return cached.snapshot;

  const snapshot = Promise.all(getMonitoredServices().map(probeService)).then((services) => ({
    checkedAt: new Date().toISOString(),
    services,
  }));
  cached = { at: Date.now(), snapshot };
  return snapshot;
}
