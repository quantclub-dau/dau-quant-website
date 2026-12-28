export const sections = {
  radar: "radar_items",
  sessions: "sessions",
  photos: "session_photos",
  problems: "problems",
  resources: "resources",
  roadmaps: "roadmap_steps",
  readings: "roadmap_step_resources",
  research: "blog_posts",
  team: "team_members",
  announcements: "announcements",
  settings: "site_settings",
} as const;
export type Section = keyof typeof sections;
// The coordinator menu. An entry with several pages opens the first one and shows the rest as tabs.
export const areas: { label: string; entries: [string, ...string[]][] }[] = [
  { label: "Home", entries: [["overview"]] },
  {
    label: "Content",
    entries: [
      ["league", "coding"],
      ["problems"],
      ["sessions", "photos"],
      ["research"],
      ["radar"],
      ["resources", "roadmaps", "readings"],
    ],
  },
  {
    label: "Club",
    entries: [
      ["announcements"],
      ["team"],
      ["settings"],
      ["activity"],
      ["access"],
    ],
  },
];
const areaNames: Record<string, string> = {
  overview: "Admin home",
  league: "Quant League",
  coding: "Coding board",
  readings: "Step readings",
  activity: "History",
};
export const areaName = (key: string) =>
  areaNames[key] ?? key.replace(/^./, (c) => c.toUpperCase());
export type MenuGroup = {
  label: string;
  links: { name: string; href: string; tabs: string[] }[];
};
export const adminPath = (key: string) =>
  key === "overview" ? "/admin" : "/admin/" + key;
export function isSection(k: string): k is Section {
  return Object.hasOwn(sections, k);
}
export const roles = [
  "super_admin",
  "convener",
  "editor",
  "core_member",
  "contributor",
] as const;
export type Role = (typeof roles)[number];
export const canPublish = (role: Role) =>
  role === "super_admin" || role === "editor" || role === "convener";
export const writerSections = [
  "problems",
  "resources",
  "sessions",
  "research",
] as const;
export function canOpen(role: Role, key: string) {
  if (key === "access") return role === "super_admin";
  if (key === "overview") return true;
  if (canPublish(role))
    return isSection(key) || ["activity", "league", "coding"].includes(key);
  return (
    key === "research" ||
    (role === "core_member" && writerSections.some((k) => k === key))
  );
}
