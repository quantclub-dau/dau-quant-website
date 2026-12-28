import Link from "next/link";
import TrackMap from "@/components/TrackMap";
import { Title, Entry, Empty } from "@/components/Editorial";
import { catalog } from "@/lib/catalog";
import { tracks } from "@/lib/schema";
import { MathText } from "@/components/MathText";
import { ArrowUpRight } from "lucide-react";
export const metadata = { title: "Learning roadmaps" };
export default async function Roadmaps({
  searchParams,
}: {
  searchParams: Promise<{ track?: string }>;
}) {
  const [c, { track }] = await Promise.all([catalog(), searchParams]);
  const active =
    track && Object.hasOwn(tracks, track)
      ? (track as keyof typeof tracks)
      : "foundations";
  const steps = c.roadmap_steps.filter((s) => s.track === active);
  return (
    <>
      <Title title="Learning roadmaps">
        Start with the mathematical core or choose a role. Each step pairs a
        hands-on exercise with suggested reading.
      </Title>
      <section className="wrap map-section" aria-label="All tracks">
        <TrackMap steps={c.roadmap_steps} active={active} />
      </section>
      <div className="wrap inner track-detail">
        <div className="track-head">
          <h2 id="track">{tracks[active]}</h2>
          <div className="track-tabs">
            {Object.entries(tracks).map(([key, v]) => (
              <Link
                key={key}
                href={"?track=" + key}
                scroll={false}
                aria-current={key === active ? "page" : undefined}
              >
                {v}
              </Link>
            ))}
          </div>
        </div>
        <div className="steps">
          {steps.length ? (
            steps.map((s, i) => (
              <details key={active + i} open={i === 0}>
                <summary>
                  <span className="phase">{s.phase_number}</span>
                  {s.title}
                </summary>
                <MathText>{s.objectives_md}</MathText>
                {s.links.map((slug) => {
                  const r = c.resources.find((r) => r.slug === slug);
                  return r ? (
                    <Entry
                      key={slug}
                      title={r.title}
                      href={r.url}
                      subtitle={r.author_org ?? r.topic}
                    />
                  ) : null;
                })}
              </details>
            ))
          ) : (
            <Empty title="No steps published yet">
              You can browse the resource library in the meantime.
            </Empty>
          )}
          <Link href="/resources" className="btn mt-8">
            All resources <ArrowUpRight />
          </Link>
        </div>
      </div>
    </>
  );
}
