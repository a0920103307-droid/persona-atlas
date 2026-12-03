import test from "node:test";
import assert from "node:assert/strict";

import {
  ARCHETYPES,
  PAIR_PREFERENCES,
  RELATIONSHIP_TYPES,
} from "../src/data.js";
import {
  buildPersonaNarrative,
  buildRelationshipNarrative,
} from "../src/narrative.js";
import { getArchetypeForScores, scoreRelationship } from "../src/scoring.js";

const axisOrder = ["energy", "attention", "decision", "rhythm"];
const highNames = ["stage", "pattern", "logic", "improv"];
const lowNames = ["haven", "detail", "heart", "plan"];

function scoresForCombo(combo) {
  return Object.fromEntries(
    axisOrder.map((axis, index) => [
      axis,
      combo[index] === highNames[index] ? 90 : 10,
    ]),
  );
}

function preferences(value) {
  return Object.fromEntries(PAIR_PREFERENCES.map((question) => [question.id, value]));
}

test("all sixteen archetypes are reachable and have complete bilingual narrative", () => {
  for (const archetype of Object.values(ARCHETYPES)) {
    const matched = getArchetypeForScores(scoresForCombo(archetype.combo));
    assert.equal(matched.id, archetype.id);

    for (const locale of ["zh-Hant", "en"]) {
      const narrative = buildPersonaNarrative(archetype.id, locale);
      assert.ok(narrative.tagline.length > 8);
      assert.ok(narrative.summary.length > 20);
      assert.ok(narrative.gift.length > 10);
      assert.ok(narrative.watch.length > 10);
    }
  }
});

test("all archetype pairings produce bounded scores and bilingual narrative", () => {
  const archetypes = Object.values(ARCHETYPES);
  let pairCount = 0;

  for (const left of archetypes) {
    for (const right of archetypes) {
      for (const relationshipType of Object.keys(RELATIONSHIP_TYPES)) {
        const relationship = scoreRelationship({
          left: {
            scores: scoresForCombo(left.combo),
            preferences: preferences(3),
          },
          right: {
            scores: scoresForCombo(right.combo),
            preferences: preferences(3),
          },
          relationshipType,
        });

        for (const facet of Object.values(relationship.facets)) {
          assert.ok(Number.isFinite(facet.score));
          assert.ok(facet.score >= 0 && facet.score <= 100);
        }

        for (const locale of ["zh-Hant", "en"]) {
          const narrative = buildRelationshipNarrative({
            relationship,
            leftArchetypeId: left.id,
            rightArchetypeId: right.id,
            locale,
          });
          assert.ok(narrative.headline.length > 10);
          assert.ok(narrative.strongest.length > 10);
          assert.ok(narrative.lowest.length > 10);
          assert.ok(narrative.priority.length > 10);
          assert.ok(narrative.reminder.includes(locale === "en" ? "not" : "不是"));
        }
        pairCount += 1;
      }
    }
  }

  assert.equal(pairCount, 16 * 16 * 3);
});
