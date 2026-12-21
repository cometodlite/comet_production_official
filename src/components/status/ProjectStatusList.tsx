"use client";

import { useLang } from "@/context/LanguageContext";
import { developers, STATUS_META, type DevWork } from "@/data/developers";

type Project = DevWork & { owner: string };

const projects: Project[] = developers.flatMap((developer) =>
  [...developer.web, ...developer.games].map((work) => ({ ...work, owner: developer.name })),
);
const currentProjects = projects.filter((project) => project.status !== "abandoned");
const retiredProjects = projects.filter((project) => project.status === "abandoned");

export default function ProjectStatusList() {
  const { t } = useLang();

  return (
    <section>
      <h2 className="mb-4 text-lg font-bold text-white">{t("프로젝트 현황", "Project status")}</h2>
      <Rows projects={currentProjects} />
      {retiredProjects.length > 0 && (
        <details className="group/retired mt-4">
          <summary className="cursor-pointer list-none rounded-lg border border-white/10 px-4 py-3 text-center text-sm font-semibold text-white/50 hover:border-white/25 hover:text-white/80 [&::-webkit-details-marker]:hidden">
            <span className="group-open/retired:hidden">
              {t("폐기된 항목 펼치기", "Show retired items")} ({retiredProjects.length})
            </span>
            <span className="hidden group-open/retired:inline">{t("폐기된 항목 접기", "Hide retired items")}</span>
          </summary>
          <div className="mt-4">
            <Rows projects={retiredProjects} />
          </div>
        </details>
      )}
    </section>
  );
}

function Rows({ projects }: { projects: Project[] }) {
  const { t } = useLang();

  return (
    <ul className="divide-y divide-white/10 rounded-lg border border-white/10">
      {projects.map((project) => (
        <li key={`${project.owner}-${project.name}`}>
          <Row project={project} />
          {project.children && (
            <details className="group/children border-t border-white/10">
              <summary className="cursor-pointer list-none px-4 py-2 text-xs font-semibold text-indigo-300 hover:text-indigo-200 [&::-webkit-details-marker]:hidden">
                <span className="group-open/children:hidden">
                  {project.name} {t("펼치기", "— expand")} ▾
                </span>
                <span className="hidden group-open/children:inline">
                  {project.name} {t("접기", "— collapse")} ▴
                </span>
              </summary>
              <ul className="divide-y divide-white/10 border-t border-white/10 pl-4">
                {project.children.map((child) => (
                  <li key={child.name}>
                    <Row project={{ ...child, owner: project.owner }} />
                  </li>
                ))}
              </ul>
            </details>
          )}
        </li>
      ))}
    </ul>
  );
}

function Row({ project }: { project: Project }) {
  const { t } = useLang();
  const status = STATUS_META[project.status];

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-4">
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
        <p className="mt-1 text-xs text-[#86868b]">
          {t("담당", "Owner")} {project.owner}
        </p>
      </div>
      <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${status.className}`}>
        {t(status.ko, status.en)}
      </span>
    </div>
  );
}
