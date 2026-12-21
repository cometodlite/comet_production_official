import "server-only";

import lockfile from "../../../package-lock.json";
import type { SecurityFinding, Severity } from "@/lib/security/checks";
import type { TargetScanResult } from "@/lib/security/store";
import { SECURITY_TARGETS, type SecurityTarget } from "@/lib/security/targets";

/**
 * 정밀 스캔: 공개 취약점 데이터베이스(OSV.dev, nodejs.org, NVD, CISA KEV)와 대조합니다.
 * 외부로 보내는 정보는 패키지/소프트웨어의 이름과 버전뿐입니다.
 */

const TIMEOUT_MS = 20_000;
const HOUR_MS = 60 * 60 * 1000;
// NVD는 API 키 없이 30초에 5번까지만 허용합니다.
const MAX_NVD_LOOKUPS = 5;
const MAX_LISTED_PER_ITEM = 8;

const SEVERITY_RANK: Record<Severity, number> = { info: 0, low: 1, medium: 2, high: 3, critical: 4 };
const SEVERITY_KO: Record<Severity, string> = { info: "참고", low: "낮음", medium: "중간", high: "높음", critical: "심각" };

type Vulnerability = {
  id: string;
  cveIds: string[];
  severity: Severity;
  summary: string;
  exploited?: boolean;
};

const cache = new Map<string, { at: number; value: unknown }>();

async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, { ...init, cache: "no-store", signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!response.ok) throw new Error(`HTTP ${response.status} (${new URL(url).hostname})`);
  return (await response.json()) as T;
}

async function cachedJson<T>(url: string, ttlMs: number, init?: RequestInit): Promise<T> {
  const hit = cache.get(url);
  if (hit && Date.now() - hit.at < ttlMs) return hit.value as T;
  const value = await fetchJson<T>(url, init);
  cache.set(url, { at: Date.now(), value });
  return value;
}

function errorText(error: unknown) {
  return error instanceof Error ? error.message : String(error);
}

function lookupFailed(source: string, error: unknown): SecurityFinding {
  return {
    category: "cve",
    severity: "medium",
    title: `${source} 조회 실패`,
    detail: `취약점 여부를 확인하지 못했습니다. 안전하다는 뜻이 아닙니다: ${errorText(error)}`,
  };
}

function parseSeverity(value: unknown, fallback: Severity = "medium"): Severity {
  const text = String(value || "").toLowerCase();
  if (text === "critical" || text === "high" || text === "low") return text;
  if (text === "medium" || text === "moderate") return "medium";
  return fallback;
}

