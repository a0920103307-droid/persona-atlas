const entry = (await listTaskSpaces())
  .filter((space) => space.name.startsWith("AI 人際關係人格圖鑑｜MVP-A 本機驗證"))
  .sort((left, right) => right.id - left.id)[0];
const task = await taskSpace(entry.id);
const pages = await task.pages();
const page = pages[pages.length - 1];

await page.cdp("Emulation.setDeviceMetricsOverride", {
  width: 390,
  height: 844,
  deviceScaleFactor: 1,
  mobile: true,
});
await page.goto("http://127.0.0.1:4173/analytics.html", {
  waitUntil: "domcontentloaded",
  timeout: 20_000,
});
await page.waitForTimeout(400);
const metrics = await page.evaluate(() => ({
  innerWidth: window.innerWidth,
  documentWidth: document.documentElement.scrollWidth,
  bodyWidth: document.body.scrollWidth,
  tableWrapWidth: document.querySelector(".table-wrap")?.getBoundingClientRect().width,
  tableWidth: document.querySelector("table")?.getBoundingClientRect().width,
  noticeRight: document.querySelector(".notice")?.getBoundingClientRect().right,
  overflow: document.documentElement.scrollWidth > window.innerWidth,
}));
await page.screenshot({
  path: "C:/Users/USER/Desktop/經營生意/人格圖鑑/qa/analytics-dashboard-mobile.png",
  fullPage: true,
});
console.log(JSON.stringify({ taskSpaceId: task.spaceId, metrics }, null, 2));
