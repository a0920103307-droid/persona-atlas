import { ARCHETYPES, AXIS_IDS, FACETS, RELATIONSHIP_TYPES } from "../src/data.js";
import { getArchetypeForScores } from "../src/scoring.js";

const INVITE_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const SOCIAL_PAIR_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const AI_CACHE_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const SOCIAL_CAPTURE_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const MAX_JSON_BYTES = 24_000;
const SOCIAL_PLATFORMS = new Set(["x", "threads", "instagram", "linkedin"]);

const ALLOWED_EVENTS = new Set([
  "app_opened",
  "test_started",
  "question_answered",
  "test_completed",
  "share_card_downloaded",
  "invite_created",
  "invite_opened",
  "invite_accepted",
  "invite_shared",
  "pair_completed",
  "relationship_viewed",
  "relationship_deleted",
  "pair_feedback",
  "paywall_clicked",
  "data_exported",
  "data_imported",
  "ai_narrative_generated",
  "social_capture_opened",
  "social_persona_generated",
  "web_paste_started",
  "web_paste_submitted",
  "social_pair_invite_created",
  "social_pair_completed",
  "social_pair_card_downloaded",
]);

const ALLOWED_PROPERTY_KEYS = new Set([
  "action",
  "archetypeId",
  "band",
  "confidence",
  "facetCount",
  "helpful",
  "hasProfile",
  "locale",
  "payloadBucket",
  "questionCount",
  "questionIndex",
  "relationshipType",
  "source",
]);

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "strict-origin-when-cross-origin",
    },
  });
}

function allowedCorsOrigin(request) {
  const origin = request.headers.get("origin") || "";
  return (
    origin.startsWith("chrome-extension://") ||
    origin.startsWith("extension://") ||
    origin === "https://persona.creatorreplyai.com" ||
    origin === "http://127.0.0.1:8787" ||
    origin === "http://localhost:8787"
  )
    ? origin
    : null;
}

