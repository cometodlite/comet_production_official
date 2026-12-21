import type { Metadata } from "next";
import { connection } from "next/server";
import { getStatusSnapshot } from "@/lib/status/probe";
import StatusPageClient from "./StatusPageClient";

export const metadata: Metadata = {
  title: "COMET 서비스 상태",
  description: "COMET 서비스의 실시간 가동 상태와 프로젝트 현황.",
};

export default async function StatusPage() {
  // 빌드 시점 결과가 굳지 않도록 요청이 들어올 때 점검한다.
  await connection();
  const snapshot = await getStatusSnapshot();

  return <StatusPageClient snapshot={snapshot} />;
}