function compareVersions(a: string, b: string) {
  const left = a.split(/[.+-]/).map(Number);
  const right = b.split(/[.+-]/).map(Number);
  for (let i = 0; i < 3; i += 1) {
    const diff = (left[i] || 0) - (right[i] || 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

/** 여러 취약점을 한 항목으로 묶습니다. 실제 악용 목록(KEV)에 있으면 "심각"으로 올립니다. */
function summarize(subject: string, vulns: Vulnerability[], note: string): SecurityFinding {
  const ranked = vulns
    .map((v) => (v.exploited ? { ...v, severity: "critical" as Severity } : v))
    .sort((a, b) => Number(b.exploited ?? false) - Number(a.exploited ?? false) || SEVERITY_RANK[b.severity] - SEVERITY_RANK[a.severity]);

  const listed = ranked
    .slice(0, MAX_LISTED_PER_ITEM)
    .map((v) => {
      const name = v.cveIds.length ? v.cveIds.join("/") : v.id;
      const flag = v.exploited ? ", 실제 악용 중(KEV)" : "";
      return `${name} (${SEVERITY_KO[v.severity]}${flag})${v.summary ? ` ${v.summary}` : ""}`;
    })
    .join(" · ");
  const rest = ranked.length > MAX_LISTED_PER_ITEM ? ` 외 ${ranked.length - MAX_LISTED_PER_ITEM}건` : "";

  return {
    category: "cve",
    severity: ranked[0].severity,
    title: `${subject} — 알려진 취약점 ${ranked.length}건`,
    detail: `${listed}${rest}${note ? ` | ${note}` : ""}`,
  };
}

// ── CISA KEV: 실제 공격에 악용된 것으로 확인된 CVE 목록 ─────────────────────────

async function loadExploitedCves() {
  const data = await cachedJson<{ vulnerabilities: { cveID: string }[] }>(
    "https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json",
    6 * HOUR_MS,
  );
  return new Set(data.vulnerabilities.map((v) => v.cveID));
}

// ── 이 앱의 npm 패키지 (OSV.dev) ────────────────────────────────────────────

type LockEntry = {
  name?: string;
  version?: string;
  dev?: boolean;
  link?: boolean;
  dependencies?: Record<string, string>;
};

type OsvVulnerability = {
  id: string;
  aliases?: string[];
  summary?: string;
  withdrawn?: string;
  database_specific?: { severity?: string };
  affected?: {
    package?: { ecosystem?: string; name?: string };
    ranges?: { events?: { fixed?: string }[] }[];
  }[];
};

type ProductionPackage = { name: string; version: string; direct: boolean };

function listProductionPackages(): ProductionPackage[] {
  const entries = lockfile.packages as unknown as Record<string, LockEntry>;
  const direct = new Set(Object.keys(entries[""]?.dependencies ?? {}));
  const found = new Map<string, ProductionPackage>();

  for (const [location, entry] of Object.entries(entries)) {
    if (!location || entry.dev || entry.link || !entry.version) continue;
    const name = entry.name ?? location.split("node_modules/").pop()!;
    found.set(`${name}@${entry.version}`, {
      name,
      version: entry.version,
      direct: direct.has(name) && location === `node_modules/${name}`,
    });
  }

  return [...found.values()];
}

async function queryOsvIds(packages: ProductionPackage[]) {
  const ids = packages.map(() => [] as string[]);
  let pending = packages.map((_, index) => ({ index, token: undefined as string | undefined }));

  for (let page = 0; page < 5 && pending.length; page += 1) {
    const data = await fetchJson<{ results: { vulns?: { id: string }[]; next_page_token?: string }[] }>(
      "https://api.osv.dev/v1/querybatch",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          queries: pending.map(({ index, token }) => ({
            package: { ecosystem: "npm", name: packages[index].name },
            version: packages[index].version,
            ...(token ? { page_token: token } : {}),
          })),
        }),
      },
    );

    pending = pending.flatMap(({ index }, i) => {
      const result = data.results[i];
      ids[index].push(...(result?.vulns ?? []).map((v) => v.id));
      return result?.next_page_token ? [{ index, token: result.next_page_token }] : [];
    });
  }

  return ids;
}

function findFixedVersion(vuln: OsvVulnerability, pkg: ProductionPackage) {
  return (vuln.affected ?? [])
    .filter((a) => a.package?.name === pkg.name)
    .flatMap((a) => (a.ranges ?? []).flatMap((r) => r.events ?? []))
    .map((e) => e.fixed)
    .filter((fixed): fixed is string => Boolean(fixed) && compareVersions(fixed!, pkg.version) > 0)
    .sort(compareVersions)[0];
}

