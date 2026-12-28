import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const source = fileURLToPath(new URL("seed.mjs", import.meta.url));
const sql = execFileSync(process.execPath, [source]);
writeFileSync(new URL("../supabase/seed.sql", import.meta.url), sql);
