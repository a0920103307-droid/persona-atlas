const SPACE_ID = 1;
const entry = (await listTaskSpaces()).find((space) => space.id === SPACE_ID);
const task = entry?.ownership === "agentDelegatedToUser"
  ? await takeOverTaskSpace(SPACE_ID)
  : await taskSpace(SPACE_ID);
const page = (await task.pages())[0];

await page.goto("http://127.0.0.1:4173/?invite=bad-data", {
  waitUntil: "domcontentloaded",
  timeout: 20_000,
});
await page.waitForTimeout(400);
const invalidInvite = await page.evaluate(() => ({
  visible: [...document.querySelectorAll(".screen")].find((node) => !node.hidden)?.id ?? null,
  toast: document.querySelector("#toast")?.textContent,
  url: location.href,
}));

await page.goto("http://127.0.0.1:4173/", {
  waitUntil: "domcontentloaded",
  timeout: 20_000,
});
await page.evaluate(async () => {
  await navigator.serviceWorker?.ready;
});
await page.waitForTimeout(800);
await page.cdp("Network.enable", {});
await page.cdp("Network.emulateNetworkConditions", {
  offline: true,
  latency: 0,
  downloadThroughput: 0,
  uploadThroughput: 0,
  connectionType: "none",
});
await page.reload({ waitUntil: "domcontentloaded", timeout: 20_000 });
await page.waitForTimeout(600);
const offline = await page.evaluate(() => ({
  visible: [...document.querySelectorAll(".screen")].find((node) => !node.hidden)?.id ?? null,
  title: document.title,
  startVisible: !document.querySelector("#start-button")?.hidden,
}));
await page.cdp("Network.emulateNetworkConditions", {
  offline: false,
  latency: 0,
  downloadThroughput: -1,
  uploadThroughput: -1,
  connectionType: "wifi",
});

console.log(JSON.stringify({ taskSpaceId: task.spaceId, invalidInvite, offline }, null, 2));
