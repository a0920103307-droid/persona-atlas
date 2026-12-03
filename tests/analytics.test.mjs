import test from "node:test";
import assert from "node:assert/strict";

import {
  ANALYTICS_STORAGE_KEY,
  clearAnalytics,
  eventsToCsv,
  readEvents,
  sanitizeProperties,
  summarizeEvents,
  trackEvent,
} from "../src/analytics.js";

class MemoryStorage {
  #data = new Map();

  getItem(key) {
    return this.#data.has(key) ? this.#data.get(key) : null;
  }

  setItem(key, value) {
    this.#data.set(key, String(value));
  }

  removeItem(key) {
    this.#data.delete(key);
  }
}

test("analytics allowlist strips names, free text, and unknown fields", () => {
  const cleaned = sanitizeProperties({
    nickname: "private person",
    email: "test@example.com",
    relationshipType: "love",
    helpful: true,
    unknown: "value",
  });

  assert.deepEqual(cleaned, {
    relationshipType: "love",
    helpful: true,
  });
});

test("tracking stores anonymous events and a stable session", () => {
  const storage = new MemoryStorage();
  trackEvent(storage, "app_opened", { locale: "en", nickname: "secret" });
  trackEvent(storage, "test_started", { source: "home" });
  const events = readEvents(storage);

  assert.equal(events.length, 2);
  assert.equal(events[0].sessionId, events[1].sessionId);
  assert.equal(events[0].properties.locale, "en");
  assert.equal(events[0].properties.nickname, undefined);
});

test("summary calculates the basic activation and consent funnel", () => {
  const storage = new MemoryStorage();
  trackEvent(storage, "app_opened");
  trackEvent(storage, "test_started");
  trackEvent(storage, "test_completed");
  trackEvent(storage, "invite_created", { relationshipType: "friend" });
  trackEvent(storage, "invite_opened");
  trackEvent(storage, "invite_accepted");
  trackEvent(storage, "pair_completed", { facetCount: 5 });

  const summary = summarizeEvents(readEvents(storage));
  assert.equal(summary.funnel.testStarted, 1);
  assert.equal(summary.funnel.pairCompleted, 1);
  assert.equal(summary.rates.startToComplete, 1);
  assert.equal(summary.rates.acceptToPair, 1);
});

test("CSV export includes headers without raw free text", () => {
  const storage = new MemoryStorage();
  trackEvent(storage, "invite_created", {
    relationshipType: "love",
    nickname: "should-not-appear",
  });
  const csv = eventsToCsv(readEvents(storage));
  assert.match(csv, /^timestamp,session_id,event,properties/m);
  assert.doesNotMatch(csv, /should-not-appear/);
});

test("clearing analytics removes events and session identifier", () => {
  const storage = new MemoryStorage();
  trackEvent(storage, "app_opened");
  assert.ok(storage.getItem(ANALYTICS_STORAGE_KEY));
  clearAnalytics(storage);
  assert.equal(storage.getItem(ANALYTICS_STORAGE_KEY), null);
  assert.deepEqual(readEvents(storage), []);
});
