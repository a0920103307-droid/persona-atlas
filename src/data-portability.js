import {
  ARCHETYPES,
  AXIS_IDS,
  PAIR_PREFERENCES,
  RELATIONSHIP_TYPES,
} from "./data.js";
import { sanitizeNickname } from "./invite.js";
import { validateAnswers, validatePreferences } from "./scoring.js";

export const EXPORT_SCHEMA = "persona-atlas-local-export-v2";
export const MAX_IMPORT_BYTES = 1024 * 1024;
const MAX_RELATIONSHIPS = 100;

function sanitizeScores(scores) {
  if (!scores || typeof scores !== "object") {
    throw new Error("Profile scores are missing.");
  }
  return Object.fromEntries(
    AXIS_IDS.map((axis) => {
      const value = Number(scores[axis]);
      if (!Number.isFinite(value) || value < 0 || value > 100) {
        throw new Error(`Invalid ${axis} score.`);
      }
      return [axis, Math.round(value * 10) / 10];
    }),
  );
}

function sanitizeProfile(profile) {
  if (!profile || typeof profile !== "object") {
    throw new Error("Profile is missing.");
  }
  if (!ARCHETYPES[profile.archetypeId]) {
    throw new Error("Profile archetype is invalid.");
  }
  if (!["high", "medium", "low"].includes(profile.confidence)) {
    throw new Error("Profile confidence is invalid.");
  }
  validatePreferences(profile.preferences);
  return {
    scores: sanitizeScores(profile.scores),
    archetypeId: profile.archetypeId,
    alternateArchetypeId:
      profile.alternateArchetypeId && ARCHETYPES[profile.alternateArchetypeId]
        ? profile.alternateArchetypeId
        : null,
    confidence: profile.confidence,
    preferences: Object.fromEntries(
      PAIR_PREFERENCES.map((question) => [
        question.id,
        profile.preferences[question.id],
      ]),
    ),
  };
}

function sanitizePartner(partner) {
  if (!partner || typeof partner !== "object") {
    throw new Error("Relationship partner data is missing.");
  }
  if (!ARCHETYPES[partner.archetypeId]) {
    throw new Error("Relationship partner archetype is invalid.");
  }
  validatePreferences(partner.preferences);
  const createdAt = Number(partner.createdAt);
  if (!Number.isFinite(createdAt) || createdAt <= 0) {
    throw new Error("Relationship partner creation time is invalid.");
  }
  return {
    version: Number(partner.version) || 2,
    createdAt,
    consentVersion: Number(partner.consentVersion) || 1,
    nickname: sanitizeNickname(partner.nickname),
    archetypeId: partner.archetypeId,
    scores: sanitizeScores(partner.scores),
    preferences: Object.fromEntries(
      PAIR_PREFERENCES.map((question) => [
        question.id,
        partner.preferences[question.id],
      ]),
    ),
  };
}

function sanitizeRelationships(relationships) {
  if (!Array.isArray(relationships)) {
    throw new Error("Relationships must be an array.");
  }
  if (relationships.length > MAX_RELATIONSHIPS) {
    throw new Error("Too many relationships in import.");
  }
  return relationships.map((relationship, index) => {
    if (!relationship || typeof relationship !== "object") {
      throw new Error(`Relationship ${index + 1} is invalid.`);
    }
    if (!RELATIONSHIP_TYPES[relationship.relationshipType]) {
      throw new Error(`Relationship ${index + 1} has an invalid type.`);
    }
    return {
      id: String(relationship.id || `import-${index}`).slice(0, 600),
      createdAt: String(relationship.createdAt || ""),
      completedAt: String(relationship.completedAt || ""),
      relationshipType: relationship.relationshipType,
      selfProfile: sanitizeProfile(relationship.selfProfile),
      partner: sanitizePartner(relationship.partner),
    };
  });
}

export function createExportPayload({
  locale,
  answers,
  preferences,
  profile,
  relationships,
  now = new Date(),
}) {
  validateAnswers(answers);
  validatePreferences(preferences);
  const sanitizedProfile = sanitizeProfile(profile);
  const sanitizedRelationships = sanitizeRelationships(relationships);
  return {
    schema: EXPORT_SCHEMA,
    exportedAt: now.toISOString(),
    instrumentVersion: "pa-53.2026-12-03.p0",
    scoringVersion: "pa-score.2026-12-03.1",
    locale: locale === "en" ? "en" : "zh-Hant",
    answers: Object.fromEntries(
      Object.entries(answers).map(([key, value]) => [key, Number(value)]),
    ),
    preferences: Object.fromEntries(
      PAIR_PREFERENCES.map((question) => [
        question.id,
        preferences[question.id],
      ]),
    ),
    profile: sanitizedProfile,
    relationships: sanitizedRelationships,
  };
}

export function validateExportPayload(payload) {
  if (!payload || typeof payload !== "object") {
    throw new Error("Import must be a JSON object.");
  }
  if (payload.schema !== EXPORT_SCHEMA) {
    throw new Error("Unsupported import schema.");
  }
  if (!["zh-Hant", "en"].includes(payload.locale)) {
    throw new Error("Import locale is invalid.");
  }
  validateAnswers(payload.answers);
  validatePreferences(payload.preferences);
  const profile = sanitizeProfile(payload.profile);
  const relationships = sanitizeRelationships(payload.relationships);
  return {
    schema: EXPORT_SCHEMA,
    exportedAt: String(payload.exportedAt || ""),
    instrumentVersion: String(payload.instrumentVersion || ""),
    scoringVersion: String(payload.scoringVersion || ""),
    locale: payload.locale,
    answers: Object.fromEntries(
      Object.entries(payload.answers).map(([key, value]) => [key, Number(value)]),
    ),
    preferences: Object.fromEntries(
      PAIR_PREFERENCES.map((question) => [
        question.id,
        payload.preferences[question.id],
      ]),
    ),
    profile,
    relationships,
  };
}

export function parseExportText(text) {
  if (typeof text !== "string" || new TextEncoder().encode(text).byteLength > MAX_IMPORT_BYTES) {
    throw new Error("Import file is too large.");
  }
  let payload;
  try {
    payload = JSON.parse(text);
  } catch {
    throw new Error("Import file is not valid JSON.");
  }
  return validateExportPayload(payload);
}
