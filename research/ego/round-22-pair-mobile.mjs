const SPACE_ID = 1;
const entry = (await listTaskSpaces()).find((space) => space.id === SPACE_ID);
const task = entry?.ownership === "agentDelegatedToUser"
  ? await takeOverTaskSpace(SPACE_ID)
  : await taskSpace(SPACE_ID);
const pages = await task.pages();
const inventory = [];

for (const page of pages) {
  inventory.push({
    label: page.label,
    url: await page.url(),
    title: await page.title(),
    visible: await page.evaluate(
      () => [...document.querySelectorAll(".screen")].find((node) => !node.hidden)?.id ?? null,
    ),
  });
}

const targetInfo = [...inventory]
  .reverse()
  .find((item) => item.visible === "screen-pair");
if (!targetInfo) {
  console.log(JSON.stringify({ taskSpaceId: task.spaceId, inventory, error: "No pair page found" }, null, 2));
} else {
  const page = task.page(targetInfo.label);
  await page.cdp("Emulation.setDeviceMetricsOverride", {
    width: 390,
    height: 844,
    deviceScaleFactor: 1,
    mobile: true,
  });
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForTimeout(500);
  await page.screenshot({
    path: "C:/Users/USER/Desktop/經營生意/人格圖鑑/qa/pair-mobile.png",
    fullPage: true,
  });
  const zhMetrics = await page.evaluate(() => ({
    lang: document.documentElement.lang,
    innerWidth: window.innerWidth,
    scrollWidth: document.documentElement.scrollWidth,
    horizontalOverflow: document.documentElement.scrollWidth > window.innerWidth,
    pairScreenRight: document.querySelector("#screen-pair")?.getBoundingClientRect().right,
  }));
  await page.click("#locale-toggle");
  await page.waitForTimeout(300);
  await page.screenshot({
    path: "C:/Users/USER/Desktop/經營生意/人格圖鑑/qa/pair-mobile-en.png",
    fullPage: true,
  });
  const enMetrics = await page.evaluate(() => ({
    lang: document.documentElement.lang,
    innerWidth: window.innerWidth,
    scrollWidth: document.documentElement.scrollWidth,
    horizontalOverflow: document.documentElement.scrollWidth > window.innerWidth,
    title: document.querySelector("#pair-title")?.textContent,
  }));
  console.log(JSON.stringify({ taskSpaceId: task.spaceId, inventory, zhMetrics, enMetrics }, null, 2));
}
