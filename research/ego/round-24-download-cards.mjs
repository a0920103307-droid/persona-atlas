const entry = (await listTaskSpaces())
  .filter((space) => space.name.startsWith("AI 人際關係人格圖鑑｜MVP-A 本機驗證"))
  .sort((left, right) => right.id - left.id)[0];
if (!entry) throw new Error("MVP-A task space not found.");
const SPACE_ID = entry.id;
const task = entry?.ownership === "agentDelegatedToUser"
  ? await takeOverTaskSpace(SPACE_ID)
  : await taskSpace(SPACE_ID);
const pages = await task.pages();
const inventory = [];

for (const page of pages) {
  inventory.push({
    page,
    visible: await page.evaluate(
      () => [...document.querySelectorAll(".screen")].find((node) => !node.hidden)?.id ?? null,
    ),
  });
}

async function saveDownload(page, selector, path) {
  const downloadPromise = page.waitForEvent("download", { timeout: 15_000 });
  await page.click(selector);
  const download = await downloadPromise;
  await download.saveAs(path);
  return {
    suggestedFilename: download.suggestedFilename(),
    url: download.url(),
    path,
  };
}

const resultItem = inventory.find((item) => item.visible === "screen-result");
if (!resultItem) {
  throw new Error(`Missing result page: ${JSON.stringify(inventory.map((item) => item.visible))}`);
}

await resultItem.page.reload({ waitUntil: "domcontentloaded" });
await resultItem.page.waitForSelector("#screen-result:not([hidden])");
await resultItem.page.waitForSelector("#atlas-history:not([hidden])");

const persona = await saveDownload(
  resultItem.page,
  "#download-persona",
  "C:/Users/USER/Desktop/經營生意/人格圖鑑/qa/persona-card.png",
);

await resultItem.page.click('#atlas-list button[data-action="view"]');
await resultItem.page.waitForSelector("#screen-pair:not([hidden])");
const pair = await saveDownload(
  resultItem.page,
  "#download-pair",
  "C:/Users/USER/Desktop/經營生意/人格圖鑑/qa/pair-card.png",
);

console.log(JSON.stringify({ taskSpaceId: task.spaceId, persona, pair }, null, 2));
