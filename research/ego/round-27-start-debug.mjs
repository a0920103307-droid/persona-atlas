const SPACE_ID = 1;
const entry = (await listTaskSpaces()).find((space) => space.id === SPACE_ID);
const task = entry?.ownership === "agentDelegatedToUser"
  ? await takeOverTaskSpace(SPACE_ID)
  : await taskSpace(SPACE_ID);
const page = (await task.pages())[0];

await page.goto("http://127.0.0.1:4173/", { waitUntil: "domcontentloaded", timeout: 20_000 });
await page.waitForTimeout(800);
const before = await page.evaluate(() => ({
  visible: [...document.querySelectorAll(".screen")].find((node) => !node.hidden)?.id ?? null,
  stored: localStorage.getItem("persona-atlas-p0-v1"),
  title: document.title,
  startHidden: document.querySelector("#start-button")?.hidden,
  startText: document.querySelector("#start-button")?.textContent,
  scriptCount: document.scripts.length,
  moduleLoadedMarker: typeof window.__PERSONA_ATLAS_LOADED__,
}));
await page.evaluate(() => document.querySelector("#start-button")?.click());
await page.waitForTimeout(500);
const after = await page.evaluate(() => ({
  visible: [...document.querySelectorAll(".screen")].find((node) => !node.hidden)?.id ?? null,
  title: document.title,
  toast: document.querySelector("#toast")?.textContent,
}));

console.log(JSON.stringify({ taskSpaceId: task.spaceId, before, after }, null, 2));
