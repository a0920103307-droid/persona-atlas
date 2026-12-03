const entry = (await listTaskSpaces())
  .filter((space) => space.name.startsWith("AI 人際關係人格圖鑑｜MVP-A 本機驗證"))
  .sort((left, right) => right.id - left.id)[0];
if (!entry) throw new Error("MVP-A task space not found.");
const SPACE_ID = entry.id;
const task = entry?.ownership === "agentDelegatedToUser"
  ? await takeOverTaskSpace(SPACE_ID)
  : await taskSpace(SPACE_ID);
const pages = await task.pages();

let target;
for (const page of pages) {
  const state = await page.evaluate(() => ({
    visible: [...document.querySelectorAll(".screen")].find((node) => !node.hidden)?.id ?? null,
    atlasCount: document.querySelectorAll("#atlas-list .atlas-entry").length,
  }));
  if (state.visible === "screen-result" && state.atlasCount > 0) {
    target = page;
    break;
  }
}
if (!target) throw new Error("No atlas result page found.");

await target.cdp("Emulation.setDeviceMetricsOverride", {
  width: 390,
  height: 844,
  deviceScaleFactor: 1,
  mobile: true,
});
await target.evaluate(() => {
  const key = "persona-atlas-p0-v1";
  const saved = JSON.parse(localStorage.getItem(key) ?? "{}");
  localStorage.setItem(key, JSON.stringify({ ...saved, locale: "zh-Hant" }));
});
await target.reload({ waitUntil: "domcontentloaded" });
await target.waitForSelector("#atlas-history:not([hidden])");
await target.screenshot({
  path: "C:/Users/USER/Desktop/經營生意/人格圖鑑/qa/atlas-mobile.png",
  fullPage: true,
});
const metrics = await target.evaluate(() => ({
  lang: document.documentElement.lang,
  atlasCount: document.querySelectorAll("#atlas-list .atlas-entry").length,
  scrollWidth: document.documentElement.scrollWidth,
  innerWidth: window.innerWidth,
  overflow: document.documentElement.scrollWidth > window.innerWidth,
}));

console.log(JSON.stringify({ taskSpaceId: task.spaceId, metrics }, null, 2));
