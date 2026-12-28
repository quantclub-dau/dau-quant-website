import { Directory } from "@/components/Directory";
import { Title } from "@/components/Editorial";
import { catalog } from "@/lib/catalog";
import { readable } from "@/lib/schema";
export const metadata = { title: "Problem bank" };
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  const [c, initial] = await Promise.all([catalog(), searchParams]);
  return (
    <>
      <Title title="Problem bank">
        Work through a question at your own pace. Open a hint when you need a
        nudge, then compare your reasoning with the solution.
      </Title>
      <div className="wrap inner">
        <Directory
          initial={initial}
          rows={c.problems.map((p) => ({
            problem: p.code,
            title: p.title,
            href: "/problems/" + p.slug,
            meta: p.round ? "Quant League" : p.code,
            fields: {
              Topic: [readable(p.topic)],
              Difficulty: [readable(p.difficulty)],
              Role: p.role_tags,
            },
          }))}
        />
      </div>
    </>
  );
}
