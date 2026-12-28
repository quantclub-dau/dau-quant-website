import Link from "next/link";
import { tracks, type Catalog } from "@/lib/schema";
export default function TrackComparison({
  steps,
}: {
  steps: Catalog["roadmap_steps"];
}) {
  const available = Object.entries(tracks)
    .map(([key, label]) => ({
      key,
      label,
      steps: steps.filter((s) => s.track === key),
    }))
    .filter((t) => t.steps.length);
  if (available.length < 2) return null;
  return (
    <section className="wrap track-comparison">
      <span className="label kicker">Side by side</span>
      <h2>Compare the tracks</h2>
      <div className="comparison-head" aria-hidden="true">
        <span>Track</span>
        <span>First exercise</span>
        <span>Where it leads</span>
      </div>
      {available.map((t) => (
        <Link href={"/roadmaps?track=" + t.key + "#track"} key={t.key}>
          <strong>{t.label} ↗</strong>
          <span>
            <small>First exercise</small>
            {t.steps[0].title}
          </span>
          <span>
            <small>Where it leads</small>
            {t.steps.at(-1)?.title}
          </span>
        </Link>
      ))}
    </section>
  );
}
