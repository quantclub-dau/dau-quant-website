// Loaded only in the isolated editor test process. No API traffic or real credentials.
/* eslint-disable @typescript-eslint/no-require-imports -- preloading the test double before Next initializes */
const https = require("node:https");
const { Readable } = require("node:stream");
const { EventEmitter } = require("node:events");
const get = https.get;
const calls = new Map();
https.get = function (url, opts, cb) {
  if (!String(url).startsWith("https://codeforces.com/api/contest.standings?"))
    return get.call(this, url, opts, cb);
  const query = new URL(url).searchParams;
  const id = Number(query.get("contestId"));
  if (!query.get("apiSig") || query.get("apiKey") !== "fixture")
    throw Error("Expected fixture signature");
  const second = id === 123457;
  calls.set(id, (calls.get(id) ?? 0) + 1);
  const handles = ["TestAlpha", "TestBeta", "TestGamma", "TestDelta", "Other"];
  if (second && calls.get(id) > 2) handles.push("NewArrival");
  const data = {
    status: "OK",
    result: {
      contest: {
        id,
        name: second ? "Expected waiting time" : "A random walk",
        phase: "FINISHED",
        type: "ICPC",
        frozen: false,
        startTimeSeconds:
          Date.parse(second ? "2025-01-12T10:00:00Z" : "2025-01-05T10:00:00Z") /
          1000,
        durationSeconds: 7200,
      },
      problems: [{ index: "A" }],
      rows: handles.map((handle, i) => ({
        party: { members: [{ handle }], participantType: "CONTESTANT" },
        problemResults: [
          {
            points: i >= 3 ? 0 : 1,
            type: "FINAL",
            bestSubmissionTimeSeconds:
              i >= 3 ? undefined : (second ? 4 - i : i + 1) * 120,
          },
        ],
      })),
    },
  };
  const response = Readable.from([Buffer.from(JSON.stringify(data))]);
  response.statusCode = 200;
  process.nextTick(() => cb(response));
  return new EventEmitter();
};
require("node:module").syncBuiltinESMExports();
