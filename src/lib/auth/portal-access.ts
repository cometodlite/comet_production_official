import type { StaffGroup } from "@/lib/auth/staff-groups";

const PORTAL_GROUPS: StaffGroup[] = ["develops", "comet-dev", "board"];

export function canAccessPortal(group?: StaffGroup | null) {
  return Boolean(group && PORTAL_GROUPS.includes(group));
}

/** 이사회와 COMET DEVELOPS 소속은 개발자 포털 가입 대상에서 제외됩니다. */
export function isPortalRegistrationExempt(user: { role: string; staffGroup?: StaffGroup | null }) {
  return user.role === "staff" && (user.staffGroup === "board" || user.staffGroup === "develops");
}

/** 가입 신청 심사·승인 취소와 신청 내역 열람 등 개발자 포털의 관리 업무는 이사회만 할 수 있습니다. */
export function canManagePortal(user: { role: string; staffGroup?: StaffGroup | null }) {
  return user.role === "staff" && user.staffGroup === "board";
}
