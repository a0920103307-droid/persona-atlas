const task = await taskSpace("AI 人際關係人格圖鑑｜Legal QA");
const page = (await task.pages())[0];

await page.cdp("Emulation.setDeviceMetricsOverride", {
  width: 390,
  height: 844,
  deviceScaleFactor: 1,
  mobile: true,
});

const targets = [
  ["privacy-zh", "http://127.0.0.1:4173/privacy.html", "qa/privacy-mobile.png"],
  ["terms-zh", "http://127.0.0.1:4173/terms.html", "qa/terms-mobile.png"],
  ["privacy-en", "http://127.0.0.1:4173/privacy.en.html", "qa/privacy-en-mobile.png"],
  ["terms-en", "http://127.0.0.1:4173/terms.en.html", "qa/terms-en-mobile.png"],
];

const results = [];
for (const [key, url, path] of targets) {
  await page.goto(url, { waitUntil: "domcontentloaded", timeout: 20_000 });
  await page.waitForTimeout(250);
  const metrics = await page.evaluate(() => ({
    title: document.title,
    lang: document.documentElement.lang,
    innerWidth: window.innerWidth,
    scrollWidth: document.documentElement.scrollWidth,
    overflow: document.documentElement.scrollWidth > window.innerWidth,
  }));
  await page.screenshot({
    path: `C:/Users/USER/Desktop/經營生意/人格圖鑑/${path}`,
    fullPage: true,
  });
  results.push({ key, ...metrics });
}

console.log(JSON.stringify({ taskSpaceId: task.spaceId, results }, null, 2));
