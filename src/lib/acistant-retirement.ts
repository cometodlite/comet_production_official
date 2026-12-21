/** ACistant 서비스 종료 시각 — 2026.12.31 24:00 (KST). 이 시각부터 서비스가 닫힌다. */
export const ACISTANT_SHUTDOWN_AT = Date.parse("2027-01-01T00:00:00+09:00");

export function isAcistantRetired(now: number = Date.now()): boolean {
  return now >= ACISTANT_SHUTDOWN_AT;
}
