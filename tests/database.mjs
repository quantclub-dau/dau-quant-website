import { PGlite } from "@electric-sql/pglite";
import { readFileSync, readdirSync } from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
test("Migrations, repeatable seed and publication boundaries", async () => {
  const db = new PGlite();
  try {
    await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;
create schema auth;grant usage on schema auth to authenticated;create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz);
create function auth.uid() returns uuid language sql as $$select current_setting('test.uid',true)::uuid$$;
create function auth.jwt() returns jsonb language sql as $$select jsonb_build_object('email',current_setting('test.email',true))$$;`);
    for (const migration of readdirSync("supabase/migrations").sort())
      await db.exec(readFileSync("supabase/migrations/" + migration, "utf8"));
    const seed = readFileSync("supabase/seed.sql", "utf8");
    assert.equal(
      seed.replaceAll("\r", ""),
      execFileSync(process.execPath, ["scripts/seed.mjs"], {
        encoding: "utf8",
      }).replaceAll("\r", ""),
    );
    await db.exec(seed);
    await db.exec(seed);
    const count = async (table) =>
      (await db.query("select count(*)::integer n from " + table)).rows[0].n;
    assert.equal(await count("team_members"), 7);
    assert.equal(await count("problems"), 30);
    assert.equal(await count("blog_posts"), 3);
    await db.exec(`insert into auth.users values('00000000-0000-4000-8000-000000000001','editor@example.test',now());
insert into admin_users(email,full_name) values('editor@example.test','Test editor');
update problems set published=false where slug='first-six';
insert into radar_items(slug,title,organizer,category,eligibility,official_url,source_hash)
values('test','Test','Test','internship','Students','https://example.test','abc');
set role anon;`);
    assert.equal(await count("problems"), 29);
    assert.equal(await count("radar_items"), 0);
    await assert.rejects(count("admin_users"));
    await assert.rejects(db.exec("delete from problems"));
    await db.exec(
      `reset role; set role authenticated;set test.uid='00000000-0000-4000-8000-000000000001'; set test.email='wrong@example.test';`,
    );
    assert.equal(await count("problems"), 29);
    await db.exec("set test.email='editor@example.test'");
    assert.equal(await count("problems"), 30);
    assert.equal(await count("radar_items"), 1);
    await db.exec(
      "update radar_items set status='active';reset role;set role anon",
    );
    assert.equal(await count("radar_items"), 1);
    await db.exec(`reset role;
      insert into auth.users values('00000000-0000-4000-8000-000000000002','writer@example.test',now());
      update admin_users set role='super_admin' where email='editor@example.test';
      set role authenticated;
      select set_club_access('writer@example.test','Writer','contributor');`);
    await assert.rejects(
      db.exec("select set_club_access('editor@example.test','','revoke')"),
    );
    await db.exec(
      `set test.uid='00000000-0000-4000-8000-000000000002';set test.email='writer@example.test';`,
    );
    assert.equal(
      (await db.query("select club_role() r")).rows[0].r,
      "contributor",
    );
    await assert.rejects(
      db.exec(
        "select set_club_access('writer@example.test','X','super_admin')",
      ),
    );
    await assert.rejects(
      db.exec("select set_club_access('editor@example.test','','revoke')"),
    );
    assert.equal(await count("list_club_access()"), 0);
    assert.equal(await count("club_activity()"), 0);
    const reading = `insert into resources(slug,title,resource_type,topic,difficulty,url,description,published,draft_owner)
      values ('private-reading','Reading','notes','Probability','beginner','https://example.test/notes','A draft',false,auth.uid())`;
    await assert.rejects(db.exec(reading));
    const article =
      "insert into blog_posts(slug,title,content_md,category,authors,excerpt,published,draft_owner) values('review','Test','Article','concept',array['Writer'],'Excerpt',false,auth.uid())";
    await assert.rejects(db.exec(article.replace("false", "true")));
    await db.exec(article);
    await assert.rejects(
      db.exec("update blog_posts set published=true where slug='review'"),
    );
    await db.exec("update blog_posts set submitted=true where slug='review'");
    assert.equal(
      (
        await db.query(
          "update blog_posts set title='changed' where slug='review' returning title",
        )
      ).rows.length,
      0,
    );
    await db.exec("reset role; set role anon");
    assert.equal(await count("blog_posts"), 3);
    await db.exec(`reset role;set role authenticated;set test.uid='00000000-0000-4000-8000-000000000001';set test.email='editor@example.test';
      update blog_posts set published=true,published_at=now()+interval '1 day' where slug='review';
      reset role;set role anon`);
    assert.equal(await count("blog_posts"), 3);
    await db.exec(`reset role;set role authenticated;
      update blog_posts set published_at=now()-interval '1 day' where slug='review';
      reset role;set role anon`);
    assert.equal(await count("blog_posts"), 4);
    assert.equal(
      (await db.query("select draft_owner from blog_posts where slug='review'"))
        .rows[0].draft_owner,
      null,
    );
    await db.exec(
      "reset role;set role authenticated; delete from blog_posts where slug='review'",
    );
    const removed = (
      await db.query(
        "select id from club_activity(true) where entity='blog_posts'",
      )
    ).rows[0].id;
    await db.query("select restore_club_entry($1)", [removed]);
    await assert.rejects(db.query("select restore_club_entry($1)", [removed]));
    assert.equal(await count("blog_posts"), 4);
    await db.exec(`select set_club_access('writer@example.test','Writer','core_member');
      set test.uid='00000000-0000-4000-8000-000000000002';set test.email='writer@example.test'`);
    const privateReading = "resources where slug='private-reading'";
    await db.exec(reading);
    assert.equal(await count(privateReading), 1);
    await assert.rejects(
      db.exec(
        "update resources set published=true where slug='private-reading'",
      ),
    );
    await db.exec(`update resources set submitted=true where slug='private-reading';
      reset role;set role anon`);
    assert.equal(await count(privateReading), 0);
    await db.exec(`reset role;set role authenticated;
      set test.uid='00000000-0000-4000-8000-000000000001';set test.email='editor@example.test';
      update resources set submitted=false where slug='private-reading';
      set test.uid='00000000-0000-4000-8000-000000000002';set test.email='writer@example.test'`);
    assert.equal(
      (
        await db.query(
          "update resources set title='Revised' where slug='private-reading' returning id",
        )
      ).rows.length,
      1,
    );
    await db.exec(`set test.uid='00000000-0000-4000-8000-000000000001';set test.email='editor@example.test';
      select set_club_access('writer@example.test','','revoke');
      set test.uid='00000000-0000-4000-8000-000000000002';set test.email='writer@example.test'`);
    assert.equal(await count(privateReading), 0);
    await db.exec("reset role;set role anon");
    assert.equal(await count("blog_posts"), 3);
    await assert.rejects(count("club_history"));
    await assert.rejects(count("league_players"));
    await assert.rejects(count("league_rounds"));
    await assert.rejects(db.exec("select reserve_league_call()"));
    const snapshot = async () =>
      (await db.query("select league_snapshot() as data")).rows[0].data;
    await db.exec("reset role; set role authenticated");
    await assert.rejects(
      db.exec("insert into league_players(handle) values('noaccess')"),
    );
    await db.exec(`reset role; set test.uid='00000000-0000-4000-8000-000000000001'; set test.email='editor@example.test';
      insert into league_players(id,handle,active) values
      ('00000000-0000-4000-8000-000000000003','Fixture',true),
      ('00000000-0000-4000-8000-000000000004','Private',false);
      set role authenticated;
      insert into league_rounds(cf_id,url,title,season,starts_at,ends_at,editorial,release_editorial,results,last_error)
      values(123456,'https://codeforces.com/gym/123456','Test','Spring',now()-interval '1 hour',now()+interval '1 hour','Hidden',true,
       '{"00000000-0000-4000-8000-000000000003":19,"00000000-0000-4000-8000-000000000004":1}','Private error');`);
    await assert.rejects(
      db.exec("insert into league_players(handle) values('fixture')"),
    );
    await assert.rejects(
      db.exec(
        `insert into league_rounds(cf_id,url,title,season,starts_at,ends_at) select 123457,'https://codeforces.com/gym/123457',title,season,starts_at,ends_at from league_rounds`,
      ),
    );
    assert.deepEqual(await snapshot(), []);
    await db.exec(
      "update league_rounds set published=true;reset role;set role anon",
    );
    const [round] = await snapshot();
    assert.equal(round.editorial, null);
    assert.deepEqual(round.entries, [
      { handle: "Fixture", name: null, seconds: 19 },
    ]);
    assert.ok(!JSON.stringify(round).includes("Private"));
    await db.exec(
      "reset role;set role authenticated;update league_rounds set ends_at=now()-interval '1 minute'",
    );
    assert.equal((await snapshot())[0].editorial, "Hidden");
    await db.exec("reset role;set role service_role");
    const reserve = async () =>
      (await db.query("select reserve_league_call() as ok")).rows[0].ok;
    assert.equal(await reserve(), true);
    assert.equal(await reserve(), false);
    assert.equal(await count("league_rounds"), 1);
    const sync = (data) =>
      db.query(
        "update league_rounds set cf_entries=$1 returning results,cf_entries",
        [JSON.stringify(data)],
      );
    const feed = [
      { handle: "fixture", seconds: 42 },
      { handle: "Private", seconds: 8 },
      { handle: "NewUser", seconds: null },
    ];
    const first = (await sync(feed)).rows[0];
    assert.equal(first.cf_entries, null);
    assert.equal(Object.keys(first.results).length, 3);
    assert.deepEqual((await sync(feed)).rows[0].results, first.results);
    await assert.rejects(sync([{ handle: "bad handle", seconds: 0 }]));
    await db.exec("reset role;set role anon");
    await assert.rejects(db.exec("select * from league_aliases"));
    await assert.rejects(
      db.exec("select merge_league_players(null,'Fixture')"),
    );
    assert.deepEqual(
      (await snapshot())[0].entries.map((e) => e.handle).sort(),
      ["Fixture", "NewUser"],
    );
    await db.exec("reset role;set role authenticated");
    assert.equal(await count("league_players"), 3);
    await db.exec(
      "update league_players set name='Test',active=false where handle='NewUser'",
    );
    await sync([...feed, { handle: "Other", seconds: 24 }]);
    assert.deepEqual(
      (await snapshot())[0].entries.map((e) => e.handle).sort(),
      ["Fixture", "Other"],
    );
    await db.exec(
      "update league_players set active=true where handle='NewUser'",
    );
    await db.exec(
      "select merge_league_players((select id from league_players where handle='NewUser'),'OTHER')",
    );
    assert.equal(await count("league_players"), 3);
    assert.deepEqual(
      (await snapshot())[0].entries.find((e) => e.handle === "Other"),
      { handle: "Other", name: "Test", seconds: 24 },
    );
    await sync([
      ...feed,
      { handle: "Other", seconds: 24 },
      { handle: "newuser", seconds: 11 },
    ]);
    assert.equal(await count("league_players"), 3);
    assert.equal(
      (await snapshot())[0].entries.find((e) => e.handle === "Other").seconds,
      11,
    );
    await assert.rejects(
      db.exec(
        `insert into league_rounds(cf_id,url,title,season,starts_at,ends_at,cf_entries) select 123457,'https://codeforces.com/gym/123457',title,season,starts_at,ends_at,'[{"handle":"Rollback","seconds":1}]' from league_rounds`,
      ),
    );
    assert.equal(await count("league_players"), 3);
  } finally {
    await db.close();
  }
});
