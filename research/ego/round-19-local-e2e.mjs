const SPACE_ID = null;
const entry = (await listTaskSpaces()).find((space) => space.id === SPACE_ID);
const task = !entry
  ? await taskSpace("AI 人際關係人格圖鑑｜MVP-A 本機驗證 v2")
  : entry.ownership === "agentDelegatedToUser"
    ? await takeOverTaskSpace(SPACE_ID)
    : await taskSpace(SPACE_ID);
const page = (await task.pages())[0];
const fs = await import("node:fs/promises");

await page.goto("http://127.0.0.1:4173/", {
  waitUntil: "domcontentloaded",
  timeout: 20_000,
});
await page.evaluate(async () => {
  localStorage.clear();
  sessionStorage.clear();
  const registrations = await navigator.serviceWorker?.getRegistrations?.() ?? [];
  await Promise.all(registrations.map((registration) => registration.unregister()));
  const cacheKeys = await caches?.keys?.() ?? [];
  await Promise.all(cacheKeys.map((key) => caches.delete(key)));
});
await page.reload({ waitUntil: "domcontentloaded" });
await page.waitForTimeout(500);
await page.screenshot({ path: "C:/Users/USER/Desktop/經營生意/人格圖鑑/qa/landing.png" });

await page.click("#start-button");
await page.waitForSelector("#screen-quiz:not([hidden])");
for (let index = 0; index < 53; index += 1) {
  await page.click('#answer-options button[data-value="5"]');
  await page.waitForTimeout(125);
}
await page.waitForSelector("#screen-result:not([hidden])", { timeout: 10_000 });

const result = await page.evaluate(() => ({
  title: document.querySelector("#result-title")?.textContent,
  tagline: document.querySelector("#result-tagline")?.textContent,
  axisRows: document.querySelectorAll("#axis-list .axis-row").length,
  confidence: document.querySelector("#confidence-note")?.textContent,
}));
await page.screenshot({
  path: "C:/Users/USER/Desktop/經營生意/人格圖鑑/qa/result.png",
  fullPage: true,
});

const exportPromise = page.waitForEvent("download", { timeout: 15_000 });
await page.click("#export-data");
const exportDownload = await exportPromise;
const exportPath =
  "C:/Users/USER/Desktop/經營生意/人格圖鑑/qa/my-data-export.json";
await exportDownload.saveAs(exportPath);
const exportedJSON = JSON.parse(await fs.readFile(exportPath, "utf8"));
const exportCheck = {
  schema: exportedJSON.schema,
  hasProfile: Boolean(exportedJSON.profile),
  relationshipCount: exportedJSON.relationships.length,
};
await page.evaluate(() => {
  window.confirm = () => true;
});
await page.setInputFiles("#import-file", [exportPath]);
await page.waitForTimeout(350);
const importCheck = await page.evaluate(() => ({
  visible: [...document.querySelectorAll(".screen")].find((node) => !node.hidden)?.id,
  title: document.querySelector("#result-title")?.textContent,
  toast: document.querySelector("#toast")?.textContent,
}));

await page.fill("#invite-name", "測試月亮");
await page.selectOption("#relationship-type", "love");
await page.click('#invite-form button[type="submit"]');
await page.waitForSelector("#invite-output:not([hidden])");
const inviteUrl = await page.evaluate(() => document.querySelector("#invite-url")?.value || "");
const inviterAnalytics = await page.evaluate(
  () => localStorage.getItem("persona-atlas-events-v1") ?? "[]",
);
await page.evaluate(() => localStorage.clear());

const page2 = await task.newPage();
await page2.goto(inviteUrl, { waitUntil: "domcontentloaded", timeout: 20_000 });
await page2.waitForSelector("#screen-invite:not([hidden])");
const invite = await page2.evaluate(() => ({
  heading: document.querySelector("#invite-heading")?.textContent,
  description: document.querySelector("#invite-description")?.textContent,
}));
await page2.click("#accept-invite");
await page2.waitForSelector("#screen-quiz:not([hidden])");
for (let index = 0; index < 53; index += 1) {
  const value = index % 2 === 0 ? 5 : 1;
  await page2.click(`#answer-options button[data-value="${value}"]`);
  await page2.waitForTimeout(125);
}
await page2.waitForSelector("#screen-pair:not([hidden])", { timeout: 10_000 });
await page2.click('#pair-feedback button[data-helpful="true"]');
await page2.click("#notify-payment");
await page2.evaluate((inviterEvents) => {
  const current = JSON.parse(localStorage.getItem("persona-atlas-events-v1") ?? "[]");
  const prior = JSON.parse(inviterEvents);
  const seen = new Set(current.map((event) => event.id));
  localStorage.setItem(
    "persona-atlas-events-v1",
    JSON.stringify([
      ...prior.filter((event) => !seen.has(event.id)),
      ...current,
    ]),
  );
}, inviterAnalytics);
const pair = await page2.evaluate(() => ({
  title: document.querySelector("#pair-title")?.textContent,
  facets: document.querySelectorAll("#facet-list .facet-row").length,
  strongest: document.querySelector("#strongest-copy")?.textContent,
  lowest: document.querySelector("#lowest-copy")?.textContent,
  disclaimer: document.querySelector("#pair-disclaimer")?.textContent,
}));
const analyticsEvents = await page2.evaluate(() =>
  JSON.parse(localStorage.getItem("persona-atlas-events-v1") ?? "[]"),
);
await page2.screenshot({
  path: "C:/Users/USER/Desktop/經營生意/人格圖鑑/qa/pair.png",
  fullPage: true,
});

await page2.evaluate(() => document.querySelector("#back-to-atlas")?.click());
await page2.waitForSelector("#screen-result:not([hidden])");
const relationshipExportPromise = page2.waitForEvent("download", { timeout: 15_000 });
await page2.click("#export-data");
const relationshipExportDownload = await relationshipExportPromise;
const relationshipExportPath =
  "C:/Users/USER/Desktop/經營生意/人格圖鑑/qa/my-data-export-with-relationship.json";
await relationshipExportDownload.saveAs(relationshipExportPath);
const relationshipExportJSON = JSON.parse(
  await fs.readFile(relationshipExportPath, "utf8"),
);

const analyticsPage = await task.newPage();
await analyticsPage.goto("http://127.0.0.1:4173/analytics.html", {
  waitUntil: "domcontentloaded",
  timeout: 20_000,
});
await analyticsPage.waitForTimeout(300);
const analyticsDashboard = await analyticsPage.evaluate(() => ({
  eventRows: document.querySelectorAll("#event-rows tr").length,
  summaryCards: document.querySelectorAll(".summary-card").length,
  funnelRows: document.querySelectorAll(".funnel-row").length,
}));
await analyticsPage.screenshot({
  path: "C:/Users/USER/Desktop/經營生意/人格圖鑑/qa/analytics-dashboard.png",
  fullPage: true,
});

console.log(JSON.stringify({
  taskSpaceId: task.spaceId,
  result,
  exportCheck,
  importCheck,
  invite,
  inviteUrlLength: inviteUrl.length,
  pair,
  relationshipExportCheck: {
    relationshipCount: relationshipExportJSON.relationships.length,
    firstType: relationshipExportJSON.relationships[0]?.relationshipType,
  },
  analytics: {
    eventCount: analyticsEvents.length,
    eventNames: [...new Set(analyticsEvents.map((event) => event.name))],
    dashboard: analyticsDashboard,
  },
}, null, 2));
