import { ARCHETYPES, AXIS_IDS, PAIR_PREFERENCES, RELATIONSHIP_TYPES } from "./data.js";

const VERSION = 2;
const MAX_NAME_LENGTH = 28;
const MAX_INVITE_AGE_MS = 7 * 24 * 60 * 60 * 1000;

function toBase64Url(text) {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function fromBase64Url(encoded) {
  const padded = encoded.replace(/-/g, "+").replace(/_/g, "/").padEnd(
    Math.ceil(encoded.length / 4) * 4,
    "=",
  );
  const binary = atob(padded);
  const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export function sanitizeNickname(value) {
  return Array.from(String(value ?? "").trim().replace(/\s+/g, " "))
    .slice(0, MAX_NAME_LENGTH)
    .join("");
}

export function encodeInvite(invite) {
  const payload = {
    v: VERSION,
    ts: Number(invite.createdAt ?? Date.now()),
    cv: 1,
    n: sanitizeNickname(invite.nickname),
    t: invite.relationshipType,
    a: invite.archetypeId,
    s: Object.fromEntries(AXIS_IDS.map((axis) => [axis, Math.round(invite.scores[axis])])),
    p: Object.fromEntries(
      PAIR_PREFERENCES.map((question) => [
        question.id,
        invite.preferences[question.id],
      ]),
    ),
  };
  validateDecodedInvite(payload);
  return toBase64Url(JSON.stringify(payload));
}

export function decodeInvite(encoded, { now = Date.now() } = {}) {
  if (!encoded || typeof encoded !== "string") {
    throw new Error("Invite data is missing.");
  }

  let payload;
  try {
    payload = JSON.parse(fromBase64Url(encoded));
  } catch {
    throw new Error("Invite data could not be read.");
  }

  validateDecodedInvite(payload, { now });
  return {
    version: payload.v,
    createdAt: Number(payload.ts),
    consentVersion: Number(payload.cv),
    nickname: sanitizeNickname(payload.n),
    relationshipType: payload.t,
    archetypeId: payload.a,
    scores: Object.fromEntries(
      AXIS_IDS.map((axis) => [axis, Number(payload.s[axis])]),
    ),
    preferences: Object.fromEntries(
      PAIR_PREFERENCES.map((question) => [
        question.id,
        Number(payload.p[question.id]),
      ]),
    ),
  };
}

export function validateDecodedInvite(payload, { now = Date.now() } = {}) {
  if (!payload || payload.v !== VERSION) {
    throw new Error("Unsupported invite version.");
  }
  if (Number(payload.cv) !== 1) {
    throw new Error("Unsupported consent version.");
  }
  const createdAt = Number(payload.ts);
  if (!Number.isFinite(createdAt) || createdAt <= 0) {
    throw new Error("Invite has an invalid creation time.");
  }
  if (createdAt > now + 5 * 60 * 1000) {
    throw new Error("Invite creation time is in the future.");
  }
  if (now - createdAt > MAX_INVITE_AGE_MS) {
    throw new Error("Invite has expired.");
  }
  if (!RELATIONSHIP_TYPES[payload.t]) {
    throw new Error("Invite has an unknown relationship type.");
  }
  if (!ARCHETYPES[payload.a]) {
    throw new Error("Invite has an unknown archetype.");
  }
  for (const axis of AXIS_IDS) {
    if (
      !Number.isFinite(Number(payload.s?.[axis])) ||
      Number(payload.s[axis]) < 0 ||
      Number(payload.s[axis]) > 100
    ) {
      throw new Error(`Invite has an invalid ${axis} score.`);
    }
  }
  for (const question of PAIR_PREFERENCES) {
    const value = Number(payload.p?.[question.id]);
    if (!Number.isInteger(value) || value < 1 || value > 5) {
      throw new Error("Invite has an invalid relationship preference.");
    }
  }
  return true;
}

export function createInviteUrl(baseUrl, invite) {
  const url = new URL(baseUrl);
  url.search = "";
  url.hash = "";
  url.searchParams.set("invite", encodeInvite(invite));
  return url.toString();
}