function withCors(request, response) {
  const origin = allowedCorsOrigin(request);
  if (!origin) return response;
  const headers = new Headers(response.headers);
  headers.set("Access-Control-Allow-Origin", origin);
  headers.set("Vary", "Origin");
  headers.set("Access-Control-Allow-Methods", "GET,POST,DELETE,OPTIONS");
  headers.set("Access-Control-Allow-Headers", "Content-Type");
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

function numberEnv(env, key, fallback, min, max) {
  const parsed = Number(env?.[key] ?? fallback);
  return Number.isFinite(parsed) ? Math.min(max, Math.max(min, parsed)) : fallback;
}

function todayUtc() {
  return new Date().toISOString().slice(0, 10);
}

function sanitizeNickname(value) {
  return Array.from(String(value ?? "").trim().replace(/\s+/g, " "))
    .slice(0, 28)
    .join("");
}

function sanitizeProperties(properties = {}) {
  const clean = {};
  for (const [key, value] of Object.entries(properties || {})) {
    if (!ALLOWED_PROPERTY_KEYS.has(key)) continue;
    if (["string", "number", "boolean"].includes(typeof value)) {
      if (typeof value === "string") clean[key] = value.slice(0, 80);
      else if (typeof value === "number" && Number.isFinite(value)) clean[key] = value;
      else if (typeof value === "boolean") clean[key] = value;
    }
  }
  return clean;
}

async function readJson(request) {
  const text = await request.text();
  if (new TextEncoder().encode(text).byteLength > MAX_JSON_BYTES) {
    throw new Error("Request body is too large");
  }
  return JSON.parse(text || "{}");
}

async function sha256(value) {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(String(value)),
  );
  return [...new Uint8Array(digest)]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

function validateScores(scores) {
  if (!scores || typeof scores !== "object") throw new Error("scores_required");
  const result = {};
  for (const axis of ["energy", "attention", "decision", "rhythm"]) {
    const value = Number(scores[axis]);
    if (!Number.isFinite(value) || value < 0 || value > 100) {
      throw new Error(`invalid_${axis}_score`);
    }
    result[axis] = Math.round(value * 10) / 10;
  }
  return result;
}

function validatePreferences(preferences) {
  if (!preferences || typeof preferences !== "object") {
    throw new Error("preferences_required");
  }
  const ids = [
    "pair.directness",
    "pair.space",
    "pair.change",
    "pair.reliability",
    "pair.repair",
  ];
  const result = {};
  for (const id of ids) {
    const value = Number(preferences[id]);
    if (!Number.isInteger(value) || value < 1 || value > 5) {
      throw new Error(`invalid_preference_${id}`);
    }
    result[id] = value;
  }
  return result;
}

function validateInvite(input) {
  if (!input || typeof input !== "object") throw new Error("invite_required");
  const createdAt = Number(input.createdAt);
  if (!Number.isFinite(createdAt) || createdAt <= 0) {
    throw new Error("invite_created_at_required");
  }
  if (!RELATIONSHIP_TYPES[input.relationshipType]) {
    throw new Error("invalid_relationship_type");
  }
  const scores = validateScores(input.scores);
  if (!ARCHETYPES[input.archetypeId]) throw new Error("invalid_archetype");
  if (getArchetypeForScores(scores).id !== input.archetypeId) {
    throw new Error("archetype_score_mismatch");
  }
  return {
    version: 2,
    createdAt,
    consentVersion: 1,
    nickname: sanitizeNickname(input.nickname),
    relationshipType: input.relationshipType,
    archetypeId: input.archetypeId,
    scores,
    preferences: validatePreferences(input.preferences),
  };
}

function validateSessionId(value) {
  return /^[a-zA-Z0-9_-]{8,100}$/.test(String(value || ""));
}

function sanitizePost(text) {
  return String(text || "")
    .replace(/https?:\/\/\S+/giu, "")
    .replace(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/giu, "")
    .replace(/\s+/gu, " ")
    .trim()
    .slice(0, 1_200);
}

function validateSocialCapture(body, siteOrigin = "https://persona.creatorreplyai.com") {
  if (!SOCIAL_PLATFORMS.has(body?.platform)) throw new Error("invalid_platform");
  if (body?.consent !== true) throw new Error("consent_required");
  let profileUrl;
  if (body?.webPaste === true) {
    profileUrl = new URL("/paste.html", siteOrigin);
  } else {
    try {
      profileUrl = new URL(String(body.profileUrl || ""));
    } catch {
      throw new Error("invalid_profile_url");
    }
    if (profileUrl.protocol !== "https:") throw new Error("invalid_profile_url");
    const host = profileUrl.hostname.replace(/^www\./, "");
    const hosts = {
      x: ["x.com", "twitter.com"],
      threads: ["threads.net", "threads.com"],
      instagram: ["instagram.com"],
      linkedin: ["linkedin.com"],
    };
    if (!hosts[body.platform].some((allowed) => host === allowed || host.endsWith(`.${allowed}`))) {
      throw new Error("platform_url_mismatch");
    }
  }
  const posts = (Array.isArray(body.posts) ? body.posts : [])
    .map(sanitizePost)
    .filter((post) => post.length >= 12)
    .slice(0, 20);
  if (posts.length < (body?.webPaste === true ? 3 : 1)) throw new Error("posts_required");
  const totalLength = posts.reduce((sum, post) => sum + post.length, 0);
  if (totalLength > 18_000) throw new Error("capture_too_large");
  return {
    platform: body.platform,
    profileUrl: profileUrl.toString(),
    handle: String(body.handle || "").replace(/^@/, "").slice(0, 80),
    displayName: String(body.displayName || "").trim().slice(0, 100),
    locale: body.locale === "zh-Hant" ? "zh-Hant" : "en",
    posts,
  };
}

function socialSignals(posts) {
  const text = posts.join("\n").toLowerCase();
  const groups = {
    energyHigh: /\b(friend|friends|people|team|talk|share|party|excited|together|meet|social)\b|朋友|一起|大家|分享|聚會/giu,
    energyLow: /\b(alone|quiet|think|focus|read|calm|private|observe|solo)\b|獨處|安靜|思考|專注|一個人/giu,
    pattern: /\b(idea|ideas|future|why|imagine|build|vision|pattern|possible|connect)\b|想法|未來|為什麼|想像|可能|連結/giu,
    detail: /\b(today|exact|steps|list|fact|shipped|bug|details|measured)\b|今天|步驟|清單|事實|細節|完成/giu,
    logic: /\b(because|data|reason|fair|principle|tradeoff|evidence|clear)\b|因為|資料|理由|公平|原則|證據/giu,
    heart: /\b(feel|care|people|kind|hurt|value|deserve|love|empathy)\b|感受|在乎|溫柔|受傷|價值|喜歡/giu,
    improv: /\b(spontaneous|random|now|surprise|quick|improvise|try)\b|突然|現在|驚喜|即興|試試/giu,
    plan: /\b(plan|schedule|roadmap|deadline|checklist|organize|routine)\b|計畫|安排|期限|清單|整理|習慣/giu,
  };
  const counts = Object.fromEntries(
    Object.entries(groups).map(([key, expression]) => [
      key,
      (text.match(expression) || []).length,
    ]),
  );
  const axis = (high, low) => {
    const delta = counts[high] - counts[low];
    return Math.round(50 + Math.max(-30, Math.min(30, delta * 4)));
  };
  const scores = {
    energy: axis("energyHigh", "energyLow"),
    attention: axis("pattern", "detail"),
    decision: axis("logic", "heart"),
    rhythm: axis("improv", "plan"),
  };
  const total = Object.values(counts).reduce((sum, value) => sum + value, 0);
  const confidence = posts.length >= 12 && total >= 12 ? "high" : posts.length >= 5 ? "medium" : "low";
  return { counts, scores, confidence };
}

async function handleCreateSocialCapture(request, env) {
  const body = await readJson(request);
  const capture = validateSocialCapture(body, new URL(request.url).origin);
  const id = crypto.randomUUID().replaceAll("-", "");
  const deleteToken = crypto.randomUUID();
  const now = Date.now();
  const contentHash = await sha256(JSON.stringify(capture.posts));
  await env.PERSONA_DB.prepare(
    `INSERT INTO persona_social_captures
      (id, delete_hash, platform, profile_url, handle, display_name, locale, posts_json, content_hash, created_at, expires_at)
     VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11)`,
  )
    .bind(
      id,
      await sha256(deleteToken),
      capture.platform,
      capture.profileUrl,
      capture.handle,
      capture.displayName,
      capture.locale,
      JSON.stringify(capture.posts),
      contentHash,
      new Date(now).toISOString(),
      now + SOCIAL_CAPTURE_TTL_MS,
    )
    .run();
  return json({
    id,
    deleteToken,
    expiresAt: new Date(now + SOCIAL_CAPTURE_TTL_MS).toISOString(),
    analysisUrl: `${env.PUBLIC_SITE_URL || new URL(request.url).origin}/social.html?capture=${id}`,
    postCount: capture.posts.length,
  }, 201);
}

async function cleanupExpiredSocialCaptures(env) {
  const now = Date.now();
  await env.PERSONA_DB.prepare(
    `DELETE FROM persona_social_pair_invites
     WHERE expires_at <= ?1
        OR owner_capture_id IN (
          SELECT id FROM persona_social_captures
          WHERE expires_at <= ?1 OR deleted_at IS NOT NULL
        )`,
  ).bind(now).run();
  await env.PERSONA_DB.prepare(
    `DELETE FROM persona_social_analyses
     WHERE capture_id IN (
       SELECT id FROM persona_social_captures
       WHERE expires_at <= ?1 OR deleted_at IS NOT NULL
     )`,
  ).bind(now).run();
  await env.PERSONA_DB.prepare(
    `DELETE FROM persona_social_captures
     WHERE expires_at <= ?1 OR deleted_at IS NOT NULL`,
  ).bind(now).run();
}

async function handleGetSocialCapture(id, env) {
  if (!/^[a-f0-9]{32}$/.test(id || "")) return json({ error: "invalid_capture" }, 400);
  await cleanupExpiredSocialCaptures(env);
  const row = await env.PERSONA_DB.prepare(
    `SELECT platform, profile_url, handle, display_name, locale, posts_json, expires_at, deleted_at
     FROM persona_social_captures WHERE id = ?1`,
  ).bind(id).first();
  if (!row || row.deleted_at || Number(row.expires_at) <= Date.now()) {
    return json({ error: "capture_unavailable" }, 404);
  }
  return json({
    capture: {
      id,
      platform: row.platform,
      profileUrl: row.profile_url,
      handle: row.handle,
      displayName: row.display_name,
      locale: row.locale,
      postCount: JSON.parse(row.posts_json).length,
    },
    expiresAt: new Date(Number(row.expires_at)).toISOString(),
  });
}

async function handleDeleteSocialCapture(request, id, env) {
  const body = await readJson(request);
  const deleteHash = await sha256(body.deleteToken || "");
  const existing = await env.PERSONA_DB.prepare(
    "SELECT id FROM persona_social_captures WHERE id = ?1 AND delete_hash = ?2",
  ).bind(id, deleteHash).first();
  if (!existing) return json({ error: "capture_not_found_or_unauthorized" }, 404);
  const deletedAt = new Date().toISOString();
  await env.PERSONA_DB.batch([
    env.PERSONA_DB.prepare(
      "DELETE FROM persona_social_pair_invites WHERE owner_capture_id = ?1",
    ).bind(id),
    env.PERSONA_DB.prepare("DELETE FROM persona_social_analyses WHERE capture_id = ?1").bind(id),
    env.PERSONA_DB.prepare("DELETE FROM persona_social_captures WHERE id = ?1").bind(id),
  ]);
  return json({ ok: true, deletedAt });
}

function buildSocialAiPrompt(payload) {
  const fallback = payload.locale === "en"
    ? "the profile owner"
    : "這位帳號主人";
  return [
    "You are writing a playful social-signal persona for an entertainment product.",
    "Return JSON only with keys: summary, strength, watch, love, work, shareLine.",
    `Write in ${payload.locale === "en" ? "natural English" : "natural Traditional Chinese"}.`,
    "Base observations strictly on the supplied profile and posts.",
    "Do not diagnose, infer protected traits, claim a real psychological assessment, or invent biographical facts.",
    "Avoid insults and body shaming. Humor may be specific, but never humiliating.",
    `Profile owner: ${fallback}`.replace(fallback, payload.capture.displayName || fallback),
    `Platform: ${payload.capture.platform}; posts: ${payload.posts.length}`,
    "Recent public or owner-visible posts:",
    JSON.stringify(payload.posts.slice(0, 15)),
  ].join("\n");
}

function parseSocialAi(text) {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end < start) throw new Error("invalid_social_ai_json");
  const raw = JSON.parse(text.slice(start, end + 1));
  const result = {};
  for (const key of ["summary", "strength", "watch", "love", "work", "shareLine"]) {
    if (typeof raw[key] !== "string" || raw[key].trim().length < 8) {
      throw new Error(`invalid_social_ai_${key}`);
    }
    result[key] = raw[key].trim().slice(0, 420);
  }
  return result;
}

