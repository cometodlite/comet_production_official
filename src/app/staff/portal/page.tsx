import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import ApplicationReview from "@/components/portal/ApplicationReview";
import ProjectStatusList from "@/components/status/ProjectStatusList";
import ServiceStatusPanel from "@/components/status/ServiceStatusPanel";
import { requireStaffUser } from "@/lib/auth/current-user";
import { canAccessPortal, isPortalRegistrationExempt } from "@/lib/auth/portal-access";
import { listApplications } from "@/lib/developer-portal/store";
import { getStatusSnapshot } from "@/lib/status/probe";

export const metadata: Metadata = {
  title: "COMET 개발자 포털",
};

const REPOSITORY_URL = "https://github.com/cometodlite/comet_production_official";

export default async function DeveloperPortalPage() {
  const user = await requireStaffUser();
  if (!canAccessPortal(user.staffGroup)) redirect("/staff/unauthorized");

  const canReview = isPortalRegistrationExempt(user);
  const [snapshot, applications] = await Promise.all([
    getStatusSnapshot(),
    canReview ? listApplications() : Promise.resolve([]),
  ]);
  const links = [
    { label: "GitHub 저장소", href: REPOSITORY_URL },
    ...(user.staffGroup === "board" ? [{ label: "보안 점검", href: "/security" }] : []),
    { label: "공개 상태 페이지", href: "/status" },
    { label: "가입 안내 페이지", href: "/portal" },
    { label: "사원 페이지", href: "/staff" },
  ];

  return (
    <div className="mx-auto min-h-[calc(100svh-4rem)] max-w-4xl space-y-10 px-6 py-20">
      <header>
        <p className="mb-3 text-[11px] font-semibold tracking-[0.28em] text-indigo-300/80">COMET DEVELOPER PORTAL</p>
        <h1 className="mb-3 text-3xl font-black tracking-tight text-white">개발자 포털</h1>
        <p className="text-sm leading-relaxed text-[#86868b]">내부 개발 구성원 전용 공간입니다.</p>
        <nav className="mt-5 flex flex-wrap gap-3">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded-lg border border-white/15 px-4 py-2 text-sm font-semibold text-white/80 transition hover:border-white/35 hover:text-white"
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </header>

      {canReview && <ApplicationReview applications={applications} />}

      <ServiceStatusPanel initial={snapshot} />

      <ProjectStatusList />
    </div>
  );
}
