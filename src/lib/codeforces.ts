import { createHash, randomBytes } from "node:crypto";
import { get } from "node:https";
import { z } from "zod";

export class LeagueError extends Error {}
export function signedRequest(
  contestId: number,
  key: string,
  secret: string,
  time: number,
  nonce: string,
) {
  const params = new URLSearchParams({
    apiKey: key,
    contestId: String(contestId),
    time: String(time),
  });
  const signature = createHash("sha512")
    .update(nonce + "/contest.standings?" + params.toString() + "#" + secret)
    .digest("hex");
  params.set("apiSig", nonce + signature);
  return "https://codeforces.com/api/contest.standings?" + params.toString();
}
export function hasKeys() {
  return Boolean(process.env.CF_API_KEY && process.env.CF_API_SECRET);
}
// Keep signed URLs out of framework fetch logs, redirects and error responses.
export async function requestStandings(id: number): Promise<unknown> {
  const { CF_API_KEY: key, CF_API_SECRET: secret } = process.env;
  if (!key || !secret)
    throw new LeagueError(
      "Configure the club Codeforces key and secret first.",
    );
  const url = signedRequest(
    id,
    key,
    secret,
    Math.floor(Date.now() / 1000),
    randomBytes(3).toString("hex"),
  );
  try {
    return await new Promise((resolve, reject) => {
      const req = get(
        url,
        {
          signal: AbortSignal.timeout(12000),
          headers: {
            Accept: "application/json",
            "User-Agent": "Quant Club DAU league",
          },
        },
        (res) => {
          if (res.statusCode !== 200) {
            res.resume();
            reject();
            return;
          }
          const data: Buffer[] = [];
          let size = 0;
          res.on("data", (chunk: Buffer) => {
            size += chunk.length;
            if (size > 8000000) {
              res.destroy();
              reject();
            } else data.push(chunk);
          });
          res.on("error", () => reject());
          res.on("end", () => {
            try {
              resolve(JSON.parse(Buffer.concat(data).toString("utf8")));
            } catch {
              reject();
            }
          });
        },
      );
      req.on("error", () => reject());
    });
  } catch {
    throw new LeagueError(
      "Codeforces unavailable. Check contest access, API credentials and rate limits.",
    );
  }
}
const response = z.object({
  status: z.literal("OK"),
  result: z.object({
    contest: z.object({
      id: z.int(),
      name: z.string().trim().min(1),
      type: z.string(),
      phase: z.string(),
      frozen: z.boolean(),
      startTimeSeconds: z.int().positive().max(4102444800),
      durationSeconds: z.int().positive().max(604800),
    }),
    problems: z.array(z.object({ index: z.string() })),
    rows: z.array(
      z.object({
        party: z.object({
          members: z.array(z.object({ handle: z.string() })),
          participantType: z.string(),
          teamId: z.int().optional(),
          ghost: z.boolean().optional(),
        }),
        problemResults: z.array(
          z.object({
            points: z.number(),
            type: z.enum(["FINAL", "PRELIMINARY"]),
            bestSubmissionTimeSeconds: z.int().nonnegative().optional(),
          }),
        ),
      }),
    ),
  }),
});
export function snapshot(id: number, raw: unknown) {
  const parsed = response.safeParse(raw);
  if (!parsed.success)
    throw new LeagueError(
      "Could not read the standings. Check the link and the club account’s access.",
    );
  const { contest: c, rows, problems } = parsed.data.result;
  if (
    c.id !== id ||
    c.type !== "ICPC" ||
    (problems.length !== 1 &&
      !(c.phase === "BEFORE" && !problems.length && !rows.length))
  )
    throw new LeagueError(
      "Choose an ICPC-style contest with exactly one problem.",
    );
  if (c.frozen)
    throw new LeagueError("Standings are frozen. Sync again after the freeze.");
  if (
    ![
      "BEFORE",
      "CODING",
      "PENDING_SYSTEM_TEST",
      "SYSTEM_TEST",
      "FINISHED",
    ].includes(c.phase)
  )
    throw new LeagueError("Unexpected contest phase.");
  const entries = new Map<string, { handle: string; seconds: number | null }>();
  for (const row of rows) {
    const { party, problemResults } = row;
    if (
      party.participantType !== "CONTESTANT" ||
      party.ghost ||
      party.teamId !== undefined ||
      party.members.length !== 1
    )
      continue;
    const handle = party.members[0].handle;
    if (!/^[a-zA-Z0-9_.-]{1,24}$/.test(handle))
      throw new LeagueError(
        "Unexpected Codeforces handle. Check the contest and retry.",
      );
    const key = handle.toLowerCase();
    const answer = problemResults[0];
    if (
      problemResults.length !== 1 ||
      ![0, 1].includes(answer.points) ||
      (answer.bestSubmissionTimeSeconds ?? 0) > c.durationSeconds ||
      (c.phase === "FINISHED" && answer.type !== "FINAL")
    )
      throw new LeagueError("Incomplete contest results. Retry after judging.");
    const seconds =
      answer.points === 1 ? (answer.bestSubmissionTimeSeconds ?? -1) : null;
    const previous = entries.get(key);
    const old = previous?.seconds;
    if (
      old == null ||
      (seconds !== null && seconds >= 0 && (old === -1 || seconds < old))
    )
      entries.set(key, { handle: previous?.handle ?? handle, seconds });
  }
  return {
    name: c.name.slice(0, 150),
    starts_at: new Date(c.startTimeSeconds * 1000).toISOString(),
    ends_at: new Date(
      (c.startTimeSeconds + c.durationSeconds) * 1000,
    ).toISOString(),
    finished: c.phase === "FINISHED",
    cf_entries: Array.from(entries.values()),
  };
}
