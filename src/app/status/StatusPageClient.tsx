"use client";

import ProjectStatusList from "@/components/status/ProjectStatusList";
import ServiceStatusPanel from "@/components/status/ServiceStatusPanel";
import { useLang } from "@/context/LanguageContext";
import type { StatusSnapshot } from "@/lib/status/probe";

export default function StatusPageClient({ snapshot }: { snapshot: StatusSnapshot }) {
  const { t } = useLang();

  return (
    <div className="mx-auto min-h-[calc(100svh-4rem)] max-w-4xl space-y-10 px-6 py-20">
      <header>
        <p className="mb-3 text-[11px] font-semibold tracking-[0.28em] text-indigo-300/80">COMET STATUS</p>
        <h1 className="mb-3 text-3xl font-black tracking-tight text-white">{t("서비스 상태", "Service status")}</h1>
        <p className="text-sm leading-relaxed text-[#86868b]">
          {t(
            "COMET 서비스의 실시간 가동 상태와 프로젝트 현황입니다.",
            "Live availability of COMET services and the state of each project.",
          )}
        </p>
      </header>

      <ServiceStatusPanel initial={snapshot} />
      <ProjectStatusList />
    </div>
  );
}
