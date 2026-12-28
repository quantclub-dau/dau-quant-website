import { configured } from "@/lib/catalog";
import { member } from "@/lib/admin";
import { redirect } from "next/navigation";
import Login from "./Login";
import Link from "next/link";
import Brand from "@/components/Brand";
import { Diagram } from "@/components/Diagram";
// Reads the session, so it must never be built as a static page.
export const dynamic = "force-dynamic";
export default async function Page() {
  if (await member()) redirect("/admin");
  return (
    <main className="gate">
      <div className="gate-form">
        <Brand />
        <h1>Coordinator sign-in</h1>
        {configured ? (
          <Login emailEnabled={process.env.ENABLE_EMAIL_LOGIN === "true"} />
        ) : (
          <p>
            Sign-in is unavailable here. The club database hasn’t been
            connected.
          </p>
        )}
        <Link className="back" href="/">
          Return to the club
        </Link>
      </div>
      <div className="gate-figure grid-bg" aria-hidden>
        <Diagram name="Problem bank" />
      </div>
    </main>
  );
}
