const levels = [
  ["easy", "beginner"],
  ["medium", "intermediate"],
  ["hard", "advanced"],
];
export function Level({ value }: { value: string }) {
  const step = levels.findIndex((l) => l.includes(value.toLowerCase()));
  return (
    <span className="level">
      {step >= 0 && (
        <svg width="17" height="12" viewBox="0 0 17 12" aria-hidden>
          {[0, 1, 2].map((i) => (
            <rect
              key={i}
              x={i * 6}
              y={8 - i * 4}
              width="4"
              height={4 + i * 4}
              fill="currentColor"
              opacity={i <= step ? 1 : 0.25}
            />
          ))}
        </svg>
      )}
      {value}
    </span>
  );
}
