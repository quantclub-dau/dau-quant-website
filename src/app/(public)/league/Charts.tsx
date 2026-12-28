import type { HomeRound, Me } from "@/lib/quant";
import { Figure } from "@/components/Figure";

// The shape of a round before anyone has seen a question.
export function Slots({ questions }: { questions: HomeRound["questions"] }) {
  return (
    <ul className="lg-slots">
      {questions.map((q, i) => (
        <li key={i}>
          <Figure topic={q.topic ?? ""} />
          <strong>
            {q.points}
            <span className="sr-only"> points</span>
          </strong>
          <small>{q.topic ?? "Question " + (i + 1)}</small>
        </li>
      ))}
    </ul>
  );
}

// How often each stated confidence turned out right. The diagonal is perfect judgement.
export function Calibration({ points }: { points: Me["calibration"] }) {
  const n = points.reduce((a, p) => a + p.total, 0);
  if (!n)
    return (
      <p className="lg-none">
        Say how sure you are when you answer. After the round closes, this shows
        whether your 75% really means 75%.
      </p>
    );
  // Mean squared distance between what was said and what happened.
  const brier =
    points.reduce(
      (sum, { said, right, total }) =>
        sum +
        right * (1 - said / 100) ** 2 +
        (total - right) * (said / 100) ** 2,
      0,
    ) / n;
  const x = (v: number) => 44 + v * 2.2,
    y = (v: number) => 236 - v * 2.2;
  return (
    <figure className="lg-calibration">
      <svg
        viewBox="0 0 300 268"
        role="img"
        aria-label="Confidence compared with results. The list beside it gives the same values."
      >
        <path
          className="lg-guides"
          d={[0, 50, 100]
            .map((v) => "M44 " + y(v) + "H264M" + x(v) + " 16V236")
            .join("")}
        />
        <path
          className="lg-ideal"
          d={"M" + x(0) + " " + y(0) + "L" + x(100) + " " + y(100)}
        />
        {points.map((p) => (
          <circle
            key={p.said}
            cx={x(p.said)}
            cy={y((100 * p.right) / p.total)}
            r={Math.min(13, 5 + Math.sqrt(p.total) * 1.6)}
          >
            <title>
              {"Said " + p.said + "%, right " + p.right + " of " + p.total}
            </title>
          </circle>
        ))}
        {[0, 50, 100].map((v) => (
          <g key={v} className="lg-axis">
            <text x={x(v)} y="256">
              {v}%
            </text>
            <text x="36" y={y(v) + 4} textAnchor="end">
              {v}%
            </text>
          </g>
        ))}
      </svg>
      <figcaption>
        <strong>Said across, right upwards</strong>
        <ul>
          {points.map((p) => (
            <li key={p.said}>
              Said {p.said}%, right {p.right} of {p.total}
            </li>
          ))}
        </ul>
        <p>
          Brier score {brier.toFixed(2)}. Zero is perfect, and always saying 50%
          scores 0.25.
        </p>
      </figcaption>
    </figure>
  );
}
export function Spread({ scores, own }: { scores: number[]; own?: number }) {
  const bins = Array.from({ length: 10 }, (_, i) => ({
    from: i * 10,
    to: i === 9 ? 100 : i * 10 + 9,
    count: scores.filter((s) => Math.min(9, Math.floor(s / 10)) === i).length,
  }));
  const top = Math.max(1, ...bins.map((b) => b.count));
  const mean = scores.reduce((a, b) => a + b, 0) / scores.length;
  return (
    <figure className="lg-spread">
      <div>
        {bins.map((b) => {
          const here =
            own !== undefined &&
            Math.min(9, Math.floor(own / 10)) * 10 === b.from;
          return (
            <span
              key={b.from}
              data-own={here || undefined}
              title={b.from + " to " + b.to + " points: " + b.count}
            >
              <b>{b.count || ""}</b>
              <i style={{ height: (100 * b.count) / top + "%" }} />
              <small>{b.from === 90 ? "90+" : b.from}</small>
              <span className="sr-only">
                {b.from} to {b.to} points: {b.count}
              </span>
            </span>
          );
        })}
      </div>
      <figcaption>
        Players by score. The average is {mean.toFixed(1)}
        {own !== undefined && ", and yours is " + own}.
      </figcaption>
    </figure>
  );
}
