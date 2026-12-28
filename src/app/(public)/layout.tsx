import Link from "next/link";
import { Analytics } from "@vercel/analytics/next";
import Brand from "@/components/Brand";
import Nav from "@/components/Nav";
import { catalog, searchIndex } from "@/lib/catalog";
import { ArrowUpRight } from "lucide-react";
export const revalidate = 300;
export default async function Public({
  children,
}: {
  children: React.ReactNode;
}) {
  const c = await catalog(),
    social = c.settings.social_links;
  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      {c.announcements.map((a) => (
        <aside className="notice" key={a.message}>
          {a.message}{" "}
          {a.link_url && (
            <a href={a.link_url}>{a.link_label || "Learn more"} ↗</a>
          )}
        </aside>
      ))}
      <Nav
        labels={c.settings.navigation}
        items={searchIndex(c)}
        join={social.join_url}
      />
      <main id="main">{children}</main>
      {process.env.ENABLE_VISITOR_ANALYTICS === "true" && <Analytics />}
      <footer>
        <div className="wrap foot">
          <div>
            <Brand />
            <p>
              Dhirubhai Ambani University
              <br />
              Gandhinagar, Gujarat, India
            </p>
            <Link href="/privacy">Privacy</Link>
            <Link href="/terms">Terms of use</Link>
          </div>
          <div>
            <strong>Learn</strong>
            <Link href="/roadmaps">Roadmaps</Link>
            <Link href="/problems">Problem bank</Link>
            <Link href="/resources">Resources</Link>
            <Link href="/#workbench">Workbench</Link>
          </div>
          <div>
            <strong>Club</strong>
            <Link href="/about">About us</Link>
            <Link href="/sessions">Sessions</Link>
            <Link href="/research">Research</Link>
            <Link href="/radar">Radar</Link>
            <Link href="/league">Quant League</Link>
          </div>
          <div>
            <strong>Connect</strong>
            <Link href="/about#join">Get involved</Link>
            {Object.entries(social).map(([k, v]) =>
              v && k !== "join_url" ? (
                <a key={k} href={k === "email" ? "mailto:" + v : v}>
                  {
                    {
                      email: "Email",
                      instagram_url: "Instagram",
                      github_url: "GitHub",
                      linkedin_url: "LinkedIn",
                      whatsapp_url: "WhatsApp",
                      discord_url: "Discord",
                    }[k]
                  }{" "}
                  ↗
                </a>
              ) : null,
            )}
            <a href="https://www.daiict.ac.in/dean-students">
              DAU student life <ArrowUpRight size={15} />
            </a>
          </div>
        </div>
      </footer>
    </>
  );
}