async function checkDependencies(exploited: Set<string>): Promise<SecurityFinding[]> {
  const packages = listProductionPackages();

  try {
    const idsByPackage = await queryOsvIds(packages);
    const findings: SecurityFinding[] = [];

    for (const [index, pkg] of packages.entries()) {
      if (!idsByPackage[index].length) continue;

      const details = await Promise.all(
        idsByPackage[index].map(async (id) => {
          try {
            return await cachedJson<OsvVulnerability>(`https://api.osv.dev/v1/vulns/${encodeURIComponent(id)}`, HOUR_MS);
          } catch {
            return { id, summary: "(상세 정보 조회 실패)" } as OsvVulnerability;
          }
        }),
      );

      const active = details.filter((d) => !d.withdrawn);
      if (!active.length) continue;

      const vulns = active.map((d): Vulnerability => {
        const cveIds = [d.id, ...(d.aliases ?? [])].filter((a) => a.startsWith("CVE-"));
        return {
          id: d.id,
          cveIds,
          // MAL- 항목은 악성 패키지 신고입니다.
          severity: d.id.startsWith("MAL-") ? "critical" : parseSeverity(d.database_specific?.severity),
          summary: d.summary ?? "",
          exploited: cveIds.some((c) => exploited.has(c)),
        };
      });

      const fixes = active.map((d) => findFixedVersion(d, pkg)).filter((v): v is string => Boolean(v));
      const upgrade = fixes.length ? `${fixes.sort(compareVersions).at(-1)} 이상으로 업데이트 권장` : "수정 버전 정보 없음";
      findings.push(
        summarize(`${pkg.name}@${pkg.version}`, vulns, `${pkg.direct ? "직접" : "간접"} 의존성 · ${upgrade}`),
      );
    }

    if (!findings.length) {
      findings.push({
        category: "cve",
        severity: "info",
        title: "패키지 취약점 없음",
        detail: `프로덕션 패키지 ${packages.length}개를 OSV.dev와 대조했으며 알려진 취약점이 없습니다.`,
      });
    }
    return findings;
  } catch (error) {
    return [lookupFailed("OSV.dev", error)];
  }
}

// ── 이 앱을 실행하는 Node.js (nodejs.org 보안 데이터) ──────────────────────────

type NodeAdvisory = {
  cve?: string[];
  vulnerable?: string;
  patched?: string;
  overview?: string;
  description?: string;
  severity?: string;
};

async function checkNodeRuntime(exploited: Set<string>): Promise<SecurityFinding[]> {
  const version = process.versions.node;
  const major = version.split(".")[0];
  const findings: SecurityFinding[] = [];

  try {
    const schedule = await cachedJson<Record<string, { end?: string }>>(
      "https://raw.githubusercontent.com/nodejs/Release/main/schedule.json",
      6 * HOUR_MS,
    );
    const end = schedule[`v${major}`]?.end;
    if (end && new Date(end).getTime() < Date.now()) {
      findings.push({
        category: "cve",
        severity: "high",
        title: `Node.js ${major}.x 지원 종료`,
        detail: `${end}에 지원이 끝난 버전입니다. 새 취약점이 수정되지 않으므로 상위 LTS로 올려야 합니다.`,
      });
    }

    const advisories = await cachedJson<Record<string, NodeAdvisory>>(
      "https://raw.githubusercontent.com/nodejs/security-wg/main/vuln/core/index.json",
      HOUR_MS,
    );

    const affected = Object.values(advisories).filter((advisory) => {
      const vulnerable = (advisory.vulnerable ?? "").split("||").map((v) => v.trim());
      if (!vulnerable.includes(`${major}.x`)) return false;
      const fixed = advisory.patched?.match(new RegExp(`\\^${major}\\.\\d+\\.\\d+`))?.[0].slice(1);
      return !fixed || compareVersions(version, fixed) < 0;
    });

    if (affected.length) {
      const vulns = affected.map((a): Vulnerability => ({
        id: a.cve?.[0] ?? "Node.js 보안 권고",
        cveIds: a.cve ?? [],
        severity: parseSeverity(a.severity),
        summary: a.description ?? "",
        exploited: (a.cve ?? []).some((c) => exploited.has(c)),
      }));
      findings.push(summarize(`Node.js ${version}`, vulns, `같은 계열의 최신 버전으로 업데이트 권장`));
    } else if (!findings.length) {
      findings.push({
        category: "cve",
        severity: "info",
        title: `Node.js ${version} 취약점 없음`,
        detail: "nodejs.org 보안 데이터 기준으로 이 버전에 해당하는 알려진 취약점이 없습니다.",
      });
    }
  } catch (error) {
    findings.push(lookupFailed("Node.js 보안 데이터", error));
  }

  return findings;
}

