const SPACE_ID = 1;
const entry = (await listTaskSpaces()).find((space) => space.id === SPACE_ID);
const task = entry?.ownership === "agentDelegatedToUser"
  ? await takeOverTaskSpace(SPACE_ID)
  : await taskSpace(SPACE_ID);
const page = (await task.pages())[0];

await page.cdp("Emulation.setDeviceMetricsOverride", {
  width: 390,
  height: 844,
  deviceScaleFactor: 1,
  mobile: true,
});
await page.goto("http://127.0.0.1:4173/", { waitUntil: "domcontentloaded" });
await page.evaluate(async () => {
  localStorage.clear();
  sessionStorage.clear();
  const registrations = await navigator.serviceWorker?.getRegistrations?.() ?? [];
  await Promise.all(registrations.map((registration) => registration.unregister()));
  const keys = await caches?.keys?.() ?? [];
  await Promise.all(keys.map((key) => caches.delete(key)));
});
await page.reload({ waitUntil: "domcontentloaded" });
await page.waitForTimeout(500);

const landing = await page.evaluate(() => ({
  visible: [...document.querySelectorAll(".screen")].find((node) => !node.hidden)?.id,
  scrollWidth: document.documentElement.scrollWidth,
  innerWidth: window.innerWidth,
  heading: document.querySelector(".hero-copy h1")?.textContent,
}));
await page.screenshot({
  path: "C:/Users/USER/Desktop/經營生意/人格圖鑑/qa/landing-mobile.png",
  fullPage: true,
});

await page.evaluate(() => document.querySelector("#start-button")?.click());
await page.waitForSelector("#screen-quiz:not([hidden])");
await page.waitForSelector('#answer-options button[data-value="4"]');
await page.evaluate(() =>
  document.querySelector('#answer-options button[data-value="4"]')?.click(),
);
await page.waitForTimeout(250);
await page.reload({ waitUntil: "domcontentloaded" });
await page.waitForTimeout(300);
const afterReload = await page.evaluate(() => ({
  visible: [...document.querySelectorAll(".screen")].find((node) => !node.hidden)?.id,
  resumeHidden: document.querySelector("#resume-button")?.hidden,
}));
await page.evaluate(() => document.querySelector("#resume-button")?.click());
await page.waitForSelector("#screen-quiz:not([hidden])");
const resumed = await page.evaluate(() => ({
  step: document.querySelector("#quiz-step-label")?.textContent,
  selected: document.querySelectorAll("#answer-options .is-selected").length,
}));

console.log(JSON.stringify({
  taskSpaceId: task.spaceId,
  landing,
  afterReload,
  resumed,
}, null, 2));
