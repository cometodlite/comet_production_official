import { connection } from "next/server";
import { getStatusSnapshot } from "@/lib/status/probe";

// 공개 API. 대상 서비스 점검은 getStatusSnapshot의 15초 캐시로 제한된다.
export async function GET() {
  await connection();

  return Response.json(await getStatusSnapshot(), {
    headers: { "cache-control": "no-store" },
  });
}
