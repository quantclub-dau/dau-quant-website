// Starts the built site against local fixtures. Every server binds to a loopback port only.
import { createServer } from "node:http";
import { once } from "node:events";
import { spawn } from "node:child_process";
import { cpSync, mkdtempSync, realpathSync, rmSync } from "node:fs";
import { join, basename, dirname } from "node:path";
import assert from "node:assert/strict";
import { clubDatabase } from "./club-db.mjs";

export async function listen(server) {
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  return "http://127.0.0.1:" + server.address().port;
}
// `after` registers cleanup, such as t.after from node:test.
export async function startSite(after, endpoint, env = {}) {
  const probe = createServer();
  const base = await listen(probe);
  await new Promise((resolve) => probe.close(resolve));
  // Next can regenerate a prefetched public page after an editor save.
  // Give that process its own ISR files so fixtures never reach the real build.
  const root = realpathSync(process.cwd());
  const stage = mkdtempSync(join(root, ".next-editor-"));
  let server;
  after(async () => {
    if (server?.exitCode === null && !server.signalCode) {
      const exited = once(server, "exit");
      server.kill();
      await exited;
    }
    const target = realpathSync(stage);
    assert.equal(dirname(target), root);
    assert.match(basename(target), /^\.next-editor-[a-zA-Z0-9]+$/);
    rmSync(target, { recursive: true, maxRetries: 4, retryDelay: 250 });
  });
  cpSync(".next", join(stage, ".next"), {
    recursive: true,
    filter: (src) =>
      !["cache", "diagnostics", "types", "trace"].includes(basename(src)),
  });
  cpSync("public", join(stage, "public"), { recursive: true });
  server = spawn(
    process.execPath,
    [
      "--require",
      "./tests/league-fixture.cjs",
      "node_modules/next/dist/bin/next",
      "start",
      stage,
      "--hostname",
      "127.0.0.1",
      "--port",
      new URL(base).port,
    ],
    {
      stdio: "inherit",
      env: {
        ...process.env,
        NEXT_PUBLIC_SUPABASE_URL: endpoint,
        NEXT_PUBLIC_SUPABASE_ANON_KEY: "fixture",
        SUPABASE_SERVICE_ROLE_KEY: "fixture",
        CLOUDINARY_API_SECRET: "",
        MARKET_QUOTES_URL: "",
        ...env,
      },
    },
  );
  for (let i = 0; i < 360; i++) {
    await new Promise((r) => setTimeout(r, 250));
    try {
      if ((await fetch(base + "/api/health")).ok) return base;
    } catch {}
  }
  assert.fail("Fixture server failed to start");
}
const session = (user, token) => ({
  access_token: token,
  refresh_token: "fixture",
  expires_in: 3600,
  expires_at: Math.floor(Date.now() / 1000) + 3600,
  token_type: "bearer",
  user,
});
export function sessionCookie(base, user, token = "fixture") {
  return {
    name: "sb-127-auth-token",
    value:
      "base64-" +
      Buffer.from(JSON.stringify(session(user, token))).toString("base64url"),
    url: base,
  };
}
// The League as deployed: the site's calls run the real SQL in a disposable database.
export async function leagueSite(after, start = startSite) {
  const club = await clubDatabase();
  after(() => club.db.close());
  const people = new Map();
  const upstream = createServer(async (req, res) => {
    const { pathname } = new URL(req.url, "http://localhost");
    const user = people.get(req.headers.authorization?.slice(7));
    const send = (body, status = 200) => {
      res.writeHead(status, {
        "Content-Type": "application/json",
        "Content-Range": "*/0",
      });
      res.end(req.method === "HEAD" ? undefined : JSON.stringify(body));
    };
    if (pathname === "/auth/v1/user")
      return user ? send(user) : send({ message: "No session" }, 401);
    if (pathname === "/auth/v1/logout") return send({});
    if (pathname === "/auth/v1/token") {
      let raw = "";
      for await (const chunk of req) raw += chunk;
      const found = people.get(JSON.parse(raw).auth_code);
      return found
        ? send(session(found, found.id))
        : send({ error_code: "bad_code", msg: "Unknown code" }, 400);
    }
    const name = pathname.match(/^\/rest\/v1\/rpc\/(\w+)$/)?.[1];
    if (!name || !/^(quant_|club_role$|is_club_admin$)/.test(name))
      return send([]);
    let raw = "";
    for await (const chunk of req) raw += chunk;
    try {
      send(await club.call(user, name, JSON.parse(raw || "{}")));
    } catch (e) {
      send({ code: e.code, message: e.message }, 400);
    }
  });
  const endpoint = await listen(upstream);
  after(() => upstream.close());
  const base = await start(after, endpoint);
  return {
    ...club,
    base,
    async person(email, role, full_name) {
      const user = await club.person(email, role);
      Object.assign(user, {
        email_confirmed_at: new Date().toISOString(),
        user_metadata: { full_name },
      });
      people.set(user.id, user);
      return { ...user, cookie: sessionCookie(base, user, user.id) };
    },
  };
}
