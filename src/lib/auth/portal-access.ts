import type { StaffGroup } from "@/lib/auth/staff-groups";

const PORTAL_GROUPS: StaffGroup[] = ["develops", "comet-dev", "board"];

export function canAccessPortal(group?: StaffGroup | null) {
  return Boolean(group && PORTAL_GROUPS.includes(group));
}