async function handleAnalyzeSocialCapture(request, id, env) {
  if (!env.ALLOW_LIVE_AI || !env.DEEPSEEK_API_KEY) return json({ error: "ai_not_configured" }, 503);
  const body = await readJson(request);
  if (!validateSessionId(body.sessionId)) return json({ error: "invalid_session" }, 400);
  await cleanupExpiredSocialCaptures(env);
  const row = await env.PERSONA_DB.prepare(
    `SELECT platform, profile_url, handle, display_name, locale, posts_json, content_hash, expires_at, deleted_at
     FROM persona_social_captures WHERE id = ?1`,
  ).bind(id).first();
  if (!row || row.deleted_at || Number(row.expires_at) <= Date.now()) {
    return json({ error: "capture_unavailable" }, 404);
  }
  const cached = await env.PERSONA_DB.prepare(
    `SELECT analysis_json, model FROM persona_social_analyses
     WHERE capture_id = ?1 AND expires_at > ?2`,
  ).bind(id, Date.now()).first();
  if (cached) return json({ ok: true, source: "cache", analysis: JSON.parse(cached.analysis_json) });

  const posts = JSON.parse(row.posts_json);
  const signals = socialSignals(posts);
  const archetype = getArchetypeForScores(signals.scores);
  const reservation = await reserveAiCall(env, body.sessionId);
  if (!reservation.ok) return json({ error: reservation.reason }, 429);
  const baseUrl = String(env.DEEPSEEK_BASE_URL || "https://api.deepseek.com").replace(/\/+$/, "");
  const model = String(env.DEEPSEEK_MODEL || "deepseek-flash");
  try {
    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.DEEPSEEK_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        temperature: 0.76,
        max_tokens: numberEnv(env, "PERSONA_AI_MAX_OUTPUT_TOKENS", 600, 150, 900),
        thinking: { type: "disabled" },
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content: buildSocialAiPrompt({
              locale: row.locale,
              capture: {
                platform: row.platform,
                displayName: row.display_name,
                handle: row.handle,
              },
              posts,
            }),
          },
          { role: "user", content: "Write the social persona JSON now." },
        ],
      }),
      signal: AbortSignal.timeout(30_000),
    });
    if (!response.ok) return json({ error: "upstream_failed", status: response.status }, 503);
    const data = await response.json();
    await recordAiUsage(env, reservation, data.usage || {});
    const narrative = parseSocialAi(data?.choices?.[0]?.message?.content || "");
    const analysis = {
      captureId: id,
      platform: row.platform,
      handle: row.handle,
      displayName: row.display_name,
      locale: row.locale,
      scores: signals.scores,
      confidence: signals.confidence,
      archetypeId: archetype.id,
      signals: signals.counts,
      narrative,
      model,
      generatedAt: new Date().toISOString(),
    };
    await env.PERSONA_DB.prepare(
      `INSERT OR REPLACE INTO persona_social_analyses
       (capture_id, analysis_json, model, created_at, expires_at)
       VALUES (?1, ?2, ?3, ?4, ?5)`,
    )
      .bind(id, JSON.stringify(analysis), model, new Date().toISOString(), Date.now() + AI_CACHE_TTL_MS)
      .run();
    return json({ ok: true, source: "ai", analysis });
  } catch {
    return json({ error: "social_analysis_failed" }, 503);
  }
}

