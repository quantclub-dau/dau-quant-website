import { catalog } from "@/lib/catalog";
import { Title } from "@/components/Editorial";
import { MathText } from "@/components/MathText";
import Team from "@/components/Team";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
export const metadata = { title: "About" };
export default async function About() {
  const {
    settings: { about, social_links: s },
    team_members: team,
  } = await catalog();
  return (
    <>
      <Title eyebrow="Dhirubhai Ambani University" title="Quant Club DAU">
        Gandhinagar, Gujarat, India
      </Title>
      <div className="wrap">
        <section className="split about">
          <h2>What we study</h2>
          <div>
            <MathText>{about.vision_md}</MathText>
            <Link href="/roadmaps" className="accent">
              Explore the roadmaps <ArrowRight size={18} />
            </Link>
          </div>
        </section>
        {team.length > 0 && <Team members={team} />}
        <section className="split about" id="join">
          <h2>Get involved</h2>
          <div>
            <MathText>{about.how_to_join_md}</MathText>
            <div className="actions mt-6">
              {s.join_url ? (
                <a className="btn primary" href={s.join_url}>
                  Join club ↗
                </a>
              ) : s.email ? (
                <a
                  className="btn primary"
                  href={
                    "mailto:" +
                    s.email +
                    "?subject=Joining%20Quant%20Club%20DAU"
                  }
                >
                  Email to join ↗
                </a>
              ) : (
                <Link className="btn primary" href="/problems">
                  Try a problem <ArrowRight />
                </Link>
              )}
              <Link className="btn" href="/sessions">
                View sessions
              </Link>
              {s.linkedin_url && (
                <a className="accent" href={s.linkedin_url}>
                  LinkedIn ↗
                </a>
              )}
              {s.instagram_url && (
                <a className="accent" href={s.instagram_url}>
                  Instagram ↗
                </a>
              )}
            </div>
            <div className="mt-5">
              {s.email && (
                <a className="accent" href={"mailto:" + s.email}>
                  {s.email}
                </a>
              )}
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
