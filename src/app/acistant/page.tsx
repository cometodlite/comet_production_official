import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { isAcistantRetired } from "@/lib/acistant-retirement";
import AcistantApp from "./AcistantApp";

export const viewport: Viewport = {
  themeColor: "#0D1631",
  colorScheme: "dark",
};

const serviceMetadata: Metadata = {
  title: "ACistant — COMET 코딩 어시스턴트",
  description:
    "COMET PRODUCTION의 코딩 전용 AI 어시스턴트. 코드 작성·디버깅·리뷰를 대화로 돕습니다.",
  manifest: "/acistant.webmanifest",
  icons: {
    icon: [
      { url: "/acistant-favicon.ico", sizes: "any" },
      { url: "/acistant-icon.svg", type: "image/svg+xml", sizes: "any" },
      { url: "/acistant-icon-192.png", type: "image/png", sizes: "192x192" },
    ],
    apple: [{ url: "/acistant-icon-192.png", type: "image/png", sizes: "192x192" }],
  },
  robots: { index: true, follow: true },
  openGraph: {
    title: "ACistant",
    description: "COMET PRODUCTION의 코딩 전용 AI 어시스턴트",
    type: "website",
  },
};

export async function generateMetadata(): Promise<Metadata> {
  await connection();
  if (!isAcistantRetired()) return serviceMetadata;
  return {
    title: "ACistant — 서비스 종료",
    description: "ACistant 서비스는 종료되었습니다.",
    robots: { index: false, follow: false },
  };
}

export default async function AcistantPage() {
  // 빌드 시점 결과가 굳지 않도록 요청이 들어올 때 종료 여부를 판단한다.
  await connection();
  if (!isAcistantRetired()) return <AcistantApp />;

  return (
    <section className="flex min-h-svh flex-col items-center justify-center gap-4 bg-[#0D1631] px-6 text-center text-white">
      <h1 className="text-3xl font-bold">ACistant</h1>
      <p>서비스가 종료되었습니다. · This service has been retired.</p>
      <Link href="/" className="btn-ghost">
        홈으로
      </Link>
    </section>
  );
}