function socialPairBand(gap) {
  if (gap <= 10) return "aligned";
  if (gap <= 24) return "complementary";
  return "contrast";
}

function compareSocialAnalyses(owner, friend) {
  const axes = AXIS_IDS.map((key) => {
    const ownerScore = Math.round(Number(owner.scores[key]) || 0);
    const friendScore = Math.round(Number(friend.scores[key]) || 0);
    const gap = Math.abs(ownerScore - friendScore);
    return {
      key,
      ownerScore,
      friendScore,
      gap,
      band: socialPairBand(gap),
    };
  });
  const averageGap =
    axes.reduce((sum, axis) => sum + axis.gap, 0) / Math.max(1, axes.length);
  return {
    band: socialPairBand(averageGap),
    averageGap: Math.round(averageGap),
    axes,
    owner: {
      displayName: owner.displayName,
      handle: owner.handle,
      platform: owner.platform,
      archetypeId: owner.archetypeId,
      confidence: owner.confidence,
    },
    friend: {
      displayName: friend.displayName,
      handle: friend.handle,
      platform: friend.platform,
      archetypeId: friend.archetypeId,
      confidence: friend.confidence,
    },
  };
}

async function loadSocialAnalysis(captureId, env) {
  if (!/^[a-f0-9]{32}$/.test(captureId || "")) return null;
  const row = await env.PERSONA_DB.prepare(
    `SELECT a.analysis_json
     FROM persona_social_captures c
     JOIN persona_social_analyses a ON a.capture_id = c.id
     WHERE c.id = ?1
       AND c.deleted_at IS NULL
       AND c.expires_at > ?2
       AND a.expires_at > ?2`,
  ).bind(captureId, Date.now()).first();
  if (!row) return null;
  return JSON.parse(row.analysis_json);
}

