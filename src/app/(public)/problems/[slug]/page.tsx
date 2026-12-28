import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { catalog } from "@/lib/catalog";
import { readable } from "@/lib/schema";
import { MathText } from "@/components/MathText";
import CopyText from "@/components/Copy";
import { Practice } from "@/components/Practice";
import { Figure } from "@/components/Figure";
import { Level } from "@/components/Level";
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
  const i = c.problems.findIndex((p) => p.slug === slug),
    p = c.problems[i];
  if (!p) notFound();
  const previous = c.problems[i - 1],
    next = c.problems[i + 1];
  const topic = readable(p.topic);
  const related = c.problems
    .filter((q) => q.topic === p.topic && q !== p)
    .slice(0, 4);
  return (
    <article className="wrap inner solve">
      <Link href="/problems" className="back">
        <ArrowLeft size={17} /> All problems
      </Link>
      <div className="solve-grid">
        <div>
          <h1>{p.title}</h1>
          <p className="solve-meta">
            <Link href={"/problems?Topic=" + encodeURIComponent(topic)}>
              {topic}
            </Link>
            <Level value={readable(p.difficulty)} />
            {!p.round && <span className="code">{p.code}</span>}
          </p>
          <div className="statement">
            <MathText>{p.statement_md}</MathText>
          </div>
          <div className="line source">
            <small>
              {p.round ? (
                <>
                  From the Quant League round{" "}
                  <Link href={"/league/" + p.round.slug}>{p.round.title}</Link>
                </>
              ) : (
                p.source_credit
              )}
            </small>
            <CopyText text={p.statement_md} />
          </div>
        </div>
        <aside className="solve-side">
          <Figure topic={p.topic} />
          <Practice
            key={p.code}
            id={p.code}
            answer={p.quick_answer}
            tolerance={p.tolerance}
            next={next && { title: next.title, href: "/problems/" + next.slug }}
          />
        </aside>
        <div>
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
          {related.length > 0 && (
            <nav className="related" aria-label={"More " + topic}>
              <strong>More {topic.toLowerCase()}</strong>
              {related.map((q) => (
                <Link key={q.slug} href={"/problems/" + q.slug}>
                  {q.title}
                  <Level value={readable(q.difficulty)} />
                </Link>
              ))}
            </nav>
          )}
        </div>
      </div>
      <nav className="pager" aria-label="Problems">
        {previous && (
          <Link href={"/problems/" + previous.slug}>
            <ArrowLeft size={19} aria-hidden />
            <span>
              <small>Previous problem</small>
              {previous.title}
            </span>
          </Link>
        )}
        {next && (
          <Link href={"/problems/" + next.slug} className="forward">
            <span>
              <small>Next problem</small>
              {next.title}
            </span>
            <ArrowRight size={19} aria-hidden />
          </Link>
        )}
      </nav>
    </article>
  );
}
