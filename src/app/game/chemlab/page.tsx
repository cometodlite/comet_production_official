import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Chemistry Lab",
  description: "폐기된 COMET DEVELOPS 게임",
};

export default function ChemistryLabPage() {
  return (
    <section className="flex min-h-svh flex-col items-center justify-center gap-4 px-6 text-center">
      <h1 className="text-3xl font-bold">Chemistry Lab</h1>
      <p>폐기된 게임입니다. · This game has been retired.</p>
      <Link href="/" className="btn-ghost">
        홈으로
      </Link>
    </section>
  );
}
