import type { Metadata } from "next";
import { requireStaffGroup } from "@/lib/auth/current-user";
import { getLatestSecurityScan } from "@/lib/security/store";
import { SECURITY_TARGETS } from "@/lib/security/targets";
import SecurityScanPanel from "@/components/staff/SecurityScanPanel";

export const metadata: Metadata = {
  title: "COMET SECURITY",
};

export const maxDuration = 60;

export default async function SecurityPage() {
  const user = await requireStaffGroup("board");
  const [standardRun, deepRun] = await Promise.all([
    getLatestSecurityScan("standard"),
    getLatestSecurityScan("deep"),
  ]);

  return (
    <div className="mx-auto min-h-[calc(100svh-4rem)] max-w-5xl px-6 py-20">
      <section className="rounded-lg border border-white/[0.08] bg-black/40 p-7 backdrop-blur-xl">
        <p className="mb-3 text-[11px] font-semibold tracking-[0.28em] text-indigo-300/80">COMET SECURITY</p>
        <h1 className="mb-3 text-3xl font-black tracking-tight text-white">보안 점검 대시보드</h1>
        <p className="mb-2 text-sm leading-relaxed text-[#86868b]">
          일반 스캔은 COMET PRODUCTION 운영 도메인의 SSL/TLS, 보안 헤더, 민감 정보 노출, DNS 상태를 점검하며
          매시간 자동으로 실행됩니다.
        </p>
        <p className="mb-2 text-sm leading-relaxed text-[#86868b]">
          정밀 스캔은 일반 점검에 더해 OSV.dev, NVD, nodejs.org, CISA KEV 등 공개 취약점 데이터베이스의 CVE를
          대조합니다. 패키지·런타임 대조는 이 사이트(comet.kenet.co.kr) 코드에만 해당하며, 다른 서비스는 서버가
          공개하는 버전 정보만 확인합니다. 외부에는 소프트웨어 이름과 버전만 전송합니다.
        </p>
        <p className="mb-8 text-xs leading-relaxed text-[#86868b]">
          점검 대상: {SECURITY_TARGETS.map((t) => t.label).join(", ")} · 접속 계정: {user.email}
        </p>

        <SecurityScanPanel initialStandard={standardRun} initialDeep={deepRun} />
      </section>
    </div>
  );
}
