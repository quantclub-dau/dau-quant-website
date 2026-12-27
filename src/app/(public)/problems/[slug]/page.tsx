import { notFound } from "next/navigation";
import { Detail, Entry } from "@/components/Editorial";
import { catalog } from "@/lib/catalog";
import { readable } from "@/lib/schema";
import { MathText } from "@/components/MathText";
import CopyText from "@/components/Copy";
import { Practice } from "@/components/Practice";
type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  return {
    title:
      (await catalog()).problems.find((p) => p.slug === slug)?.title ??
      "Problem",
  };
}
export default async function Page({ params }: Props) {
  const [c, { slug }] = await Promise.all([catalog(), params]);
  const p = c.problems.find((p) => p.slug === slug);
  if (!p) notFound();
  const next = c.problems[(c.problems.indexOf(p) + 1) % c.problems.length];
  return (
    <Detail
      back="problems"
      title={p.title}
      tag={[p.code, readable(p.topic), p.difficulty].join(" / ")}
    >
      <MathText>{p.statement_md}</MathText>
      <div className="line mb-10">
        <small>{p.source_credit}</small>
        <CopyText text={p.statement_md} />
      </div>
      <Practice key={p.code} id={p.code} answer={p.quick_answer} />
      {p.hint_md && (
        <details>
          <summary>Hint</summary>
          <MathText>{p.hint_md}</MathText>
        </details>
      )}
      <details>
        <summary>Step-by-step solution</summary>
        <MathText>{p.solution_md}</MathText>
      </details>
      {next !== p && (
        <div className="mt-14">
          <Entry
            tag="Next problem"
            title={next.title}
            href={"/problems/" + next.slug}
          />
        </div>
      )}
    </Detail>
  );
}
