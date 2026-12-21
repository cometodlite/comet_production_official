import "server-only";

import { neon } from "@neondatabase/serverless";
import { randomBytes } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";

const LOCAL_FILE = path.join(process.cwd(), ".data", "developer-applications.json");
const VERCEL_FILE = "/tmp/comet-developer-applications.json";
const APPLICATIONS_FILE =
  process.env.DEVELOPER_APPLICATIONS_STORE_PATH || (process.env.VERCEL ? VERCEL_FILE : LOCAL_FILE);

export type ApplicationStatus = "pending" | "approved" | "rejected";

export type DeveloperApplication = {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  domain: string;
  purpose: string;
  status: ApplicationStatus;
  createdAt: string;
  reviewedAt: string | null;
  reviewedBy: string | null;
  reviewNote: string | null;
};

type SqlClient = ReturnType<typeof neon>;

let sqlClient: SqlClient | null = null;
let databaseReady: Promise<void> | null = null;

function getSqlClient() {
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.POSTGRES_PRISMA_URL;
  if (!url) return null;
  sqlClient ||= neon(url);
  return sqlClient;
}

async function ensureDatabase(sql: SqlClient) {
  databaseReady ||= (async () => {
    await sql`
      CREATE TABLE IF NOT EXISTS comet_developer_applications (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        user_name TEXT NOT NULL,
        user_email TEXT NOT NULL,
        domain TEXT NOT NULL,
        purpose TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'pending',
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        reviewed_at TIMESTAMPTZ,
        reviewed_by TEXT,
        review_note TEXT
      )
    `;
    await sql`
      CREATE UNIQUE INDEX IF NOT EXISTS comet_developer_applications_active
      ON comet_developer_applications (user_id, domain) WHERE status <> 'rejected'
    `;
  })().catch((error) => {
    databaseReady = null;
    throw error;
  });
  return databaseReady;
}

function toIso(value: unknown) {
  if (!value) return null;
  return value instanceof Date ? value.toISOString() : String(value);
}

function mapRow(row: Record<string, unknown>): DeveloperApplication {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    userName: String(row.user_name),
    userEmail: String(row.user_email),
    domain: String(row.domain),
    purpose: String(row.purpose),
    status: row.status === "approved" || row.status === "rejected" ? row.status : "pending",
    createdAt: toIso(row.created_at) ?? "",
    reviewedAt: toIso(row.reviewed_at),
    reviewedBy: row.reviewed_by ? String(row.reviewed_by) : null,
    reviewNote: row.review_note ? String(row.review_note) : null,
  };
}

async function readLocal(): Promise<DeveloperApplication[]> {
  try {
    return JSON.parse(await fs.readFile(APPLICATIONS_FILE, "utf8")) as DeveloperApplication[];
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }
}

async function writeLocal(applications: DeveloperApplication[]) {
  await fs.mkdir(path.dirname(APPLICATIONS_FILE), { recursive: true });
  await fs.writeFile(APPLICATIONS_FILE, JSON.stringify(applications, null, 2), "utf8");
}

export async function listApplications(): Promise<DeveloperApplication[]> {
  const sql = getSqlClient();
  if (sql) {
    await ensureDatabase(sql);
    const rows = (await sql`
      SELECT * FROM comet_developer_applications ORDER BY created_at DESC LIMIT 500
    `) as Record<string, unknown>[];
    return rows.map(mapRow);
  }
  return readLocal();
}

export async function listApplicationsByUser(userId: string): Promise<DeveloperApplication[]> {
  const sql = getSqlClient();
  if (sql) {
    await ensureDatabase(sql);
    const rows = (await sql`
      SELECT * FROM comet_developer_applications WHERE user_id = ${userId} ORDER BY created_at DESC LIMIT 50
    `) as Record<string, unknown>[];
    return rows.map(mapRow);
  }
  return (await readLocal()).filter((item) => item.userId === userId);
}

/** 같은 사용자/도메인의 대기 중이거나 승인된 신청이 있으면 false. */
export async function createApplication(
  input: Pick<DeveloperApplication, "userId" | "userName" | "userEmail" | "domain" | "purpose">,
): Promise<boolean> {
  const application: DeveloperApplication = {
    ...input,
    id: randomBytes(12).toString("base64url"),
    status: "pending",
    createdAt: new Date().toISOString(),
    reviewedAt: null,
    reviewedBy: null,
    reviewNote: null,
  };

  const sql = getSqlClient();
  if (sql) {
    await ensureDatabase(sql);
    const rows = (await sql`
      INSERT INTO comet_developer_applications (id, user_id, user_name, user_email, domain, purpose)
      VALUES (${application.id}, ${application.userId}, ${application.userName}, ${application.userEmail},
        ${application.domain}, ${application.purpose})
      ON CONFLICT DO NOTHING
      RETURNING id
    `) as Record<string, unknown>[];
    return rows.length > 0;
  }

  const applications = await readLocal();
  const duplicated = applications.some(
    (item) => item.userId === input.userId && item.domain === input.domain && item.status !== "rejected",
  );
  if (duplicated) return false;
  await writeLocal([application, ...applications]);
  return true;
}

/** 대기 → 승인/반려, 승인 → 반려(승인 취소)만 허용합니다. */
export async function reviewApplication(input: {
  id: string;
  status: "approved" | "rejected";
  reviewedBy: string;
  note: string;
}) {
  const sql = getSqlClient();
  if (sql) {
    await ensureDatabase(sql);
    await sql`
      UPDATE comet_developer_applications
      SET status = ${input.status}, reviewed_at = NOW(), reviewed_by = ${input.reviewedBy}, review_note = ${input.note || null}
      WHERE id = ${input.id}
        AND (status = 'pending' OR (status = 'approved' AND ${input.status} = 'rejected'))
    `;
    return;
  }

  const applications = await readLocal();
  const target = applications.find((item) => item.id === input.id);
  if (!target) return;
  if (!(target.status === "pending" || (target.status === "approved" && input.status === "rejected"))) return;
  target.status = input.status;
  target.reviewedAt = new Date().toISOString();
  target.reviewedBy = input.reviewedBy;
  target.reviewNote = input.note || null;
  await writeLocal(applications);
}