async function handleCreateSocialPair(request, env) {
  const body = await readJson(request);
  if (!validateSessionId(body.sessionId)) return json({ error: "invalid_session" }, 400);
  const owner = await loadSocialAnalysis(body.captureId, env);
  if (!owner) return json({ error: "analysis_unavailable" }, 404);
  const token = crypto.randomUUID().replaceAll("-", "");
  const now = Date.now();
  const expiresAt = now + SOCIAL_PAIR_TTL_MS;
  await env.PERSONA_DB.prepare(
    `INSERT INTO persona_social_pair_invites
      (token, owner_capture_id, created_at, expires_at)
     VALUES (?1, ?2, ?3, ?4)`,
  ).bind(token, body.captureId, new Date(now).toISOString(), expiresAt).run();
  const siteOrigin = env.PUBLIC_SITE_URL || new URL(request.url).origin;
  return json({
    token,
    expiresAt: new Date(expiresAt).toISOString(),
    inviteUrl: `${siteOrigin}/paste.html?pair=${token}`,
  }, 201);
}

async function handleGetSocialPair(token, env) {
  if (!/^[a-f0-9]{32}$/.test(token || "")) return json({ error: "invalid_pair" }, 400);
  await cleanupExpiredSocialCaptures(env);
  const row = await env.PERSONA_DB.prepare(
    `SELECT i.expires_at, a.analysis_json
     FROM persona_social_pair_invites i
     JOIN persona_social_captures c ON c.id = i.owner_capture_id
     JOIN persona_social_analyses a ON a.capture_id = c.id
     WHERE i.token = ?1
       AND i.expires_at > ?2
       AND c.deleted_at IS NULL
       AND c.expires_at > ?2
       AND a.expires_at > ?2`,
  ).bind(token, Date.now()).first();
  if (!row) return json({ error: "pair_unavailable" }, 404);
  const owner = JSON.parse(row.analysis_json);
  return json({
    pair: {
      token,
      owner: {
        displayName: owner.displayName,
        handle: owner.handle,
        platform: owner.platform,
        archetypeId: owner.archetypeId,
      },
    },
    expiresAt: new Date(Number(row.expires_at)).toISOString(),
  });
}

async function handleCompareSocialPair(request, token, env) {
  if (!/^[a-f0-9]{32}$/.test(token || "")) return json({ error: "invalid_pair" }, 400);
  const body = await readJson(request);
  if (!validateSessionId(body.sessionId)) return json({ error: "invalid_session" }, 400);
  if (!/^[a-f0-9]{32}$/.test(body.captureId || "")) {
    return json({ error: "invalid_capture" }, 400);
  }
  await cleanupExpiredSocialCaptures(env);
  const invite = await env.PERSONA_DB.prepare(
    "SELECT owner_capture_id FROM persona_social_pair_invites WHERE token = ?1 AND expires_at > ?2",
  ).bind(token, Date.now()).first();
  if (!invite) return json({ error: "pair_unavailable" }, 404);
  if (invite.owner_capture_id === body.captureId) {
    return json({ error: "invite_requires_another_person" }, 409);
  }
  const [owner, friend] = await Promise.all([
    loadSocialAnalysis(invite.owner_capture_id, env),
    loadSocialAnalysis(body.captureId, env),
  ]);
  if (!owner || !friend) return json({ error: "analysis_unavailable" }, 404);
  return json({
    ok: true,
    pair: {
      token,
      ...compareSocialAnalyses(owner, friend),
    },
  });
}

async function handleCreateInvite(request, env) {
  const body = await readJson(request);
  const invite = validateInvite(body.invite);
  const now = Date.now();
  if (Math.abs(now - invite.createdAt) > 5 * 60 * 1000) {
    invite.createdAt = now;
  }
  const token = crypto.randomUUID().replaceAll("-", "");
  const manageToken = crypto.randomUUID();
  const tokenHash = await sha256(token);
  const manageHash = await sha256(manageToken);
  const expiresAt = now + INVITE_TTL_MS;
  await env.PERSONA_DB.prepare(
    `INSERT INTO persona_invites
      (token_hash, manage_hash, payload_json, relationship_type, created_at, expires_at)
     VALUES (?1, ?2, ?3, ?4, ?5, ?6)`,
  )
    .bind(
      tokenHash,
      manageHash,
      JSON.stringify(invite),
      invite.relationshipType,
      new Date(now).toISOString(),
      expiresAt,
    )
    .run();
  const requestOrigin = request.headers.get("origin");
  const origin =
    env.PUBLIC_SITE_URL ||
    (requestOrigin && /^https?:\/\//.test(requestOrigin)
      ? requestOrigin
      : new URL(request.url).origin);
  return json({
    token,
    manageToken,
    expiresAt: new Date(expiresAt).toISOString(),
    inviteUrl: `${origin}/?inviteServer=${encodeURIComponent(token)}`,
  }, 201);
}

async function handleGetInvite(token, env) {
  if (!/^[a-f0-9]{32}$/.test(token || "")) return json({ error: "invalid_token" }, 400);
  const row = await env.PERSONA_DB.prepare(
    `SELECT payload_json, expires_at, revoked_at
     FROM persona_invites WHERE token_hash = ?1`,
  ).bind(await sha256(token)).first();
  if (!row || row.revoked_at || Number(row.expires_at) <= Date.now()) {
    return json({ error: "invite_unavailable" }, 404);
  }
  return json({
    invite: JSON.parse(row.payload_json),
    expiresAt: new Date(Number(row.expires_at)).toISOString(),
    consumed: Boolean(row.consumed_at),
  });
}

