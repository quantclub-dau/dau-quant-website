import Link from "next/link";
import { tracks, type Catalog } from "@/lib/schema";
export default function TrackMap({
  steps,
  active,
}: {
  steps: Catalog["roadmap_steps"];
  active?: string;
}) {
  const routes = Object.entries(tracks)
    .map(([key, label]) => ({
      key,
      label,
      steps: steps.filter((s) => s.track === key),
    }))
    .filter((t) => t.steps.length);
  if (routes.length < 2) return null;
  const trunk = routes.find((t) => t.key === "foundations"),
    roles = routes.filter((t) => t !== trunk);
  const route = (t: (typeof routes)[number]) => (
    <Link
      key={t.key}
      href={"/roadmaps?track=" + t.key + "#track"}
      className={t === trunk ? "route trunk" : "route"}
      data-active={t.key === active || undefined}
    >
      <strong>{t.label}</strong>
      <span className="stops">
        {t.steps.map((s) => (
          <span key={s.phase_number + "-" + s.step_order}>{s.title}</span>
        ))}
      </span>
    </Link>
  );
  return (
    <div className="track-map">
      {trunk && route(trunk)}
      {trunk && (
        <svg
          className="junction"
          viewBox={"0 0 100 " + roles.length * 100}
          preserveAspectRatio="none"
          aria-hidden
        >
          {roles.map((t, i) => (
            <path
              key={t.key}
              className={t.key === active ? "on" : undefined}
              d={
                "M0 " +
                roles.length * 50 +
                "C55 " +
                roles.length * 50 +
                " 45 " +
                (i * 100 + 50) +
                " 100 " +
                (i * 100 + 50)
              }
            />
          ))}
        </svg>
      )}
      <div className="branches">{roles.map(route)}</div>
    </div>
  );
}
