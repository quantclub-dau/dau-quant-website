import { readFileSync } from "node:fs";
const catalog = JSON.parse(
  readFileSync(new URL("../src/data/catalog.json", import.meta.url), "utf8"),
);
const sql = (v) =>
  typeof v === "string"
    ? "'" + v.replaceAll("'", "''") + "'"
    : Array.isArray(v)
      ? "ARRAY[" + v.map(sql).join(",") + "]::text[]"
      : String(v);
function insert(table, data) {
  return (
    "INSERT INTO " +
    table +
    " (" +
    Object.keys(data).join(", ") +
    ") VALUES (" +
    Object.values(data).map(sql).join(", ") +
    ") ON CONFLICT DO NOTHING;"
  );
}
console.log("BEGIN;");
for (const [key, value] of Object.entries(catalog.settings))
  console.log(
    insert("site_settings", { key, value_json: JSON.stringify(value) }),
  );
for (const table of [
  "resources",
  "problems",
  "blog_posts",
  "sessions",
  "session_photos",
  "team_members",
  "announcements",
  "radar_items",
])
  for (const row of catalog[table]) console.log(insert(table, row));
for (const { links, ...row } of catalog.roadmap_steps) {
  console.log(insert("roadmap_steps", row));
  for (const slug of links)
    console.log(
      "INSERT INTO roadmap_step_resources SELECT s.id, r.id FROM roadmap_steps s CROSS JOIN resources r WHERE s.track=" +
        sql(row.track) +
        " AND s.phase_number=" +
        row.phase_number +
        " AND s.step_order=" +
        row.step_order +
        " AND r.slug=" +
        sql(slug) +
        " ON CONFLICT DO NOTHING;",
    );
}
console.log("COMMIT;");
