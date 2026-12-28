import Link from "next/link";
import { catalog } from "@/lib/catalog";
import { Title } from "@/components/Editorial";
import { MathText } from "@/components/MathText";
export const metadata = {
  title: "Terms of use",
  description: "The rules for using the Quant Club DAU website and League.",
};
export default async function Terms() {
  const { email } = (await catalog()).settings.social_links;
  const sections = [
    [
      "Learning, not advice",
      `Problems, notes and simulations here are for study. Nothing on this site is financial advice. Simulations are simplified models and do not predict real prices.`,
    ],
    [
      "Playing the League",
      `- Use your own verified university account.
- Answer by yourself while a round is open. Discuss the method after it closes.
- Choose a public name that is suitable for a university website.
- Do not try to reach unopened questions, answers or another person’s account.

Coordinators can correct a question and mark it again, change or hide an unsuitable name, and withdraw a round. League points have no cash value.`,
    ],
    [
      "Links to other sites",
      `Competitions, internships and learning resources are run by other organizations. Check dates and eligibility on their websites.`,
    ],
    [
      "Availability",
      `Students run this website. We try to keep it correct and online, but we cannot promise that it always will be.${
        email
          ? ` If you find a mistake, write to [${email}](mailto:${email}).`
          : ""
      }`,
    ],
  ];
  return (
    <>
      <Title title="Terms of use">
        A few rules for using this website and playing the League fairly.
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
          <Link href="/privacy">privacy page</Link>.
        </p>
      </div>
    </>
  );
}
