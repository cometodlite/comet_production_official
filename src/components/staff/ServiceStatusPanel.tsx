"use client";

import { useCallback, useEffect, useState } from "react";
import type { ServiceState, StatusSnapshot } from "@/lib/status/probe";

const REFRESH_MS = 30_000;

const STATE_META: Record<ServiceState, { label: string; dot: string; text: string }> = {
  up: { label: "정상", dot: "bg-green-400", text: "text-green-300" },
  degraded: { label: "주의", dot: "bg-amber-400", text: "text-amber-300" },
  down: { label: "장애", dot: "bg-red-500", text: "text-red-300" },
};

export default function ServiceStatusPanel({ initial }: { initial: StatusSnapshot }) {
  const [snapshot, setSnapshot] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/status", { cache: "no-store" });
      if (!response.ok) {
        throw new Error(response.status === 401 ? "로그인이 만료되었습니다." : "상태를 불러오지 못했습니다.");
      }
      setSnapshot(await response.json());
      setError(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "상태를 불러오지 못했습니다.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") void refresh();
    }, REFRESH_MS);
    return () => clearInterval(timer);
  }, [refresh]);

  const downCount = snapshot.services.filter((service) => service.state === "down").length;
  const degradedCount = snapshot.services.filter((service) => service.state === "degraded").length;
  const summary = downCount
    ? `${downCount}개 서비스 장애`
    : degradedCount
      ? `${degradedCount}개 서비스 주의`
      : "모든 서비스 정상";

  return (
    <section>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-white">서비스 가동 상태</h2>
          <p className="mt-1 text-xs text-[#86868b]">
            {summary} · {new Date(snapshot.checkedAt).toLocaleTimeString("ko-KR", { timeZone: "Asia/Seoul" })} 확인 ·
            30초마다 자동 갱신
          </p>
        </div>
        <button
          type="button"
          onClick={() => void refresh()}
          disabled={loading}
          className="rounded-lg border border-white/15 px-4 py-2 text-sm font-semibold text-white/80 transition hover:border-white/35 hover:text-white disabled:opacity-50"
        >
          {loading ? "확인 중..." : "새로고침"}
        </button>
      </div>

      {error && (
        <p role="alert" className="mb-3 text-sm text-red-300">
          {error} 아래는 마지막으로 확인한 결과입니다.
        </p>
      )}

      <ul className="divide-y divide-white/10 rounded-lg border border-white/10">
        {snapshot.services.map((service) => {
          const meta = STATE_META[service.state];
          return (
            <li key={service.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-4">
              <div className="min-w-0">
                <p className="flex items-center gap-2 text-sm font-semibold text-white">
                  <span aria-hidden className={`h-2 w-2 shrink-0 rounded-full ${meta.dot}`} />
                  {service.label}
                </p>
                <a
                  href={service.url}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-1 block break-all text-xs text-[#86868b] hover:text-white"
                >
                  {service.url}
                </a>
              </div>
              <div className="text-right">
                <p className={`text-sm font-semibold ${meta.text}`}>{meta.label}</p>
                <p className="mt-1 text-xs text-[#86868b]">
                  {service.note}
                  {service.httpStatus !== null && ` · HTTP ${service.httpStatus}`}
                  {service.latencyMs !== null && ` · ${service.latencyMs}ms`}
                </p>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
