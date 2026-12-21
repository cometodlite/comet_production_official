import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import ServiceStatusPanel from "@/components/staff/ServiceStatusPanel";
import { developers, STATUS_META, type DevWork } from "@/data/developers";
import { requireStaffUser } from "@/lib/auth/current-user";
import { canAccessPortal } from "@/lib/auth/portal-access";
import { getStatusSnapshot } from "@/lib/status/probe";

export const metadata: Metadata = {
  title: "COMET 개발자 포털",
};

const REPOSITORY_URL = "https://github.com/cometodlite/comet_production_official";

export default async function DeveloperPortalPage() {
  const user = await requireStaffUser();
  if (!canAccessPortal(user.staffGroup)) redirect("/staff/unauthorized");

  const snapshot = await getStatusSnapshot();
  const projects = developers.flatMap((developer) =>
    flattenWorks([...developer.web, ...developer.games]).map((work) => ({ ...work, owner: developer.name })),
  );
  const links = [
    { label: "GitHub 저장소", href: REPOSITORY_URL },
    ...(user.staffGroup === "board" ? [{ label: "보안 점검", href: "/security" }] : []),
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

      <ServiceStatusPanel initial={snapshot} />

      <section>
        <h2 className="mb-4 text-lg font-bold text-white">프로젝트 현황</h2>
        <ul className="divide-y divide-white/10 rounded-lg border border-white/10">
          {projects.map((project) => (
            <li key={`${project.owner}-${project.name}`} className="flex flex-wrap items-center justify-between gap-2 px-4 py-4">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-white">
                  {project.url ? (
                    <a href={project.url} target="_blank" rel="noreferrer" className="hover:underline">
                      {project.name}
                    </a>
                  ) : (
                    project.name
                  )}
                </p>
                <p className="mt-1 text-xs text-[#86868b]">담당 {project.owner}</p>
              </div>
              <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${STATUS_META[project.status].className}`}>
                {STATUS_META[project.status].ko}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function flattenWorks(works: DevWork[]): DevWork[] {
  return works.flatMap((work) => [work, ...flattenWorks(work.children ?? [])]);
}
