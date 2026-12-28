import Link from "next/link";
export default function Missing() {
  return (
    <main className="wrap inner">
      <span className="label">404</span>
      <h1>Page not found</h1>
      <Link href="/" className="btn primary">
        Back to Quant Club DAU
      </Link>
    </main>
  );
}
