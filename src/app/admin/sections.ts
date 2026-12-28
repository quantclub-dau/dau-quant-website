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
// The order and grouping of the editor menu.
export const areas: Record<string, string[]> = {
  Today: ["overview"],
  Compete: ["league", "coding", "problems"],
  Publish: ["sessions", "photos", "research", "radar", "announcements"],
  Learn: ["resources", "roadmaps", "readings"],
  Club: ["team", "settings", "activity", "access"],
};
export const areaName = (key: string) =>
  key === "league"
    ? "Quant League"
    : key === "coding"
      ? "Coding board"
      : key.replace(/^./, (c) => c.toUpperCase());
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
