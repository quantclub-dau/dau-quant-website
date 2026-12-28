import Link from "next/link";
import { Figure, formulas } from "./Figure";
import { Formula } from "./Formula";
import { readable, type Catalog } from "@/lib/schema";
export default function Atlas({ problems }: { problems: Catalog["problems"] }) {
  const topics = [...new Set(problems.map((p) => p.topic))]
    .map((topic) => ({
      topic,
      total: problems.filter((p) => p.topic === topic).length,
    }))
    .sort((a, b) => b.total - a.total || a.topic.localeCompare(b.topic));
  return (
    <div className="atlas">
      {topics.map(({ topic, total }) => (
        <Link
          key={topic}
          href={"/problems?Topic=" + encodeURIComponent(readable(topic))}
        >
          <Figure topic={topic} />
          <strong>{readable(topic)}</strong>
          <span className="atlas-foot">
            {formulas[topic] && <Formula tex={formulas[topic]} />}
            <small>
              {total} {total === 1 ? "problem" : "problems"}
            </small>
          </span>
        </Link>
      ))}
    </div>
  );
}