async function handleConsentInvite(request, token, env) {
  const body = await readJson(request);
  if (!validateSessionId(body.sessionId)) return json({ error: "invalid_session" }, 400);
  const tokenHash = await sha256(token);
  const result = await env.PERSONA_DB.prepare(
    `UPDATE persona_invites
     SET consumed_at = COALESCE(consumed_at, ?1)
     WHERE token_hash = ?2 AND revoked_at IS NULL AND expires_at > ?3
     RETURNING consumed_at`,
  )
    .bind(new Date().toISOString(), tokenHash, Date.now())
    .first();
  if (!result) return json({ error: "invite_unavailable" }, 404);
  return json({ ok: true, consentedAt: result.consumed_at });
}

async function handleRevokeInvite(request, token, env) {
  const body = await readJson(request);
  const manageHash = await sha256(body.manageToken || "");
  const result = await env.PERSONA_DB.prepare(
    `UPDATE persona_invites SET revoked_at = ?1
     WHERE token_hash = ?2 AND manage_hash = ?3 AND revoked_at IS NULL
     RETURNING revoked_at`,
  )
    .bind(new Date().toISOString(), await sha256(token), manageHash)
    .first();
  if (!result) return json({ error: "invite_not_found_or_unauthorized" }, 404);
  return json({ ok: true, revokedAt: result.revoked_at });
}

async function handleEvent(request, env) {
  const body = await readJson(request);
  if (!ALLOWED_EVENTS.has(body.name)) return json({ error: "event_not_allowed" }, 400);
  if (!validateSessionId(body.sessionId)) return json({ error: "invalid_session" }, 400);
  const eventId = String(body.eventId || crypto.randomUUID()).slice(0, 100);
  const locale = body.properties?.locale === "en" ? "en" : "zh-Hant";
  const synthetic =
    body.synthetic === true || new URL(request.url).searchParams.get("qa") === "1" ? 1 : 0;
  await env.PERSONA_DB.prepare(
    `INSERT OR IGNORE INTO persona_events
      (event_id, event_name, session_id, locale, properties_json, synthetic, created_at)
     VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)`,
  )
    .bind(
      eventId,
      body.name,
      String(body.sessionId).slice(0, 100),
      locale,
      JSON.stringify(sanitizeProperties(body.properties)),
      synthetic,
      new Date().toISOString(),
    )
    .run();
  return new Response(null, {
    status: 202,
    headers: { "Cache-Control": "no-store" },
  });
}

async function reserveAiCall(env, sessionId) {
  const day = todayUtc();
  const now = new Date().toISOString();
  const dailyCalls = numberEnv(env, "PERSONA_DAILY_CALLS", 100, 1, 2000);
  const budget = numberEnv(env, "PERSONA_DAILY_BUDGET_CNY", 5, 0.01, 50);
  const sessionLimit = numberEnv(env, "PERSONA_SESSION_AI_DAILY_LIMIT", 3, 1, 20);
  const reserveCost = 0.01;
  const sessionHash = await sha256(sessionId);

  await env.PERSONA_DB.prepare(
    `INSERT INTO persona_ai_daily
      (usage_day, provider_calls, input_tokens, output_tokens, estimated_cost_cny, updated_at)
     VALUES (?1, 0, 0, 0, 0, ?2)
     ON CONFLICT(usage_day) DO NOTHING`,
  ).bind(day, now).run();
  await env.PERSONA_DB.prepare(
    `INSERT INTO persona_ai_sessions
      (session_hash, usage_day, calls, updated_at)
     VALUES (?1, ?2, 0, ?3)
     ON CONFLICT(session_hash, usage_day) DO NOTHING`,
  ).bind(sessionHash, day, now).run();

  const session = await env.PERSONA_DB.prepare(
    `UPDATE persona_ai_sessions SET calls = calls + 1, updated_at = ?1
     WHERE session_hash = ?2 AND usage_day = ?3 AND calls < ?4
     RETURNING calls`,
  ).bind(now, sessionHash, day, sessionLimit).first();
  if (!session) return { ok: false, reason: "session_limit" };

  const usage = await env.PERSONA_DB.prepare(
    `UPDATE persona_ai_daily
     SET provider_calls = provider_calls + 1,
         estimated_cost_cny = estimated_cost_cny + ?1,
         updated_at = ?2
     WHERE usage_day = ?3
       AND provider_calls < ?4
       AND estimated_cost_cny + ?1 <= ?5
     RETURNING provider_calls`,
  ).bind(reserveCost, now, day, dailyCalls, budget).first();
  if (!usage) {
    await env.PERSONA_DB.prepare(
      `UPDATE persona_ai_sessions SET calls = MAX(0, calls - 1)
       WHERE session_hash = ?1 AND usage_day = ?2`,
    ).bind(sessionHash, day).run();
    return { ok: false, reason: "daily_budget" };
  }
  return { ok: true, day, reserveCost, sessionHash };
}

