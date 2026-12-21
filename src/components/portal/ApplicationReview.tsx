import { reviewDeveloperApplication } from "@/app/actions/developer-portal";
import type { DeveloperApplication } from "@/lib/developer-portal/store";

export default function ApplicationReview({ applications }: { applications: DeveloperApplication[] }) {
  const pending = applications.filter((item) => item.status === "pending");
  const approved = applications.filter((item) => item.status === "approved");

  return (
    <section className="space-y-6">
      <h2 className="text-xl font-bold text-white">도메인 사용 개발자 가입 관리</h2>

      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-white/80">심사 대기 ({pending.length})</h3>
        {pending.length === 0 && <p className="text-sm text-[#86868b]">대기 중인 신청이 없습니다.</p>}
        {pending.map((item) => (
          <form key={item.id} action={reviewDeveloperApplication} className="rounded-lg border border-white/10 p-4">
            <ApplicationSummary item={item} />
            <input type="hidden" name="id" value={item.id} />
            <div className="mt-3 flex flex-wrap gap-2">
              <input
                name="note"
                maxLength={200}
                placeholder="신청자에게 보일 사유 (선택)"
                aria-label="심사 사유"
                className="min-w-0 flex-1 rounded-lg border border-white/10 bg-white/[0.06] px-3 py-2 text-sm text-white outline-none"
              />
              <button name="decision" value="approved" className="rounded-lg border border-emerald-500/40 px-4 py-2 text-sm font-semibold text-emerald-300 hover:bg-emerald-500/10">
                승인
              </button>
              <button name="decision" value="rejected" className="rounded-lg border border-red-500/40 px-4 py-2 text-sm font-semibold text-red-300 hover:bg-red-500/10">
                반려
              </button>
            </div>
          </form>
        ))}
      </div>

      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-white/80">가입한 개발자 ({approved.length})</h3>
        {approved.length === 0 && <p className="text-sm text-[#86868b]">승인된 개발자가 없습니다.</p>}
        {approved.map((item) => (
          <form key={item.id} action={reviewDeveloperApplication} className="flex flex-wrap items-start justify-between gap-3 rounded-lg border border-white/10 p-4">
            <ApplicationSummary item={item} />
            <input type="hidden" name="id" value={item.id} />
            <button name="decision" value="rejected" className="rounded-lg border border-white/15 px-3 py-2 text-xs font-semibold text-white/70 hover:border-red-500/40 hover:text-red-300">
              승인 취소
            </button>
          </form>
        ))}
      </div>
    </section>
  );
}

function ApplicationSummary({ item }: { item: DeveloperApplication }) {
  return (
    <div className="min-w-0">
      <p className="break-all text-sm font-bold text-white">{item.domain}</p>
      <p className="mt-1 break-all text-xs text-white/70">
        {item.userName} · {item.userEmail} · {new Date(item.createdAt).toLocaleDateString("ko-KR")}
      </p>
      <p className="mt-2 break-words text-xs leading-relaxed text-[#86868b]">{item.purpose}</p>
    </div>
  );
}
