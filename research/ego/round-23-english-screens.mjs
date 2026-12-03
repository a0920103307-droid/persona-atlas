const SPACE_ID = 1;
const entry = (await listTaskSpaces()).find((space) => space.id === SPACE_ID);
const task = entry?.ownership === "agentDelegatedToUser"
  ? await takeOverTaskSpace(SPACE_ID)
  : await taskSpace(SPACE_ID);
const pages = await task.pages();

async function forceLocale(page, locale) {
  await page.evaluate((nextLocale) => {
    const key = "persona-atlas-p0-v1";
    const saved = JSON.parse(localStorage.getItem(key) ?? "{}");
    localStorage.setItem(key, JSON.stringify({ ...saved, locale: nextLocale }));
  }, locale);
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForTimeout(500);
}

const pairInfo = [];
for (const page of pages) {
  pairInfo.push({
    page,
    visible: await page.evaluate(
      () => [...document.querySelectorAll(".screen")].find((node) => !node.hidden)?.id ?? null,
    ),
  });
}
const pairPage = [...pairInfo].reverse().find((item) => item.visible === "screen-pair")?.page;
let pair = null;
if (pairPage) {
  await pairPage.cdp("Emulation.setDeviceMetricsOverride", {
    width: 390,
    height: 844,
    deviceScaleFactor: 1,
    mobile: true,
  });
  await forceLocale(pairPage, "en");
  await pairPage.screenshot({
    path: "C:/Users/USER/Desktop/經營生意/人格圖鑑/qa/pair-mobile-en-final.png",
    fullPage: true,
  });
  pair = await pairPage.evaluate(() => ({
    lang: document.documentElement.lang,
    title: document.querySelector("#pair-title")?.textContent,
    overflow: document.documentElement.scrollWidth > window.innerWidth,
  }));
}

const resultPage = pairInfo.find((item) => item.visible === "screen-result")?.page ?? pages[0];
await resultPage.cdp("Emulation.setDeviceMetricsOverride", {
  width: 390,
  height: 844,
  deviceScaleFactor: 1,
  mobile: true,
});
await forceLocale(resultPage, "en");
await resultPage.screenshot({
  path: "C:/Users/USER/Desktop/經營生意/人格圖鑑/qa/result-mobile-en-final.png",
  fullPage: true,
});
const result = await resultPage.evaluate(() => ({
  lang: document.documentElement.lang,
  title: document.querySelector("#result-title")?.textContent,
  overflow: document.documentElement.scrollWidth > window.innerWidth,
}));

console.log(JSON.stringify({ taskSpaceId: task.spaceId, pair, result }, null, 2));