// ── 대상 서버가 스스로 밝히는 소프트웨어 버전 (NVD) ────────────────────────────

/** 헤더/HTML에 나타나는 이름 → NVD의 CPE vendor:product */
const CPE_PRODUCTS: Record<string, string> = {
  nginx: "f5:nginx",
  apache: "apache:http_server",
  php: "php:php",
  openssl: "openssl:openssl",
  "microsoft-iis": "microsoft:internet_information_services",
  litespeed: "litespeedtech:litespeed_web_server",
  wordpress: "wordpress:wordpress",
  "next.js": "vercel:next.js",
  express: "expressjs:express",
};

type DetectedSoftware = { name: string; product: string; version: string; hosts: string[] };

type CpeMatch = {
  vulnerable: boolean;
  criteria: string;
  versionStartIncluding?: string;
  versionStartExcluding?: string;
  versionEndIncluding?: string;
  versionEndExcluding?: string;
};

type NvdCve = {
  id: string;
  descriptions?: { lang: string; value: string }[];
  configurations?: { nodes: { cpeMatch: CpeMatch[] }[] }[];
  metrics?: Record<string, { baseSeverity?: string; cvssData?: { baseSeverity?: string } }[]>;
};

/** NVD 결과 중 해당 버전이 실제로 범위에 드는 것만 남깁니다(버전 제한 없는 항목은 제외). */
function matchesVersion(match: CpeMatch, product: string, version: string) {
  const parts = match.criteria.split(":");
  if (!match.vulnerable || `${parts[3]}:${parts[4]}` !== product) return false;
  if (parts[5] !== "*" && parts[5] !== "-") return compareVersions(parts[5], version) === 0;

  const { versionStartIncluding: from, versionStartExcluding: after } = match;
  const { versionEndIncluding: until, versionEndExcluding: before } = match;
  if (!from && !after && !until && !before) return false;
  if (from && compareVersions(version, from) < 0) return false;
  if (after && compareVersions(version, after) <= 0) return false;
  if (until && compareVersions(version, until) > 0) return false;
  if (before && compareVersions(version, before) >= 0) return false;
  return true;
}

async function lookupNvd(software: DetectedSoftware, exploited: Set<string>): Promise<Vulnerability[]> {
  const cpe = `cpe:2.3:a:${software.product}:${software.version}`;
  const data = await cachedJson<{ vulnerabilities: { cve: NvdCve }[] }>(
    `https://services.nvd.nist.gov/rest/json/cves/2.0?virtualMatchString=${encodeURIComponent(cpe)}&resultsPerPage=2000`,
    HOUR_MS,
    process.env.NVD_API_KEY ? { headers: { apiKey: process.env.NVD_API_KEY } } : undefined,
  );

  return data.vulnerabilities
    .map(({ cve }) => cve)
    .filter((cve) =>
      (cve.configurations ?? []).some((c) =>
        c.nodes.some((n) => n.cpeMatch.some((m) => matchesVersion(m, software.product, software.version))),
      ),
    )
    .map((cve) => {
      const metric =
        cve.metrics?.cvssMetricV40?.[0] ??
        cve.metrics?.cvssMetricV31?.[0] ??
        cve.metrics?.cvssMetricV30?.[0] ??
        cve.metrics?.cvssMetricV2?.[0];
      const text = cve.descriptions?.find((d) => d.lang === "en")?.value ?? "";
      return {
        id: cve.id,
        cveIds: [cve.id],
        severity: parseSeverity(metric?.cvssData?.baseSeverity ?? metric?.baseSeverity),
        summary: text.length > 90 ? `${text.slice(0, 90)}…` : text,
        exploited: exploited.has(cve.id),
      };
    });
}

