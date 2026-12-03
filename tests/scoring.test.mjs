import test from "node:test";
import assert from "node:assert/strict";

import {
  ARCHETYPES,
  AXIS_IDS,
  PAIR_PREFERENCES,
  QUESTIONS,
} from "../src/data.js";
import {
  scoreAssessment,
  scoreRelationship,
  validateAnswers,
} from "../src/scoring.js";

function answerAll(value) {
  return Object.fromEntries(QUESTIONS.map((question) => [question.id, value]));
}

function answerDirection(direction) {
  return Object.fromEntries(
    QUESTIONS.map((question) => [
      question.id,
      question.direction === direction ? 5 : 1,
    ]),
  );
}

function preferences(value) {
  return Object.fromEntries(PAIR_PREFERENCES.map((question) => [question.id, value]));
}

test("question bank contains 48 unique bilingual items balanced by axis", () => {
  assert.equal(QUESTIONS.length, 48);
  assert.equal(new Set(QUESTIONS.map((question) => question.id)).size, 48);

  for (const axis of AXIS_IDS) {
    const axisQuestions = QUESTIONS.filter((question) => question.axis === axis);
    assert.equal(axisQuestions.length, 12);
    assert.equal(axisQuestions.filter((question) => question.direction === 1).length, 6);
    assert.equal(axisQuestions.filter((question) => question.direction === -1).length, 6);
  }

  for (const question of QUESTIONS) {
    assert.ok(question.zh.length > 0);
    assert.ok(question.en.length > 0);
  }
});

test("neutral answers produce a balanced result", () => {
  const result = scoreAssessment(answerAll(3));

  assert.deepEqual(result.scores, {
    energy: 50,
    attention: 50,
    decision: 50,
    rhythm: 50,
  });
  assert.equal(result.archetypeId, "spark_broker");
  assert.equal(result.confidence, "low");
  assert.ok(result.alternateArchetypeId);
  assert.notEqual(result.alternateArchetypeId, result.archetypeId);
});

test("consistent high-axis answers produce the spark broker pattern", () => {
  const result = scoreAssessment(answerDirection(1));

  assert.deepEqual(result.scores, {
    energy: 100,
    attention: 100,
    decision: 100,
    rhythm: 100,
  });
  assert.equal(result.archetypeId, "spark_broker");
  assert.equal(result.confidence, "high");
  assert.equal(result.alternateArchetypeId, null);
});

test("consistent low-axis answers produce the nest keeper pattern", () => {
  const result = scoreAssessment(answerDirection(-1));

  assert.deepEqual(result.scores, {
    energy: 0,
    attention: 0,
    decision: 0,
    rhythm: 0,
  });
  assert.equal(result.archetypeId, "nest_keeper");
  assert.equal(result.confidence, "high");
});

test("archetype map covers all sixteen combinations", () => {
  const combos = new Set(Object.values(ARCHETYPES).map((item) => item.combo.join("|")));
  assert.equal(combos.size, 16);
});

test("missing answers are rejected", () => {
  const answers = answerAll(3);
  delete answers[QUESTIONS[0].id];
  assert.throws(() => validateAnswers(answers), /Missing or invalid answer/);
});

test("relationship scores stay bounded and identify concrete facets", () => {
  const left = {
    scores: { energy: 80, attention: 70, decision: 60, rhythm: 40 },
    preferences: preferences(4),
  };
  const right = {
    scores: { energy: 30, attention: 45, decision: 65, rhythm: 85 },
    preferences: preferences(2),
  };

  const result = scoreRelationship({ left, right, relationshipType: "friend" });
  assert.equal(Object.keys(result.facets).length, 5);
  for (const facet of Object.values(result.facets)) {
    assert.ok(facet.score >= 0 && facet.score <= 100);
    assert.ok(["clear", "workable", "attention"].includes(facet.band));
  }
  assert.ok(result.coordinationEase >= 0 && result.coordinationEase <= 100);
  assert.ok(result.facets[result.strongest]);
  assert.ok(result.facets[result.lowest]);
  assert.ok(result.facets[result.priority]);
});

test("all three relationship contexts produce valid scores", () => {
  const left = {
    scores: { energy: 65, attention: 55, decision: 40, rhythm: 35 },
    preferences: preferences(3),
  };
  const right = {
    scores: { energy: 45, attention: 60, decision: 70, rhythm: 55 },
    preferences: preferences(5),
  };

  for (const type of ["friend", "love", "work"]) {
    const result = scoreRelationship({ left, right, relationshipType: type });
    assert.equal(result.relationshipType, type);
    assert.equal(Object.keys(result.facets).length, 5);
  }
});
