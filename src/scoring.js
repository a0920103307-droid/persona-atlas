import {
  ARCHETYPES,
  AXIS_IDS,
  PAIR_PREFERENCES,
  QUESTIONS,
  RELATIONSHIP_TYPES,
} from "./data.js";

const MAX_AXIS_SUM = QUESTIONS.filter((question) => question.axis === "energy").length * 2;

export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function round1(value) {
  return Math.round(value * 10) / 10;
}

export function validateAnswers(answers) {
  if (!answers || typeof answers !== "object" || Array.isArray(answers)) {
    throw new Error("Answers must be an object.");
  }

  for (const question of QUESTIONS) {
    const value = answers[question.id];
    if (!Number.isInteger(value) || value < 1 || value > 5) {
      throw new Error(`Missing or invalid answer for ${question.id}.`);
    }
  }

  return true;
}

export function validatePreferences(preferences) {
  if (!preferences || typeof preferences !== "object" || Array.isArray(preferences)) {
    throw new Error("Pair preferences must be an object.");
  }

  for (const question of PAIR_PREFERENCES) {
    const value = preferences[question.id];
    if (!Number.isInteger(value) || value < 1 || value > 5) {
      throw new Error(`Missing or invalid preference for ${question.id}.`);
    }
  }

  return true;
}

function comboFromScores(scores) {
  return {
    energy: scores.energy >= 50 ? "stage" : "haven",
    attention: scores.attention >= 50 ? "pattern" : "detail",
    decision: scores.decision >= 50 ? "logic" : "heart",
    rhythm: scores.rhythm >= 50 ? "improv" : "plan",
  };
}

export function getArchetypeForScores(scores) {
  const combo = comboFromScores(scores);
  const archetype = Object.values(ARCHETYPES).find((candidate) =>
    candidate.combo.every((part, index) => part === Object.values(combo)[index]),
  );

  if (!archetype) {
    throw new Error("No archetype exists for the supplied score pattern.");
  }

  return archetype;
}

export function getAlternateArchetype(scores) {
  const distances = AXIS_IDS.map((axis) => ({
    axis,
    distance: Math.abs(scores[axis] - 50),
  })).sort((left, right) => left.distance - right.distance);

  const alternateScores = { ...scores };
  const axis = distances[0].axis;
  alternateScores[axis] = alternateScores[axis] >= 50
    ? Math.max(0, 49)
    : Math.min(100, 51);

  return getArchetypeForScores(alternateScores);
}

export function scoreAssessment(answers) {
  validateAnswers(answers);

  const sums = Object.fromEntries(AXIS_IDS.map((axis) => [axis, 0]));
  for (const question of QUESTIONS) {
    const centered = answers[question.id] - 3;
    sums[question.axis] += centered * question.direction;
  }

  const scores = Object.fromEntries(
    AXIS_IDS.map((axis) => [
      axis,
      round1(clamp(50 + (sums[axis] / MAX_AXIS_SUM) * 50, 0, 100)),
    ]),
  );

  const minimumDistance = Math.min(...AXIS_IDS.map((axis) => Math.abs(scores[axis] - 50)));
  const confidence = minimumDistance >= 18 ? "high" : minimumDistance >= 8 ? "medium" : "low";
  const archetype = getArchetypeForScores(scores);
  const alternate = confidence === "low" ? getAlternateArchetype(scores) : null;

  return {
    scores,
    archetypeId: archetype.id,
    alternateArchetypeId: alternate?.id ?? null,
    confidence,
    bands: Object.fromEntries(
      AXIS_IDS.map((axis) => [
        axis,
        scores[axis] >= 50 ? "high" : "low",
      ]),
    ),
  };
}

function similarity(left, right) {
  return 100 - Math.abs(left - right);
}

function preferenceCloseness(left, right) {
  return 100 - (Math.abs(left - right) / 4) * 100;
}

function energyCoordination(left, right) {
  return 100 - Math.abs(left - right) * 0.55;
}

function facetBand(score) {
  if (score >= 75) return "clear";
  if (score >= 60) return "workable";
  return "attention";
}

export function scoreRelationship({
  left,
  right,
  relationshipType = "friend",
}) {
  if (!RELATIONSHIP_TYPES[relationshipType]) {
    throw new Error(`Unknown relationship type: ${relationshipType}`);
  }

  validatePreferences(left.preferences);
  validatePreferences(right.preferences);

  const l = left.scores;
  const r = right.scores;
  const lp = left.preferences;
  const rp = right.preferences;

  const values = {
    communication:
      similarity(l.attention, r.attention) * 0.4 +
      similarity(l.decision, r.decision) * 0.35 +
      preferenceCloseness(lp["pair.directness"], rp["pair.directness"]) * 0.25,
    energy:
      energyCoordination(l.energy, r.energy) * 0.65 +
      preferenceCloseness(lp["pair.space"], rp["pair.space"]) * 0.35,
    planning:
      similarity(l.rhythm, r.rhythm) * 0.55 +
      preferenceCloseness(lp["pair.change"], rp["pair.change"]) * 0.45,
    reliability:
      similarity(l.rhythm, r.rhythm) * 0.3 +
      similarity(l.decision, r.decision) * 0.2 +
      preferenceCloseness(lp["pair.reliability"], rp["pair.reliability"]) * 0.5,
    repair:
      similarity(l.attention, r.attention) * 0.25 +
      similarity(l.decision, r.decision) * 0.2 +
      energyCoordination(l.energy, r.energy) * 0.2 +
      preferenceCloseness(lp["pair.repair"], rp["pair.repair"]) * 0.35,
  };

  const facets = Object.fromEntries(
    Object.entries(values).map(([key, value]) => [
      key,
      { score: Math.round(clamp(value, 0, 100)), band: facetBand(value) },
    ]),
  );

  const strongest = Object.entries(facets)
    .sort((leftFacet, rightFacet) => rightFacet[1].score - leftFacet[1].score)[0][0];
  const lowest = Object.entries(facets)
    .sort((leftFacet, rightFacet) => leftFacet[1].score - rightFacet[1].score)[0][0];
  const weights = RELATIONSHIP_TYPES[relationshipType].weights;
  const priority = Object.entries(facets)
    .map(([key, facet]) => ({ key, load: (100 - facet.score) * weights[key] }))
    .sort((leftFacet, rightFacet) => rightFacet.load - leftFacet.load)[0].key;

  return {
    facets,
    strongest,
    lowest,
    priority,
    coordinationEase: Math.round(
      Object.values(facets).reduce((sum, facet) => sum + facet.score, 0) / 5,
    ),
    relationshipType,
  };
}

export function axisLabel(axis, bucket, locale = "zh-Hant") {
  const axisData = AXIS_IDS.includes(axis) ? AXIS_IDS.indexOf(axis) : -1;
  if (axisData < 0) throw new Error(`Unknown axis: ${axis}`);

  const labels = {
    energy: {
      zh: ["靜域", "舞台"],
      en: ["Haven", "Stage"],
    },
    attention: {
      zh: ["細節", "模式"],
      en: ["Detail", "Pattern"],
    },
    decision: {
      zh: ["人情", "邏輯"],
      en: ["Heart", "Logic"],
    },
    rhythm: {
      zh: ["編排", "即興"],
      en: ["Plan", "Improv"],
    },
  };

  return labels[axis][locale === "en" ? "en" : "zh"][bucket === "high" ? 1 : 0];
}