async function recordAiUsage(env, reservation, usage) {
  const inputTokens = Math.max(0, Number(usage?.prompt_tokens || 0));
  const outputTokens = Math.max(0, Number(usage?.completion_tokens || 0));
  const actual =
    (inputTokens * numberEnv(env, "DEEPSEEK_INPUT_CNY_PER_M", 2.4, 0, 1000) +
      outputTokens * numberEnv(env, "DEEPSEEK_OUTPUT_CNY_PER_M", 9.6, 0, 1000)) /
    1_000_000;
  await env.PERSONA_DB.prepare(
    `UPDATE persona_ai_daily
     SET input_tokens = input_tokens + ?1,
         output_tokens = output_tokens + ?2,
         estimated_cost_cny = MAX(0, estimated_cost_cny - ?3) + ?4,
         updated_at = ?5
     WHERE usage_day = ?6`,
  )
    .bind(inputTokens, outputTokens, reservation.reserveCost, actual, new Date().toISOString(), reservation.day)
    .run();
}

function validateAiPayload(body) {
  if (!ARCHETYPES[body.archetypeA] || !ARCHETYPES[body.archetypeB]) {
    throw new Error("invalid_archetype");
  }
  if (!RELATIONSHIP_TYPES[body.relationshipType]) {
    throw new Error("invalid_relationship_type");
  }
  if (!body.facets || typeof body.facets !== "object") throw new Error("facets_required");
  const facets = {};
  for (const key of Object.keys(FACETS)) {
    const score = Number(body.facets[key]?.score);
    if (!Number.isFinite(score) || score < 0 || score > 100) {
      throw new Error(`invalid_facet_${key}`);
    }
    facets[key] = Math.round(score);
  }
  return {
    archetypeA: body.archetypeA,
    archetypeB: body.archetypeB,
    relationshipType: body.relationshipType,
    facets,
    locale: body.locale === "en" ? "en" : "zh-Hant",
  };
}

function buildAiPrompt(payload) {
  const localeName = payload.locale === "en" ? "natural English" : "natural Taiwanese Traditional Chinese";
  return [
    "You write one short relationship reflection for an entertainment product.",
    "Return JSON only with keys: opening, strength, friction, experiment.",
    `Write in ${localeName}.`,
    "Do not diagnose, mention MBTI, predict success/failure, shame, body-shame, or invent facts.",
    "Do not change or repeat the numeric scores as probabilities.",
    "Use only the validated facts below.",
    JSON.stringify(payload),
    "Each value must be 20-90 English words or 30-140 Chinese characters.",
    "The tone should be observant, warm, specific, and occasionally witty without insult.",
  ].join("\n");
}

function parseAiNarrative(text) {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end < start) throw new Error("invalid_ai_json");
  const parsed = JSON.parse(text.slice(start, end + 1));
  const result = {};
  for (const key of ["opening", "strength", "friction", "experiment"]) {
    if (typeof parsed[key] !== "string" || parsed[key].trim().length < 10) {
      throw new Error(`invalid_ai_${key}`);
    }
    result[key] = parsed[key].trim().slice(0, 600);
  }
  return result;
}

async function handleAiNarrative(request, env) {
  if (!env?.PERSONA_DB) return json({ error: "storage_not_configured" }, 503);
  if (env.ALLOW_LIVE_AI !== "1" || !env.DEEPSEEK_API_KEY) {
    return json({ error: "ai_not_configured" }, 503);
  }
  const body = await readJson(request);
  if (!validateSessionId(body.sessionId)) return json({ error: "invalid_session" }, 400);
  const payload = validateAiPayload(body);
  const cacheKey = await sha256(JSON.stringify(payload));
  const cached = await env.PERSONA_DB.prepare(
    `SELECT narrative_json, model FROM persona_ai_cache
     WHERE cache_key = ?1 AND expires_at > ?2`,
  ).bind(cacheKey, Date.now()).first();
  if (cached) {
    return json({
      ok: true,
      source: "cache",
      model: cached.model,
      narrative: JSON.parse(cached.narrative_json),
      disclaimer:
        payload.locale === "en"
          ? "AI-generated reflection. Not a diagnosis or relationship verdict."
          : "AI 生成反思，不是診斷或關係判決。",
    });
  }

  const reservation = await reserveAiCall(env, body.sessionId);
  if (!reservation.ok) return json({ error: reservation.reason }, 429);

  try {
    const baseUrl = String(env.DEEPSEEK_BASE_URL || "https://api.deepseek.com").replace(/\/+$/, "");
    const model = String(env.DEEPSEEK_MODEL || "deepseek-flash");
    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.DEEPSEEK_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        temperature: 0.72,
        max_tokens: numberEnv(env, "PERSONA_AI_MAX_OUTPUT_TOKENS", 600, 150, 900),
        thinking: { type: "disabled" },
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: buildAiPrompt(payload) },
          { role: "user", content: "Write the JSON reflection now." },
        ],
      }),
      signal: AbortSignal.timeout(30_000),
    });
    if (!response.ok) return json({ error: "upstream_failed", status: response.status }, 503);
    const data = await response.json();
    await recordAiUsage(env, reservation, data.usage || {});
    const narrative = parseAiNarrative(data?.choices?.[0]?.message?.content || "");
    await env.PERSONA_DB.prepare(
      `INSERT OR REPLACE INTO persona_ai_cache
       (cache_key, narrative_json, model, created_at, expires_at)
       VALUES (?1, ?2, ?3, ?4, ?5)`,
    )
      .bind(cacheKey, JSON.stringify(narrative), model, new Date().toISOString(), Date.now() + AI_CACHE_TTL_MS)
      .run();
    return json({
      ok: true,
      source: "ai",
      model,
      narrative,
      disclaimer:
        payload.locale === "en"
          ? "AI-generated reflection. Not a diagnosis or relationship verdict."
          : "AI 生成反思，不是診斷或關係判決。",
    });
  } catch {
    return json({ error: "ai_request_failed" }, 503);
  }
}

