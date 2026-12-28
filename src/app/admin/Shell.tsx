"use client";
import { useState, type ReactNode } from "react";
import Link from "next/link";
import {
  Bell,
  BookOpen,
  Code2,
  CalendarDays,
  ExternalLink,
  FileText,
  Gauge,
  History,
  Images,
  KeyRound,
  Library,
  Link2,
  LogOut,
  Menu,
  Moon,
  Radar,
  Route,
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
import { areaName } from "./sections";

const icons: Record<string, LucideIcon> = {
  overview: Gauge,
  league: Trophy,
  coding: Code2,
  problems: Sigma,
  sessions: CalendarDays,
  photos: Images,
  research: FileText,
  radar: Radar,
  announcements: Bell,
  resources: Library,
  roadmaps: Route,
  readings: Link2,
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
  overview: "What needs attention, what is coming up and what visitors see.",
  league: "Write weekly rounds, run the final and review results.",
  coding: "Import Codeforces contests and publish their standings.",
  problems: "Practice questions with hints, solutions and answers.",
  sessions: "Workshops, talks and competitions. Times are in IST.",
  photos: "Galleries attached to a session.",
  research: "Articles, paper reviews and project write-ups.",
  radar: "Contests, internships and fellowships with deadlines.",
  announcements: "Notices shown above every public page.",
  resources: "Books, courses, papers and notes.",
  roadmaps: "Steps in each learning track.",
  readings: "Resources linked to each roadmap step.",
  team: "Members on the About page, in display order.",
  settings: "Homepage text, links and navigation.",
  activity: "Recent changes and deleted entries you can restore.",
  access: "Who can sign in and what they can do.",
};
export default function Shell({
  groups,
  current,
  role,
  email,
  children,
}: {
  groups: { label: string; keys: string[] }[];
  current: string;
  role: string;
  email: string;
  children: ReactNode;
}) {
  const [open, toggle] = useState(false);
  const site = pages[current] ?? "/" + current;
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
              {g.label !== "Today" && <small aria-hidden>{g.label}</small>}
              {g.keys.map((k) => {
                const Icon = icons[k] ?? BookOpen;
                return (
                  <Link
                    key={k}
                    href={k === "overview" ? "/admin" : "/admin/" + k}
                    aria-current={k === current ? "page" : undefined}
                    onClick={() => toggle(false)}
                  >
                    <Icon size={18} aria-hidden />
                    {areaName(k)}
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
            <h1>{areaName(current)}</h1>
            <p>{about[current]}</p>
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
        {children}
      </main>
    </div>
  );
}
