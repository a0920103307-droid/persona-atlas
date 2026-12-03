const SPACE_ID = 1;
const entry = (await listTaskSpaces()).find((space) => space.id === SPACE_ID);
const task = entry?.ownership === "agentDelegatedToUser"
  ? await takeOverTaskSpace(SPACE_ID)
  : await taskSpace(SPACE_ID);
const pages = await task.pages();

let target;
for (const page of pages) {
  const visible = await page.evaluate(
    () => [...document.querySelectorAll(".screen")].find((node) => !node.hidden)?.id ?? null,
  );
  if (visible === "screen-result") {
    target = page;
    break;
  }
}

if (!target) throw new Error("No result screen");

await target.click("#download-persona");
await target.waitForTimeout(2500);
const state = await target.evaluate(() => ({
  toastHidden: document.querySelector("#toast")?.hidden,
  toast: document.querySelector("#toast")?.textContent,
  hasRoundRect: typeof CanvasRenderingContext2D !== "undefined" && typeof CanvasRenderingContext2D.prototype.roundRect === "function",
  hasToBlob: typeof HTMLCanvasElement !== "undefined" && typeof HTMLCanvasElement.prototype.toBlob === "function",
  ariaBusy: document.querySelector("#download-persona")?.getAttribute("aria-busy"),
}));

console.log(JSON.stringify({ taskSpaceId: task.spaceId, state }, null, 2));
