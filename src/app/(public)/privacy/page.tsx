import Link from "next/link";
import { catalog } from "@/lib/catalog";
import { Title } from "@/components/Editorial";
import { MathText } from "@/components/MathText";
export const metadata = {
  title: "Privacy",
  description: "What Quant Club DAU keeps when you use this website, and why.",
};
// This describes what the code does. Update it with any change to sign-in, storage or backups.
export default async function Privacy() {
  const { email } = (await catalog()).settings.social_links;
  const visits = process.env.ENABLE_VISITOR_ANALYTICS === "true";
  const sections = [
    [
      "Without an account",
      `You can read everything and practise without signing in. Your theme, saved problems and two-minute drill scores stay in your browser. Clearing this site’s data removes them.

${
  visits
    ? "We count page visits with Vercel Web Analytics, which does not use cookies."
    : "We do not use advertising or visitor tracking."
} Our hosting provider, Vercel, processes technical details such as your IP address to deliver the site.`,
    ],
    [
      "When you sign in",
      `Only the Quant League and the coordinator area need an account. Google sends us your name, your email address and a link to your profile picture. We never receive your password, and we cannot read your Gmail, Drive or contacts.

We use your email to check that you belong to the university or the coordinator team. We use your name to suggest a leaderboard name. We do not use the picture. A cookie keeps you signed in until you sign out.`,
    ],
    [
      "When you play",
      `We keep the public name you choose, the rounds you open, and each answer with its time, result and how sure you said you were.

- **Everyone** can see your public name and scores after a round closes.
- **Publishing coordinators** can also see your email address and your answers, so they can check results.
- **You** are the only person shown how sure you were. Coordinators who manage the database could look it up, but the site does not show it to them.`,
    ],
    [
      "Coordinators",
      `For people who edit the site, we keep their name, email address, role and a history of the changes they make.`,
    ],
    [
      "Where it is kept",
      `Accounts and League records are stored with Supabase, our database provider. Google handles sign-in and Vercel runs the website. We do not sell your information, use it for advertising or give it to anyone else.`,
    ],
    [
      "Change or delete it",
      `You can change your public name on the League page. To see your records or have your account and League history deleted, ${
        email
          ? `write to [${email}](mailto:${email}) from the address you sign in with`
          : "contact a club coordinator"
      }. We keep them until you ask.

Encrypted database backups are deleted after 28 days, so a deleted record can stay in a backup until then. You can also remove this site’s access from your [Google Account](https://myaccount.google.com/connections).`,
    ],
  ];
  return (
    <>
      <Title title="Privacy">
        What this website keeps about you, who can see it and how to have it
        deleted.
      </Title>
      <div className="wrap">
        {sections.map(([title, body]) => (
          <section className="split about" key={title}>
            <h2>{title}</h2>
            <MathText>{body}</MathText>
          </section>
        ))}
        <p className="legal-note">
          Last updated 28 December 2026. See also the{" "}
          <Link href="/terms">terms of use</Link>.
        </p>
      </div>
    </>
  );
}