/** 응답 헤더와 generator 메타 태그에서 버전이 드러난 소프트웨어를 찾습니다. */
async function detectSoftware(target: SecurityTarget) {
  const response = await fetch(target.baseUrl, { cache: "no-store", signal: AbortSignal.timeout(TIMEOUT_MS) });
  const banners = [response.headers.get("server"), response.headers.get("x-powered-by")].filter(
    (v): v is string => Boolean(v),
  );
  const html = await response.text();
  const generator = html.match(/<meta[^>]+name=["']generator["'][^>]+content=["']([^"']{1,80})["']/i)?.[1];
  if (generator) banners.push(generator);

  const detected: { name: string; product: string; version: string }[] = [];
  for (const banner of banners) {
    for (const [, name, version] of banner.matchAll(/([A-Za-z][A-Za-z.-]*)[/ ](\d+(?:\.\d+)+)/g)) {
      const product = CPE_PRODUCTS[name.toLowerCase()];
      if (product) detected.push({ name, product, version });
    }
  }

  return { banners, detected };
}

async function checkServerSoftware(exploited: Set<string>): Promise<SecurityFinding[]> {
  const findings: SecurityFinding[] = [];
  const software = new Map<string, DetectedSoftware>();

  const probes = await Promise.allSettled(SECURITY_TARGETS.map(detectSoftware));
  for (const [index, probe] of probes.entries()) {
    const host = SECURITY_TARGETS[index].label;
    if (probe.status === "rejected") {
      findings.push(lookupFailed(`${host} 서버 정보`, probe.reason));
      continue;
    }
    if (!probe.value.detected.length) {
      findings.push({
        category: "cve",
        severity: "info",
        title: `${host} 버전 비공개 — CVE 대조 대상 없음`,
        detail: `공개된 서버 정보: ${probe.value.banners.join(", ") || "없음"}. 버전이 드러나지 않아 대조하지 않았습니다.`,
      });
    }
    for (const item of probe.value.detected) {
      const key = `${item.product}:${item.version}`;
      const entry = software.get(key) ?? { ...item, hosts: [] };
      entry.hosts.push(host);
      software.set(key, entry);
    }
  }

  // 요청 한도 때문에 순서대로 조회합니다.
  for (const [index, item] of [...software.values()].entries()) {
    const subject = `${item.name} ${item.version} (${item.hosts.join(", ")})`;
    if (index >= MAX_NVD_LOOKUPS) {
      findings.push(lookupFailed(subject, new Error("NVD 요청 한도를 넘어 이번에는 조회하지 않았습니다.")));
      continue;
    }
    try {
      const vulns = await lookupNvd(item, exploited);
      findings.push(
        vulns.length
          ? summarize(subject, vulns, "버전 문자열만으로 대조한 결과이므로 배포판의 백포트 패치 여부를 확인하세요")
          : {
              category: "cve",
              severity: "info",
              title: `${subject} 취약점 없음`,
              detail: "NVD에서 이 버전에 해당하는 CVE를 찾지 못했습니다.",
            },
      );
    } catch (error) {
      findings.push(lookupFailed(`NVD (${subject})`, error));
    }
  }

  return findings;
}

export async function runCveChecks(): Promise<TargetScanResult[]> {
  let exploited = new Set<string>();
  let kevError: unknown = null;
  try {
    exploited = await loadExploitedCves();
  } catch (error) {
    kevError = error;
  }

  const [dependencies, runtime, software] = await Promise.all([
    checkDependencies(exploited),
    checkNodeRuntime(exploited),
    checkServerSoftware(exploited),
  ]);
  if (kevError) dependencies.push(lookupFailed("CISA KEV(실제 악용 목록)", kevError));

  return [
    { targetId: "cve-dependencies", targetLabel: "CVE · 이 앱의 npm 패키지 (OSV.dev)", findings: dependencies },
    { targetId: "cve-runtime", targetLabel: "CVE · 서버 런타임 Node.js (nodejs.org)", findings: runtime },
    { targetId: "cve-software", targetLabel: "CVE · 대상 서버 소프트웨어 (NVD)", findings: software },
  ];
}
