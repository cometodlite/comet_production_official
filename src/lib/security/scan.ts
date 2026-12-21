import "server-only";

import { SECURITY_TARGETS } from "@/lib/security/targets";
import { checkTlsCertificate, checkSecurityHeaders, checkExposedFiles, checkDns } from "@/lib/security/checks";
import { runCveChecks } from "@/lib/security/cve";
import { saveSecurityScanRun, type ScanMode, type TargetScanResult } from "@/lib/security/store";

async function scanTarget(target: (typeof SECURITY_TARGETS)[number]): Promise<TargetScanResult> {
  try {
    const [tls, headers, exposure, dns] = await Promise.all([
      checkTlsCertificate(target.hostname),
      checkSecurityHeaders(target),
      checkExposedFiles(target),
      checkDns(target),
    ]);

    return {
      targetId: target.id,
      targetLabel: target.label,
      findings: [...tls, ...headers, ...exposure, ...dns],
    };
  } catch (error) {
    return {
      targetId: target.id,
      targetLabel: target.label,
      findings: [],
      erroredAt: error instanceof Error ? error.message : String(error),
    };
  }
}

/** standard: 운영 도메인 기본 점검. deep: 기본 점검 + 공개 취약점 데이터베이스(CVE) 대조. */
export async function runSecurityScan(trigger: "cron" | "manual", mode: ScanMode = "standard") {
  const [targets, cve] = await Promise.all([
    Promise.all(SECURITY_TARGETS.map(scanTarget)),
    mode === "deep" ? runCveChecks() : Promise.resolve([]),
  ]);
  return saveSecurityScanRun({ trigger, mode, results: [...cve, ...targets] });
}
