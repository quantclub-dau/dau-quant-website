import Link from "next/link";
import Public from "./(public)/layout";
export const metadata = { title: "Page not found" };
// Keeps the menu and search, so a wrong link is not a dead end.
export default function Missing() {
  return (
    <Public>
      <div className="wrap inner">
        <h1>Page not found</h1>
        <p>
          The link may be old or mistyped. Use the search at the top, or start
          from one of these.
        </p>
        <div className="actions mt-6">
          <Link href="/" className="btn primary">
            Homepage
          </Link>
          <Link href="/league" className="btn">
            Quant League
          </Link>
          <Link href="/problems" className="btn">
            Problems
          </Link>
          <Link href="/roadmaps" className="btn">
            Roadmaps
          </Link>
        </div>
      </div>
    </Public>
  );
}
