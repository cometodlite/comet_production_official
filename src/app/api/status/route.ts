import { getCurrentUser } from "@/lib/auth/current-user";
import { canAccessPortal } from "@/lib/auth/portal-access";
import { getStatusSnapshot } from "@/lib/status/probe";

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "staff" || !canAccessPortal(user.staffGroup)) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  return Response.json(await getStatusSnapshot(), {
    headers: { "cache-control": "no-store" },
  });
}
