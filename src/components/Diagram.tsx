// Small vector studies for the library, problem bank and learning paths.
export function Diagram({ name }: { name: string }) {
  const count = Array.from({ length: 9 }, (_, i) => i);
  if (!["Problem bank", "Resource library", "Learning roadmaps"].includes(name))
    return null;
  return (
    <svg
      className="diagram"
      aria-hidden
      viewBox="0 0 420 200"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.35"
    >
      {name === "Problem bank"
        ? count.map((i) => (
            <g key={i} style={{ animationDelay: i * 53 + "ms" }}>
              {count.slice(0, i + 1).map((j) => {
                const x = 210 - i * 19 + j * 38,
                  y = 12 + 22 * i;
                return (
                  <g key={j}>
                    <path
                      d={
                        i
                          ? "M" + (x - 19) + " " + (y - 22) + "l19 22 19 -22"
                          : ""
                      }
                      opacity=".26"
                    />
                    <circle cx={x} cy={y} r={3.6} fill="var(--bg)" />
                  </g>
                );
              })}
            </g>
          ))
        : name === "Resource library"
          ? count.map((i) => (
              <path
                key={i}
                style={{ animationDelay: i * 44 + "ms" }}
                opacity={0.35 + 0.065 * i}
                fill="var(--bg)"
                d={"M65 " + (46 + i * 13) + "l170 -40 120 46 -170 41Z"}
              />
            ))
          : count.slice(0, 7).map((i) => (
              <g key={i} style={{ animationDelay: i * 50 + "ms" }}>
                <path
                  d={
                    "M32 100 H110 C210 100 170 " +
                    (16 + i * 28) +
                    " 286 " +
                    (16 + i * 28) +
                    "h78"
                  }
                  opacity={i % 3 === 0 ? 1 : 0.45}
                />
                <circle cx={364} cy={16 + i * 28} r="5" fill="var(--bg)" />
                <circle cx={32} cy={100} r="6" fill="var(--mint)" />
              </g>
            ))}
    </svg>
  );
}
