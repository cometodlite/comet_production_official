import type { Metadata } from "next";
import Link from "next/link";
import ApplicationForm from "@/components/portal/ApplicationForm";
import StatusBadge from "@/components/portal/StatusBadge";
import { getCurrentUser } from "@/lib/auth/current-user";
import { isPortalRegistrationExempt } from "@/lib/auth/portal-access";
import { listApplicationsByUser } from "@/lib/developer-portal/store";

export const metadata: Metadata = {
  title: "COMET 개발자 포털 가입",
};

export default async function DeveloperPortalJoinPage() {
  const user = await getCurrentUser();

  return (
    <div className="mx-auto min-h-[calc(100svh-4rem)] max-w-2xl space-y-8 px-6 py-20">
      <header>
        <p className="mb-3 text-[11px] font-semibold tracking-[0.28em] text-indigo-300/80">COMET DEVELOPER PORTAL</p>
        <h1 className="mb-3 text-3xl font-black tracking-tight text-white">개발자 포털 가입</h1>
        <p className="text-sm leading-relaxed text-[#86868b]">
          COMET PRODUCTION의 도메인(예: rhythmical.org, cometprod.com)을 빌려 개발하는 사용자는 COMET PRODUCTION
          개발자 포털에 가입해야 합니다. COMET 이사회와 COMET DEVELOPS 소속 인원은 제외됩니다.
        </p>
      </header>

      <PortalBody user={user} />
    </div>
  );
}

async function PortalBody({ user }: { user: Awaited<ReturnType<typeof getCurrentUser>> }) {
  if (!user) {
    return (
      <Notice text="가입 신청에는 COMET 계정이 필요합니다. 계정을 만들거나 로그인한 뒤 이 페이지로 다시 방문해 주세요.">
        <ActionLink href="/signup" label="회원가입" />
        <ActionLink href="/login" label="로그인" />
      </Notice>
    );
  }

  if (user.role === "evaluation") {
    return <Notice text="평가 회원 계정으로는 가입할 수 없습니다. 일반 회원 계정으로 로그인해 주세요." />;
  }

  if (isPortalRegistrationExempt(user)) {
    return (
      <Notice text="이사회 및 COMET DEVELOPS 소속은 가입 대상이 아닙니다. 가입 신청 심사는 이사회가 내부 개발자 포털에서 합니다.">
        <ActionLink href="/staff/portal" label="내부 개발자 포털" />
      </Notice>
    );
  }

  const applications = await listApplicationsByUser(user.id);

  return (
    <>
      {applications.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-bold text-white">내 신청 내역</h2>
          {applications.map((item) => (
            <div key={item.id} className="rounded-lg border border-white/10 p-4">
              <div className="flex items-center justify-between gap-3">
                <p className="break-all text-sm font-bold text-white">{item.domain}</p>
                <StatusBadge status={item.status} />
              </div>
              <p className="mt-2 break-words text-xs leading-relaxed text-[#86868b]">{item.purpose}</p>
              {item.reviewNote && <p className="mt-2 break-words text-xs text-white/70">심사 사유: {item.reviewNote}</p>}
            </div>
          ))}
        </section>
      )}

      <section className="rounded-lg border border-white/[0.08] bg-black/40 p-6">
        <h2 className="mb-5 text-lg font-bold text-white">{applications.length ? "도메인 추가 신청" : "가입 신청"}</h2>
        <ApplicationForm />
      </section>

      <ActionLink href="/status" label="서비스 상태 페이지" />
    </>
  );
}

function Notice({ text, children }: { text: string; children?: React.ReactNode }) {
  return (
    <section className="rounded-lg border border-white/[0.08] bg-black/40 p-6">
      <p className="text-sm leading-relaxed text-white/80">{text}</p>
      {children && <div className="mt-5 flex flex-wrap gap-3">{children}</div>}
    </section>
  );
}

function ActionLink({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="inline-block rounded-lg border border-white/15 px-4 py-2 text-sm font-semibold text-white/80 transition hover:border-white/35 hover:text-white"
    >
      {label}
    </Link>
  );
}
