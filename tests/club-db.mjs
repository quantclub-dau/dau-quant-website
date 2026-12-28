// A disposable in-memory PostgreSQL with the same roles and identity helpers as Supabase.
import { PGlite } from "@electric-sql/pglite";
import { readFileSync, readdirSync } from "node:fs";
export async function clubDatabase() {
  const db = new PGlite();
  await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;create role quant_backup;
create schema auth;grant usage on schema auth to authenticated;
create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz);
create function auth.uid() returns uuid language sql as $$select nullif(current_setting('test.uid',true),'')::uuid$$;
create function auth.jwt() returns jsonb language sql as $$select jsonb_build_object('email',current_setting('test.email',true))$$;
-- Supabase opens new functions to its API roles. Reproduce that so a missing revoke is caught.
alter default privileges in schema public grant execute on functions to anon,authenticated,service_role;`);
  for (const file of readdirSync("supabase/migrations").sort())
    await db.exec(readFileSync("supabase/migrations/" + file, "utf8"));
  // Runs one call the way PostgREST would, as a given person or as a visitor.
  async function as(user, sql, params = []) {
    return db.transaction(async (tx) => {
      await tx.query(
        "select set_config('test.uid',$1,true),set_config('test.email',$2,true)",
        [user?.id ?? "", user?.email ?? ""],
      );
      await tx.exec("set local role " + (user ? "authenticated" : "anon"));
      return (await tx.query(sql, params)).rows;
    });
  }
  async function call(user, name, args = {}) {
    const keys = Object.keys(args);
    const list = keys.map((k, i) => `${k}=>$${i + 1}`).join(",");
    const values = keys.map((k) =>
      args[k] !== null && ["given", "doc"].includes(k)
        ? JSON.stringify(args[k])
        : args[k],
    );
    return (await as(user, `select public.${name}(${list}) as v`, values))[0].v;
  }
  async function person(email, role, confirmed = true) {
    const user = { id: crypto.randomUUID(), email };
    await db.query("insert into auth.users values($1,$2,$3)", [
      user.id,
      email,
      confirmed ? new Date() : null,
    ]);
    if (role)
      await db.query(
        "insert into admin_users(email,full_name,role) values($1,$2,$3)",
        [email, "Fixture " + role, role],
      );
    return user;
  }
  return { db, as, call, person };
}
export const hours = (n) => new Date(Date.now() + n * 3600000).toISOString();
export function weekly(extra = {}) {
  return {
    slug: "test-week-1",
    kind: "weekly",
    title: "Fixture round",
    season: "Fixture season",
    opens_at: hours(-1),
    closes_at: hours(1),
    published: true,
    code: null,
    questions: [
      {
        title: "Two dice",
        topic: "Probability",
        kind: "number",
        points: 20,
        statement_md: "What is $P(S=7)$?",
        options: [],
        answer: "1/6",
        tolerance: 0.001,
        variants: [],
        solution_md: "Six of 36 outcomes.",
      },
      {
        title: "Pick every one",
        topic: "Probability",
        kind: "multi",
        points: 30,
        statement_md: "Which are even?",
        options: ["1", "2", "4"],
        answer: [1, 2],
        variants: [],
        solution_md: "2 and 4.",
      },
      {
        title: "One choice",
        topic: "Game theory",
        kind: "single",
        points: 50,
        statement_md: "Choose the larger.",
        options: ["3", "5"],
        answer: [1],
        variants: [],
        solution_md: "5 is larger.",
      },
    ],
    ...extra,
  };
}
