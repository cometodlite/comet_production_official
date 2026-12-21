import type { ApplicationStatus } from "@/lib/developer-portal/store";

const STYLE: Record<ApplicationStatus, { label: string; className: string }> = {
  pending: { label: "심사 대기", className: "border-amber-500/40 bg-amber-500/10 text-amber-300" },
  approved: { label: "가입 승인", className: "border-emerald-500/40 bg-emerald-500/10 text-emerald-300" },
  rejected: { label: "반려", className: "border-red-500/40 bg-red-500/10 text-red-300" },
};

export default function StatusBadge({ status }: { status: ApplicationStatus }) {
  return (
    <span className={`inline-flex w-fit shrink-0 rounded border px-2 py-0.5 text-[11px] font-bold ${STYLE[status].className}`}>
      {STYLE[status].label}
    </span>
  );
}
