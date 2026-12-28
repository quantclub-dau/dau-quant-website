import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { catalog, configured, publicClient } from "@/lib/catalog";
import { publishedRound } from "@/lib/league";
import { bonuses } from "@/lib/league-scores";
import Board from "./Board";

import "./league.css";

export const metadata = {
  title: "Coding board · Quant League",
  description:
    "Weekly mathematics and probability contests, standings and solutions from Quant Club DAU.",
};
export const dynamic = "force-dynamic";

function Curve() {
  const y = [...bonuses, 0].map((b) => 148 - b * 10);
  return (
    <div className="ql-curve">
      <svg
        viewBox="0 0 410 207"
        role="img"
        aria-label="Points by solve order. First 110, second 107, third 105, all other solves 100."
      >
        <g className="ql-lines">
          {[48, 98, 148].map((n) => (
            <path key={n} d={"M22 " + n + "H395"} />
          ))}
          {[62, 157, 252, 347].map((n) => (
            <path key={n} d={"M" + n + " 20V166"} />
          ))}
        </g>
        <path
          d="M24 48H109V78H205V98H300V148H391V166H24Z"
          fill="url(#league-fill)"
        />
        <defs>
          <linearGradient id="league-fill" x1="0" y1="0" x2="0" y2="1">
            <stop stopColor="currentColor" stopOpacity=".24" />
            <stop offset="1" stopColor="currentColor" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path
          className="ql-trace"
          d="M24 48H109V78H205V98H300V148H391"
          pathLength="1"
        />
        {y.map((v, i) => (
          <g key={v} transform={"translate(" + (62 + i * 95) + "," + v + ")"}>
            <circle r="5" />
            <text y="-14">{100 + (bonuses[i] ?? 0)}</text>
            <text y={189 - v} className="ql-axis">
              {["1st", "2nd", "3rd", "4th +"][i]}
            </text>
          </g>
        ))}
      </svg>
      <span>Points by solve order</span>
    </div>
  );
}
async function read() {
  if (!configured) return [];
  try {
    const { data, error } = await publicClient().rpc("league_snapshot");
    if (error) return null;
    return publishedRound.array().parse(data);
  } catch {
    return null;
  }
}
export default async function League() {
  const c = await catalog();
  // Kept ready for later. Coordinators turn it on under Settings, Quant League.
  if (!c.settings.league.show_coding_board) redirect("/league");
  const records = await read();
  const warmup = c.problems.find((p) => p.is_weekly_pick);
  return (
    <div className={"ql wrap" + (records?.length ? " ql-season" : "")}>
      <section className="ql-intro">
        <div>
          <Link href="/league" className="back">
            <ArrowLeft size={17} /> Quant League
          </Link>
          <h1>Coding board</h1>
          <p>
            Solve the club’s Codeforces contests on your own and your handle and
            results appear here automatically. These points stay separate from
            the weekly League.
          </p>
        </div>
        {records?.length ? (
          <a href="#rules" className="ql-rule-link">
            Scoring rules ↓
          </a>
        ) : (
          <Curve />
        )}
      </section>
      {records === null ? (
        <div className="ql-blank" role="alert">
          <h2>Standings unavailable</h2>
          <p>The league could not load the last sync.</p>
          <Link href="/league/coding" className="btn">
            Retry
          </Link>
        </div>
      ) : (
        <Board
          all={records.map((r) => ({
            ...r,
            editorial: r.editorial ? "available" : null,
          }))}
          now={Date.now()}
          warmup={warmup?.slug}
        />
      )}
      <section id="rules" className="ql-rules">
        <div>
          <h2>How to play</h2>
          {!!records?.length && <Curve />}
        </div>
        <div>
          <h3>01 / Enter on Codeforces</h3>
          <p>
            Open the weekly contest and join its group if required. Use the same
            Codeforces account each week. Once you appear in the official
            standings, the next sync adds your handle and results to the public
            leaderboard.
          </p>
          <h3>02 / Solve solo</h3>
          <p>
            Enter as an official individual contestant. A solve before the
            deadline earns 100 points. The first three places earn 10, 7 and 5
            extra. Tied times share the same place and skip the next place. A
            solve without a recorded time earns the base score.
          </p>
          <h3>03 / Follow your season</h3>
          <p>
            Practice, virtual entries and teams do not count. A round belongs to
            the month it starts in India. Monthly and overall standings add
            points, then compare solves. Equal totals and solve counts share a
            rank. A streak counts consecutive solved rounds in your selection.
          </p>
          <p>
            Results can change during judging. Look for the final sync below the
            round title. <Link href="/problems">Practise between rounds ↗</Link>
          </p>
        </div>
      </section>
    </div>
  );
}
