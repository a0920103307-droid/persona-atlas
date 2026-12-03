const captureResponse = await fetch("http://127.0.0.1:8787/api/captures", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    platform: "x",
    profileUrl: "https://x.com/social_demo",
    handle: "social_demo",
    displayName: "Social Demo",
    locale: "en",
    consent: true,
    posts: [
      "Building a tiny product this weekend. The best ideas arrive when I stop planning and start trying.",
      "Coffee, a notebook, and three half-finished ideas. That is my natural habitat.",
      "Shipped a fix today. The details were boring, but the result made the team smile.",
      "I care about how people feel in a conversation more than winning the argument.",
      "New city, random detour, no schedule. Sometimes the unplanned day is the honest one.",
      "We talked for hours about why small communities matter and what they could become.",
      "Deadline tomorrow. Time to make a clear list and get every detail landed.",
      "I am learning that direct feedback can be kind when both people feel safe.",
    ],
  }),
});
const created = await captureResponse.json();
if (!captureResponse.ok) throw new Error(JSON.stringify(created));

const SPACE_ID = 15;
const entry = (await listTaskSpaces()).find((space) => space.id === SPACE_ID);
const task = entry?.ownership === "agentDelegatedToUser"
  ? await takeOverTaskSpace(SPACE_ID)
  : await taskSpace(SPACE_ID);
const page = await task.newPage();
await page.cdp("Emulation.setDeviceMetricsOverride", {
  width: 390,
  height: 844,
  deviceScaleFactor: 1,
  mobile: true,
});
await page.goto(`${created.analysisUrl}#delete=${encodeURIComponent(created.deleteToken)}`, {
  waitUntil: "domcontentloaded",
  timeout: 20_000,
});
await page.waitForSelector("#social-ready:not([hidden])");
await page.evaluate(() => document.querySelector("#analyze-social")?.click());
await page.waitForSelector("#social-result:not([hidden])", { timeout: 60_000 });
const result = await page.evaluate(() => ({
  title: document.querySelector("#social-title")?.textContent,
  archetype: document.querySelector("#social-archetype")?.textContent,
  axes: document.querySelectorAll("#social-axis-list .axis-row").length,
  summary: document.querySelector("#social-summary")?.textContent,
  overflow: document.documentElement.scrollWidth > window.innerWidth,
}));
await page.screenshot({
  path: "C:/Users/USER/Desktop/經營生意/人格圖鑑/qa/social-persona-mobile.png",
  fullPage: true,
});

await page.evaluate(() => {
  window.confirm = () => true;
  document.querySelector("#delete-capture")?.click();
});
await page.waitForTimeout(500);
const afterDelete = await fetch(`http://127.0.0.1:8787/api/captures/${created.id}`);

console.log(JSON.stringify({
  taskSpaceId: task.spaceId,
  page: page.label,
  captureId: created.id,
  postCount: created.postCount,
  result,
  afterDeleteStatus: afterDelete.status,
}, null, 2));
