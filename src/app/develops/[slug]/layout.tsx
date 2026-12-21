import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { developers } from "@/data/developers";

type Props = {
  children: React.ReactNode;
  params: Promise<{ slug: string }>;
};

// 날짜에 따라 바뀌는 프로젝트 상태가 빌드 시점에 굳지 않도록 주기적으로 다시 만든다.
export const revalidate = 60;

export function generateStaticParams() {
  return developers.filter((d) => d.hasPage).map((d) => ({ slug: d.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const developer = developers.find((d) => d.slug === slug);
  if (!developer) return { title: "개발자" };
  return {
    title: developer.name,
    description: developer.description.ko,
    openGraph: {
      title: `${developer.name} | COMET DEVELOPS`,
      description: developer.description.ko,
    },
  };
}

export default async function DeveloperLayout({ children, params }: Props) {
  const { slug } = await params;
  const developer = developers.find((d) => d.slug === slug && d.hasPage);
  if (!developer) notFound();
  return <>{children}</>;
}
