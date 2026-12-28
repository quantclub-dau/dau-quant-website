"use client";
import { useState, type ReactNode } from "react";
import Link from "next/link";
import {
  Bell,
  CalendarDays,
  ExternalLink,
  FileText,
  History,
  House,
  KeyRound,
  Library,
  LogOut,
  Menu,
  Moon,
  Radar,
  Settings2,
  Sigma,
  Sun,
  Trophy,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import Brand from "@/components/Brand";
import { flipTheme } from "@/components/theme";
import { signOut } from "./actions";
import { adminPath, areaName, type MenuGroup } from "./sections";

const icons: Record<string, LucideIcon> = {
  overview: House,
  league: Trophy,
  problems: Sigma,
  sessions: CalendarDays,
  research: FileText,
  radar: Radar,
  announcements: Bell,
  resources: Library,
  team: Users,
  settings: Settings2,
  activity: History,
  access: KeyRound,
};
const pages: Record<string, string> = {
  overview: "/",
  coding: "/league/coding",
  photos: "/sessions",
  readings: "/roadmaps",
  announcements: "/",
  settings: "/",
  team: "/about",
  activity: "/",
  access: "/",
};
const about: Record<string, string> = {
  overview: "Drafts stay private until you press Publish.",
  league: "Weekly question rounds, their results and the players.",
  coding: "Codeforces contests and their standings.",
  problems: "The practice questions on the Problems page.",
  sessions: "Workshops, talks and competitions. All times are in IST.",
  photos: "Pictures shown on a session’s page.",
  research: "Articles, paper reviews and project write-ups.",
  radar: "Contests, internships and fellowships with deadlines.",
  announcements: "A short notice above every page of the site.",
  resources: "Books, courses, papers and notes.",
  roadmaps: "The steps in each learning track.",
  readings: "Which resource goes with which roadmap step.",
  team: "The people on the About page.",
  settings: "Homepage text, contact links and switches.",
  activity: "Who changed what. Deleted entries can be restored here.",
  access: "Who can open this admin area and what they can do.",
};
export default function Shell({
  groups,
  current,
  role,
  email,
  children,
}: {
  groups: MenuGroup[];
  current: string;
  role: string;
  email: string;
  children: ReactNode;
}) {
  const [open, toggle] = useState(false);
  const site = pages[current] ?? "/" + current;
  // Only people who publish can open the history.
  const publisher = groups.some((g) =>
    g.links.some((l) => l.tabs.includes("activity")),
  );
  const tabs =
    groups.flatMap((g) => g.links).find((l) => l.tabs.includes(current))
      ?.tabs ?? [];
  return (
    <div className="shell" data-open={open || undefined}>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <div className="shell-side" role="banner">
        <div className="shell-brand">
          <Brand />
          <button
            className="icon shell-toggle"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="sections"
            onClick={() => toggle(!open)}
          >
            {open ? <X /> : <Menu />}
          </button>
        </div>
        <nav id="sections" aria-label="Coordinator sections">
          {groups.map((g) => (
            <div key={g.label} role="group" aria-label={g.label}>
              {g.label !== "Home" && <small aria-hidden>{g.label}</small>}
              {g.links.map((l) => {
                const Icon = icons[l.tabs[0]] ?? FileText;
                return (
                  <Link
                    key={l.href}
                    href={l.href}
                    aria-current={l.tabs.includes(current) ? "page" : undefined}
                    onClick={() => toggle(false)}
                  >
                    <Icon size={18} aria-hidden />
                    {l.name}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>
        <div className="shell-account">
          <div>
            <strong>{role}</strong>
            <small title={email}>{email}</small>
          </div>
          <form action={signOut}>
            <button className="icon" aria-label="Sign out" title="Sign out">
              <LogOut />
            </button>
          </form>
        </div>
      </div>
      <main id="main">
        <div className="shell-head">
          <div>
            <h1>
              {current === "overview"
                ? "What do you want to do?"
                : areaName(current)}
            </h1>
            <p>
              {current === "overview" && !publisher
                ? "Save drafts as you work. An editor publishes them."
                : about[current]}
            </p>
          </div>
          <div className="actions">
            <button
              className="icon"
              aria-label="Switch color theme"
              onClick={flipTheme}
            >
              <Sun className="sun" />
              <Moon className="moon" />
            </button>
            <Link className="btn small" href={site}>
              <span>View on site</span> <ExternalLink aria-hidden />
            </Link>
          </div>
        </div>
        {tabs.length > 1 && (
          <nav className="shell-tabs" aria-label="Related pages">
            {tabs.map((k) => (
              <Link
                key={k}
                href={adminPath(k)}
                aria-current={k === current ? "page" : undefined}
              >
                {areaName(k)}
              </Link>
            ))}
          </nav>
        )}
        {children}
      </main>
    </div>
  );
}
