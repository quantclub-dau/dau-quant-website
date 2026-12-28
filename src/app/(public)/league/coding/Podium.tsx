import type { Round } from "@/lib/league";
import { elapsed, type standings } from "@/lib/league-scores";
type Standing = ReturnType<typeof standings>[number];

// A mirrored 5×5 tile gives each handle a stable mark without loading CF avatars.
export function PlayerMark({ handle }: { handle: string }) {
  let seed = 5381;
  for (const ch of handle.toLowerCase())
    seed = (Math.imul(seed, 33) ^ ch.charCodeAt(0)) >>> 0;
  let path = "";
  for (let y = 0; y < 5; y++)
    for (let x = 0; x < 5; x++) {
      if ((seed >>> (y * 3 + Math.min(x, 4 - x))) & 1 || (x === 2 && y === 2))
        path += "M" + x + " " + y + "h1v1h-1Z";
    }
  return (
    <svg
      viewBox="-1 -1 7 7"
      aria-hidden
      className="ql-mark"
      style={{ color: "hsl(" + (seed % 360) + " 66% 72%)" }}
    >
      <path d={path} fill="currentColor" />
    </svg>
  );
}

export function FormStrip({
  player,
  rounds,
}: {
  player: Standing;
  rounds: Round[];
}) {
  const results = new Map(player.history.map((h) => [h.round.cf_id, h]));
  return (
    <span className="ql-form" aria-hidden>
      {rounds.map((r, i) => {
        const h = results.get(r.cf_id);
        return (
          <i
            key={r.cf_id}
            style={{ animationDelay: i * 38 + "ms" }}
            data-result={
              !h ? "absent" : h.bonus ? "placed" : h.points ? "solved" : "miss"
            }
          />
        );
      })}
    </span>
  );
}

function Medal({ place }: { place: number }) {
  return (
    <svg viewBox="0 0 132 90" className="ql-medal" aria-hidden>
      {[-1, 1].map((direction) => (
        <g
          key={direction}
          transform={"translate(66,0) scale(" + direction + ",1)"}
          fill="currentColor"
        >
          <path
            d="M14 78Q49 67 51 28"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
          />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <g key={i} transform={"rotate(" + -i * 12 + " 0 24)"}>
              <path
                d="M52 35Q45 30 48 19Q54 24 52 35M51 39Q52 28 62 25Q60 35 51 39"
                opacity={1 - i * 0.08}
              />
            </g>
          ))}
        </g>
      ))}
      <path
        d="M66 5 93 21V55L66 72 39 55V21Z"
        stroke="currentColor"
        strokeWidth="2"
        fill="currentColor"
        fillOpacity=".08"
      />
      <path
        d="M66 10 89 24V53L66 67 43 53V24Z"
        stroke="currentColor"
        strokeOpacity=".45"
        fill="none"
      />
      <text
        x="66"
        y="51"
        fill="currentColor"
        fontSize="35"
        fontWeight="700"
        textAnchor="middle"
      >
        {place}
      </text>
    </svg>
  );
}
function reveal(handle: string) {
  const item = document.getElementById("player-" + handle);
  if (item instanceof HTMLDetailsElement) {
    item.open = true;
    item.querySelector("summary")?.focus({ preventScroll: true });
    item.scrollIntoView({ block: "center" });
  }
}
export function Podium({
  rows,
  weekly,
}: {
  rows: Standing[];
  weekly: boolean;
}) {
  const leaders = rows.filter((p) => p.rank <= 3 && p.total > 0);
  if (!leaders.length) return null;
  const places = Array.from(new Set(leaders.map((p) => p.rank)));
  return (
    <div className="ql-podium" role="group" aria-label="Top places">
      {places.map((rank) => {
        const tied = leaders.filter((p) => p.rank === rank);
        return (
          <section
            key={rank}
            data-place={rank}
            className="ql-step"
            aria-label={"Place " + rank}
          >
            <Medal place={rank} />
            <div className="ql-plinth">
              <div className="ql-score">
                <strong>{tied[0].total}</strong> pts
              </div>
              <div className="ql-tied">
                {tied.map((p) => (
                  <button
                    key={p.handle}
                    onClick={() => reveal(p.handle)}
                    aria-label={"Show history for " + p.handle}
                  >
                    <span>{p.name || p.handle}</span>
                    <small>
                      {weekly
                        ? elapsed(p.history[0].seconds)
                        : p.solves + (p.solves === 1 ? " solve" : " solves")}
                    </small>
                  </button>
                ))}
              </div>
            </div>
          </section>
        );
      })}
    </div>
  );
}
