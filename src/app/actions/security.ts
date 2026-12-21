"use server";

import { requireStaffGroup } from "@/lib/auth/current-user";
import { runSecurityScan } from "@/lib/security/scan";
import type { ScanMode, SecurityScanRun } from "@/lib/security/store";

/**
 * 이사회 전용: /security 페이지의 "일반 스캔"/"정밀 스캔" 버튼에서 호출됩니다.
 */
export async function triggerSecurityScan(mode: ScanMode): Promise<{ run: SecurityScanRun } | { error: string }> {
  await requireStaffGroup("board");

  try {
    const run = await runSecurityScan("manual", mode === "deep" ? "deep" : "standard");
    return { run };
  } catch (e) {
    console.error("triggerSecurityScan error:", e);
    return { error: "스캔 중 오류가 발생했습니다." };
  }
}
