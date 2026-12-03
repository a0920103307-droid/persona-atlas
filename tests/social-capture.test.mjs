import test from "node:test";
import assert from "node:assert/strict";

import {
  parseSocialAi,
  socialSignals,
  validateSocialCapture,
} from "../cloudflare/worker.js";

test("social capture requires explicit consent and a matching platform URL", () => {
  assert.throws(
    () =>
      validateSocialCapture({
        platform: "x",
        profileUrl: "https://x.com/example",
        consent: false,
        posts: ["A sufficiently long visible post."],
      }),
    /consent_required/,
  );

  assert.throws(
    () =>
      validateSocialCapture({
        platform: "threads",
        profileUrl: "https://instagram.com/example",
        consent: true,
        posts: ["A sufficiently long visible post."],
      }),
    /platform_url_mismatch/,
  );
});

test("social capture strips URLs and email-like strings", () => {
  const capture = validateSocialCapture({
    platform: "x",
    profileUrl: "https://x.com/example",
    consent: true,
    locale: "en",
    posts: [
      "This post contains example@example.com and https://secret.example/path but enough remaining words.",
    ],
  });

  assert.equal(capture.posts.length, 1);
  assert.doesNotMatch(capture.posts[0], /example@example\.com|https?:\/\//);
});

test("social signals remain bounded and produce a stable archetype input", () => {
  const signals = socialSignals([
    "We shared new ideas with friends and imagined what the community could become.",
    "The data gave a clear reason and a fair tradeoff.",
    "A spontaneous detour and a surprise conversation made the day.",
  ]);

  for (const score of Object.values(signals.scores)) {
    assert.ok(score >= 0 && score <= 100);
  }
  assert.equal(signals.confidence, "low");
});

test("social AI parser accepts only the required string fields", () => {
  const parsed = parseSocialAi(
    JSON.stringify({
      summary: "A sufficiently detailed social read appears here.",
      strength: "A sufficiently detailed strength appears here.",
      watch: "A sufficiently detailed blind spot appears here.",
      love: "A sufficiently detailed relationship note appears here.",
      work: "A sufficiently detailed work note appears here.",
      shareLine: "A short shareable line.",
    }),
  );
  assert.equal(Object.keys(parsed).length, 6);
  assert.throws(() => parseSocialAi("{}"), /invalid_social_ai_summary/);
});
