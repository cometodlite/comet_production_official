import type { StaffGroup } from "@/lib/auth/staff-groups";

const PORTAL_GROUPS: StaffGroup[] = ["develops", "comet-dev", "board"];

export function canAccessPortal(group?: StaffGroup | null) {
  return Boolean(group && PORTAL_GROUPS.includes(group));
}

/** 이사회와 COMET DEVELOPS 소속은 개발자 포털 가입 대상에서 제외되며, 가입 신청을 심사합니다. */
export function isPortalRegistrationExempt(user: { role: string; staffGroup?: StaffGroup | null }) {
  return user.role === "staff" && (user.staffGroup === "board" || user.staffGroup === "develops");
}
