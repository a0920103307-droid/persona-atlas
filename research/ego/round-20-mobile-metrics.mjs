const SPACE_ID = 1;
const entry = (await listTaskSpaces()).find((space) => space.id === SPACE_ID);
const task = entry?.ownership === "agentDelegatedToUser"
  ? await takeOverTaskSpace(SPACE_ID)
  : await taskSpace(SPACE_ID);
const pages = await task.pages();
const page = pages[0];

await page.cdp("Emulation.setDeviceMetricsOverride", {
  width: 390,
  height: 844,
  deviceScaleFactor: 1,
  mobile: true,
});
await page.goto("http://127.0.0.1:4173/", {
  waitUntil: "domcontentloaded",
  timeout: 20_000,
});
await page.waitForTimeout(500);

const metrics = await page.evaluate(() => {
  const visible = [...document.querySelectorAll(".screen")].find(
    (node) => !node.hidden,
  );
  const rect = visible?.getBoundingClientRect();
  return {
    innerWidth: window.innerWidth,
    scrollWidth: document.documentElement.scrollWidth,
    bodyScrollWidth: document.body.scrollWidth,
    visibleScreen: visible?.id,
    screenLeft: rect?.left,
    screenRight: rect?.right,
    horizontalOverflow: document.documentElement.scrollWidth > window.innerWidth,
  };
});

await page.screenshot({
  path: "C:/Users/USER/Desktop/經營生意/人格圖鑑/qa/mobile-current.png",
  fullPage: true,
});

await page.click("#locale-toggle");
await page.waitForTimeout(250);
const english = await page.evaluate(() => ({
  lang: document.documentElement.lang,
  heroTitle: document.querySelector("#result-title")?.textContent,
  localeButton: document.querySelector("#locale-toggle")?.textContent,
  horizontalOverflow: document.documentElement.scrollWidth > window.innerWidth,
}));
await page.screenshot({
  path: "C:/Users/USER/Desktop/經營生意/人格圖鑑/qa/mobile-english.png",
  fullPage: true,
});

console.log(JSON.stringify({ taskSpaceId: task.spaceId, metrics, english }, null, 2));
