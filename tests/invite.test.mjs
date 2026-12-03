import test from "node:test";
import assert from "node:assert/strict";

import { PAIR_PREFERENCES } from "../src/data.js";
import {
  createInviteUrl,
  decodeInvite,
  encodeInvite,
  sanitizeNickname,
  validateDecodedInvite,
} from "../src/invite.js";

function sampleInvite() {
  return {
    createdAt: Date.now(),
    nickname: "月光測試員",
    relationshipType: "love",
    archetypeId: "moonkeeper",
    scores: {
      energy: 28,
      attention: 74,
      decision: 33,
      rhythm: 61,
    },
    preferences: Object.fromEntries(
      PAIR_PREFERENCES.map((question, index) => [
        question.id,
        [1, 2, 3, 4, 5][index],
      ]),
    ),
  };
}

test("invite payload round-trips Unicode names and scores", () => {
  const decoded = decodeInvite(encodeInvite(sampleInvite()));

  assert.equal(decoded.nickname, "月光測試員");
  assert.ok(decoded.createdAt > 0);
  assert.equal(decoded.consentVersion, 1);
  assert.equal(decoded.relationshipType, "love");
  assert.equal(decoded.archetypeId, "moonkeeper");
  assert.deepEqual(decoded.scores, sampleInvite().scores);
  assert.deepEqual(decoded.preferences, sampleInvite().preferences);
});

test("invite URL resets unrelated query and hash values", () => {
  const url = createInviteUrl(
    "https://example.test/app?debug=1#old",
    sampleInvite(),
  );
  const parsed = new URL(url);

  assert.equal(parsed.searchParams.has("debug"), false);
  assert.equal(parsed.hash, "");
  assert.ok(parsed.searchParams.get("invite"));
});

test("sanitizeNickname trims, normalizes whitespace, and limits code points", () => {
  assert.equal(sanitizeNickname("  A   B  "), "A B");
  assert.equal(Array.from(sanitizeNickname("🌙".repeat(40))).length, 28);
});

test("invalid invite shapes are rejected", () => {
  const invite = sampleInvite();
  assert.throws(
    () => validateDecodedInvite({
      v: 2,
      ts: Date.now(),
      cv: 1,
      n: "x",
      t: invite.relationshipType,
      a: invite.archetypeId,
      s: { energy: 101, attention: 50, decision: 50, rhythm: 50 },
      p: invite.preferences,
    }),
    /invalid energy score/,
  );
});

test("corrupt invite data is rejected", () => {
  assert.throws(() => decodeInvite("not-valid-base64"), /could not be read/);
});

test("old or unknown consent versions are rejected", () => {
  const invite = sampleInvite();
  assert.throws(
    () => validateDecodedInvite({
      v: 2,
      ts: Date.now(),
      cv: 99,
      n: invite.nickname,
      t: invite.relationshipType,
      a: invite.archetypeId,
      s: invite.scores,
      p: invite.preferences,
    }),
    /consent version/,
  );
});

test("expired invites are rejected", () => {
  const createdAt = Date.now();
  const encoded = encodeInvite({ ...sampleInvite(), createdAt });

  assert.throws(
    () => decodeInvite(encoded, {
      now: createdAt + 8 * 24 * 60 * 60 * 1000,
    }),
    /expired/,
  );
});