async function handleAiStatus(env) {
  const day = todayUtc();
  const usage = env?.PERSONA_DB
    ? await env.PERSONA_DB.prepare(
        `SELECT provider_calls, input_tokens, output_tokens, estimated_cost_cny
         FROM persona_ai_daily WHERE usage_day = ?1`,
      ).bind(day).first()
    : null;
  return json({
    configured: Boolean(env?.DEEPSEEK_API_KEY),
    model: env?.DEEPSEEK_MODEL || "deepseek-flash",
    day,
    calls: Number(usage?.provider_calls || 0),
    inputTokens: Number(usage?.input_tokens || 0),
    outputTokens: Number(usage?.output_tokens || 0),
    estimatedCostCny: Number(usage?.estimated_cost_cny || 0),
    dailyCallsCap: numberEnv(env, "PERSONA_DAILY_CALLS", 100, 1, 2000),
    dailyBudgetCny: numberEnv(env, "PERSONA_DAILY_BUDGET_CNY", 5, 0.01, 50),
  });
}

async function api(request, env) {
  const url = new URL(request.url);
  if (url.pathname === "/api/health") {
    return json({
      ok: true,
      storage: env.PERSONA_DB ? "d1" : "missing",
      liveAi: Boolean(env.DEEPSEEK_API_KEY) && env.ALLOW_LIVE_AI === "1",
      model: env.DEEPSEEK_MODEL || "deepseek-flash",
      version: "2026-12-04.p2",
    });
  }
  if (url.pathname === "/api/ai/status") return handleAiStatus(env);
  if (url.pathname === "/api/events" && request.method === "POST") return handleEvent(request, env);
  if (url.pathname === "/api/invites" && request.method === "POST") return handleCreateInvite(request, env);
  if (url.pathname === "/api/captures" && request.method === "POST") {
    return handleCreateSocialCapture(request, env);
  }

  const captureMatch = url.pathname.match(/^\/api\/captures\/([a-f0-9]{32})$/);
  if (captureMatch && request.method === "GET") {
    return handleGetSocialCapture(captureMatch[1], env);
  }
  if (captureMatch && request.method === "DELETE") {
    return handleDeleteSocialCapture(request, captureMatch[1], env);
  }
  const analyzeCaptureMatch = url.pathname.match(
    /^\/api\/captures\/([a-f0-9]{32})\/analyze$/,
  );
  if (analyzeCaptureMatch && request.method === "POST") {
    return handleAnalyzeSocialCapture(request, analyzeCaptureMatch[1], env);
  }

  if (url.pathname === "/api/social-pairs" && request.method === "POST") {
    return handleCreateSocialPair(request, env);
  }
  const socialPairMatch = url.pathname.match(/^\/api\/social-pairs\/([a-f0-9]{32})$/);
  if (socialPairMatch && request.method === "GET") {
    return handleGetSocialPair(socialPairMatch[1], env);
  }
  const compareSocialPairMatch = url.pathname.match(
    /^\/api\/social-pairs\/([a-f0-9]{32})\/compare$/,
  );
  if (compareSocialPairMatch && request.method === "POST") {
    return handleCompareSocialPair(request, compareSocialPairMatch[1], env);
  }

  const inviteMatch = url.pathname.match(/^\/api\/invites\/([^/]+)$/);
  if (inviteMatch && request.method === "GET") return handleGetInvite(inviteMatch[1], env);
  if (inviteMatch && request.method === "POST") {
    return handleConsentInvite(request, inviteMatch[1], env);
  }
  const revokeMatch = url.pathname.match(/^\/api\/invites\/([^/]+)\/revoke$/);
  if (revokeMatch && request.method === "POST") {
    return handleRevokeInvite(request, revokeMatch[1], env);
  }
  if (url.pathname === "/api/narrative" && request.method === "POST") {
    return handleAiNarrative(request, env);
  }
  return json({ error: "not_found" }, 404);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    try {
      if (url.pathname.startsWith("/api/")) {
        if (request.method === "OPTIONS") {
          return withCors(
            request,
            new Response(null, {
              status: 204,
              headers: { "Cache-Control": "no-store" },
            }),
          );
        }
        return withCors(request, await api(request, env));
      }
      return await env.ASSETS.fetch(request);
    } catch (error) {
      console.error("Request failed", error instanceof Error ? error.message : String(error));
      return withCors(request, json({ error: "server_error" }, 500));
    }
  },
};

export {
  compareSocialAnalyses,
  parseSocialAi,
  socialSignals,
  validateSocialCapture,
};
