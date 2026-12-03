export const ANALYTICS_STORAGE_KEY = "persona-atlas-events-v1";
export const SESSION_STORAGE_KEY = "persona-atlas-analytics-session-v1";
export const MAX_EVENTS = 1000;

const ALLOWED_PROPERTIES = {
  action: (value) =>
    ["start", "resume", "view", "delete", "paywall", "share", "export", "import"].includes(value),
  archetypeId: (value) => typeof value === "string" && value.length <= 64,
  band: (value) => ["clear", "workable", "attention"].includes(value),
  confidence: (value) => ["high", "medium", "low"].includes(value),
  facetCount: (value) => Number.isInteger(value) && value >= 0 && value <= 20,
  helpful: (value) => value === true || value === false,
  hasProfile: (value) => value === true || value === false,
  locale: (value) => ["zh-Hant", "en"].includes(value),
  payloadBucket: (value) =>
    ["under-500", "500-1000", "over-1000"].includes(value),
  questionCount: (value) =>
    Number.isInteger(value) && value >= 0 && value <= 200,
  questionIndex: (value) =>
    Number.isInteger(value) && value >= 0 && value <= 200,
  relationshipType: (value) =>
    ["friend", "love", "work"].includes(value),
  source: (value) =>
    ["home", "invite", "atlas", "pair", "result"].includes(value),
};

function randomId() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

export function sanitizeProperties(properties = {}) {
  const result = {};
  for (const [key, validator] of Object.entries(ALLOWED_PROPERTIES)) {
    if (key in properties && validator(properties[key])) {
      result[key] = properties[key];
    }
  }
  return result;
}

export function ensureSessionId(storage) {
  let id = storage.getItem(SESSION_STORAGE_KEY);
  if (!id) {
    id = randomId();
    storage.setItem(SESSION_STORAGE_KEY, id);
  }
  return id;
}

export function readEvents(storage) {
  try {
    const parsed = JSON.parse(storage.getItem(ANALYTICS_STORAGE_KEY) ?? "[]");
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (event) =>
        event &&
        typeof event.name === "string" &&
        typeof event.at === "string" &&
        typeof event.sessionId === "string",
    );
  } catch {
    return [];
  }
}

export function trackEvent(storage, name, properties = {}, now = new Date()) {
  const events = readEvents(storage);
  const event = {
    id: randomId(),
    name,
    at: now.toISOString(),
    sessionId: ensureSessionId(storage),
    properties: sanitizeProperties(properties),
  };
  events.push(event);
  storage.setItem(
    ANALYTICS_STORAGE_KEY,
    JSON.stringify(events.slice(-MAX_EVENTS)),
  );
  return event;
}

export function clearAnalytics(storage) {
  storage.removeItem(ANALYTICS_STORAGE_KEY);
  storage.removeItem(SESSION_STORAGE_KEY);
}

export function summarizeEvents(events) {
  const counts = {};
  const sessions = new Set();
  for (const event of events) {
    counts[event.name] = (counts[event.name] ?? 0) + 1;
    sessions.add(event.sessionId);
  }

  const count = (name) => counts[name] ?? 0;
  const rate = (numerator, denominator) =>
    denominator > 0 ? numerator / denominator : 0;

  return {
    totalEvents: events.length,
    uniqueSessions: sessions.size,
    counts,
    funnel: {
      appOpened: count("app_opened"),
      testStarted: count("test_started"),
      testCompleted: count("test_completed"),
      inviteCreated: count("invite_created"),
      inviteOpened: count("invite_opened"),
      inviteAccepted: count("invite_accepted"),
      pairCompleted: count("pair_completed"),
      paywallClicked: count("paywall_clicked"),
    },
    rates: {
      startToComplete: rate(count("test_completed"), count("test_started")),
      completeToInvite: rate(count("invite_created"), count("test_completed")),
      inviteOpenToAccept: rate(
        count("invite_accepted"),
        count("invite_opened"),
      ),
      acceptToPair: rate(count("pair_completed"), count("invite_accepted")),
      pairToPaywall: rate(
        count("paywall_clicked"),
        count("pair_completed"),
      ),
    },
  };
}

export function eventsToCsv(events) {
  const escape = (value) => `"${String(value).replaceAll('"', '""')}"`;
  const header = "timestamp,session_id,event,properties";
  const rows = events.map((event) =>
    [
      escape(event.at),
      escape(event.sessionId),
      escape(event.name),
      escape(JSON.stringify(event.properties)),
    ].join(","),
  );
  return [header, ...rows].join("\n");
}
