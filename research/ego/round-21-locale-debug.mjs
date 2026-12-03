const SPACE_ID = 1;
const entry = (await listTaskSpaces()).find((space) => space.id === SPACE_ID);
const task = entry?.ownership === "agentDelegatedToUser"
  ? await takeOverTaskSpace(SPACE_ID)
  : await taskSpace(SPACE_ID);
const page = (await task.pages())[0];

await page.goto("http://127.0.0.1:4173/", { waitUntil: "domcontentloaded", timeout: 20_000 });
await page.waitForTimeout(500);
const before = await page.evaluate(() => ({
  lang: document.documentElement.lang,
  button: document.querySelector("#locale-toggle")?.textContent,
  stored: localStorage.getItem("persona-atlas-p0-v1"),
}));

await page.click("#locale-toggle");
await page.waitForTimeout(300);
const afterClick = await page.evaluate(() => ({
  lang: document.documentElement.lang,
  button: document.querySelector("#locale-toggle")?.textContent,
  title: document.querySelector("#result-title")?.textContent,
}));

await page.evaluate(() => document.querySelector("#locale-toggle")?.click());
await page.waitForTimeout(300);
const afterDomClick = await page.evaluate(() => ({
  lang: document.documentElement.lang,
  button: document.querySelector("#locale-toggle")?.textContent,
  title: document.querySelector("#result-title")?.textContent,
}));

console.log(JSON.stringify({ taskSpaceId: task.spaceId, before, afterClick, afterDomClick }, null, 2));
