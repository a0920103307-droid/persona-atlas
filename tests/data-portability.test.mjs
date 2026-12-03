import test from "node:test";
import assert from "node:assert/strict";

import { QUESTIONS, PAIR_PREFERENCES } from "../src/data.js";
import {
  EXPORT_SCHEMA,
  createExportPayload,
  parseExportText,
  validateExportPayload,
} from "../src/data-portability.js";
import { scoreAssessment } from "../src/scoring.js";

function answers() {
  return Object.fromEntries(QUESTIONS.map((question) => [question.id, 4]));
}

function preferences() {
  return Object.fromEntries(PAIR_PREFERENCES.map((question) => [question.id, 3]));
}

function sample() {
  const prefs = preferences();
  const scores = scoreAssessment(answers());
  const profile = { ...scores, preferences: prefs };
  return {
    locale: "zh-Hant",
    answers: answers(),
    preferences: prefs,
    profile,
    relationships: [
      {
        id: "relationship-one",
        createdAt: "2026-12-03T00:00:00.000Z",
        completedAt: "2026-12-03T00:01:00.000Z",
        relationshipType: "friend",
        selfProfile: profile,
        partner: {
          version: 2,
          createdAt: Date.now(),
          consentVersion: 1,
          nickname: "Moon",
          archetypeId: "moonkeeper",
          scores: { energy: 30, attention: 70, decision: 40, rhythm: 60 },
          preferences: prefs,
        },
      },
    ],
  };
}

test("export payload round-trips through JSON parsing", () => {
  const payload = createExportPayload(sample());
  assert.equal(payload.schema, EXPORT_SCHEMA);
  assert.equal(payload.relationships.length, 1);
  const parsed = parseExportText(JSON.stringify(payload));
  assert.deepEqual(parsed.answers, payload.answers);
  assert.deepEqual(parsed.profile, payload.profile);
});

test("unsupported or malformed schemas are rejected", () => {
  const payload = createExportPayload(sample());
  assert.throws(
    () => validateExportPayload({ ...payload, schema: "unknown" }),
    /Unsupported import schema/,
  );
  assert.throws(
    () => validateExportPayload({ ...payload, answers: {} }),
    /Missing or invalid answer/,
  );
});

test("oversized import is rejected before parsing", () => {
  assert.throws(
    () => parseExportText("x".repeat(1024 * 1024 + 1)),
    /too large/,
  );
});

test("relationship import enforces bounded and sanitized display names", () => {
  const payload = createExportPayload(sample());
  payload.relationships[0].partner.nickname = `  ${"🌙".repeat(40)}  `;
  const validated = validateExportPayload(payload);
  assert.equal(Array.from(validated.relationships[0].partner.nickname).length, 28);
});
