import Link from "next/link";
export default function Brand() {
  return (
    <Link className="brand" href="/">
      <svg
        aria-hidden
        viewBox="23 14 59 61"
        width="43"
        height="45"
        style={{ color: "var(--ink)" }}
      >
        <g
          fill="none"
          strokeWidth="2.65"
          strokeLinejoin="miter"
          strokeLinecap="butt"
        >
          <path
            stroke="currentColor"
            d="M41 17H59L74 30V55L67 61M26 31V55L40 68Q42 69 46 68L59 56M26 55L40 44V50L48 57M32 25L40 32L50 24L59 17M59 31L67 24M67 37L74 30M67 37L60 44V50L54 56M60 44L74 55M33 61L41 54M26 45L40 32M70 72L53 56"
          />
          <path
            stroke="var(--teal)"
            d="M33 38L26 31L41 17L59 31M40 44L33 38M40 50L48 56H59L77 72H64L54 63"
          />
          <path
            stroke="currentColor"
            d="M26 31L33 24M33 38L40 44M48 57L54 63M67 37L59 31M74 43L67 37M59 17L54 21.3M26 45L33 39M67 61L61 55.5"
          />
        </g>
      </svg>
      Quant Club DAU
    </Link>
  );
}
