"use client";

import { useCallback, useEffect, useState } from "react";
import { useLang } from "@/context/LanguageContext";
import type { ServiceState, StatusSnapshot } from "@/lib/status/probe";

const REFRESH_MS = 30_000;

const STATE_META: Record<ServiceState, { label: string; labelEn: string; dot: string; text: string }> = {
  up: { label: "정상", labelEn: "Operational", dot: "bg-green-400", text: "text-green-300" },
  degraded: { label: "주의", labelEn: "Degraded", dot: "bg-amber-400", text: "text-amber-300" },
  down: { label: "장애", labelEn: "Down", dot: "bg-red-500", text: "text-red-300" },
};

// 서버가 돌려주는 점검 메모의 영어 표기
const NOTE_EN: Record<string, string> = {
  "정상": "OK",
  "응답 지연": "Slow response",
  "접근 제한됨": "Access restricted",
  "오류 응답": "Error response",
  "응답 시간 초과": "Timed out",
  "연결 실패": "Connection failed",
};

export default function ServiceStatusPanel({ initial }: { initial: StatusSnapshot }) {
  const { t } = useLang();
  const [snapshot, setSnapshot] = useState(initial);
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/status", { cache: "no-store" });
      if (!response.ok) throw new Error(`status ${response.status}`);
      setSnapshot(await response.json());
      setFailed(false);
    } catch {
      setFailed(true);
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
    ? t(`${downCount}개 서비스 장애`, `${downCount} down`)
    : degradedCount
      ? t(`${degradedCount}개 서비스 주의`, `${degradedCount} degraded`)
      : t("모든 서비스 정상", "All services operational");
  const checkedAt = new Date(snapshot.checkedAt).toLocaleTimeString(t("ko-KR", "en-US"), { timeZone: "Asia/Seoul" });

  return (
    <section>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-white">{t("서비스 가동 상태", "Availability")}</h2>
          <p className="mt-1 text-xs text-[#86868b]">
            {summary} · {t(`${checkedAt} 확인`, `checked ${checkedAt} KST`)} · {t("30초마다 자동 갱신", "refreshes every 30s")}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void refresh()}
          disabled={loading}
          className="rounded-lg border border-white/15 px-4 py-2 text-sm font-semibold text-white/80 transition hover:border-white/35 hover:text-white disabled:opacity-50"
        >
          {loading ? t("확인 중...", "Checking...") : t("새로고침", "Refresh")}
        </button>
      </div>

      {failed && (
        <p role="alert" className="mb-3 text-sm text-red-300">
          {t(
            "상태를 불러오지 못했습니다. 아래는 마지막으로 확인한 결과입니다.",
            "Couldn't refresh the status. Showing the last result.",
          )}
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
                  {t(service.label, service.labelEn ?? service.label)}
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
                <p className={`text-sm font-semibold ${meta.text}`}>{t(meta.label, meta.labelEn)}</p>
                <p className="mt-1 text-xs text-[#86868b]">
                  {t(service.note, NOTE_EN[service.note] ?? service.note)}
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
