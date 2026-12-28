import { configured } from "@/lib/catalog";
import { member } from "@/lib/admin";
import { redirect } from "next/navigation";
import Login from "./Login";
import Link from "next/link";
export default async function Page() {
  if (await member()) redirect("/admin");
  return (
    <section className="detail mx-auto mt-16">
      <span className="label kicker">Club administration</span>
      <h1>Coordinator sign-in</h1>
      {configured ? (
        <Login emailEnabled={process.env.ENABLE_EMAIL_LOGIN === "true"} />
      ) : (
        <p>
          Sign-in is unavailable here. The club database hasn’t been connected.
        </p>
      )}
      <Link className="btn mt-10" href="/">
        Return to the club
      </Link>
    </section>
  );
}
