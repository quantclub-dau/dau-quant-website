import { z } from "zod";

export const cfHandle = z
  .string()
  .trim()
  .regex(/^[A-Za-z0-9_.-]{1,24}$/);
export const contestUrl = z
  .string()
  .trim()
  .regex(
    /^https:\/\/codeforces\.com\/(?:contest|gym|group\/[a-zA-Z0-9_-]+\/contest)\/[1-9]\d{5,8}$/,
  );
const time = z.iso.datetime({ offset: true });
const seconds = z.int().min(-1).nullable();
export const player = z.object({
  id: z.uuid(),
  handle: cfHandle,
  name: z.string().nullable(),
  active: z.boolean(),
});
const base = z.object({
  cf_id: z.int(),
  title: z.string(),
  season: z.string(),
  url: contestUrl,
  starts_at: time,
  ends_at: time,
  synced_at: time.nullable(),
  finished: z.boolean(),
});
const entry = player.pick({ handle: true, name: true }).extend({ seconds });
export const publishedRound = base.extend({
  entries: entry.array(),
  editorial: z.string().nullable(),
  delayed: z.boolean(),
});
export const storedRound = base.extend({
  id: z.uuid(),
  published: z.boolean(),
  auto_sync: z.boolean(),
  editorial: z.string(),
  release_editorial: z.boolean(),
  results: z.record(z.uuid(), seconds),
  attempted_at: time.nullable(),
  last_error: z.string().nullable(),
});
export type Player = z.infer<typeof player>;
export type Round = z.infer<typeof publishedRound>;
export type StoredRound = z.infer<typeof storedRound>;
