import Link from "next/link";
export default function Brand() {
  return (
    <Link className="brand" href="/">
      <span className="brand-mark" aria-hidden="true" />
      Quant Club DAU
    </Link>
  );
}
