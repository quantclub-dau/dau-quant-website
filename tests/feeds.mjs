import { listings } from "../scripts/sync-radar.mjs";
import assert from "node:assert/strict";
import test from "node:test";
test("Only relevant HTTPS listings from configured feeds", () => {
  const title = "Quantitative Research Intern",
    link = "https://example.test/job";
  for (const [provider, body] of Object.entries({
    greenhouse: JSON.stringify({
      jobs: [
        { title, absolute_url: link },
        { title: "Manager", absolute_url: link },
      ],
    }),
    lever: JSON.stringify([
      { text: title, hostedUrl: link },
      { text: title, hostedUrl: "javascript:alert()" },
    ]),
    ashby: JSON.stringify({
      jobs: [
        { title, jobUrl: link },
        { title, jobUrl: link, isListed: false },
      ],
    }),
    rss:
      "<rss><channel><item><title>" +
      title +
      "</title><link>" +
      link +
      "</link></item></channel></rss>",
  })) {
    const rows = listings(
      { provider, organizer: "Test", category: "internship" },
      body,
    );
    assert.equal(rows.length, 1);
    assert.equal(rows[0].official_url, link);
    assert.equal(rows[0].status, undefined);
  }
});
