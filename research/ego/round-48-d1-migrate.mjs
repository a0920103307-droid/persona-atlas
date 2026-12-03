const fs = await import("node:fs/promises");
const sql = (
  await Promise.all([
    fs.readFile(
      "C:/Users/USER/Desktop/經營生意/人格圖鑑/cloudflare/migrations/0001_init.sql",
      "utf8",
    ),
    fs.readFile(
      "C:/Users/USER/Desktop/經營生意/人格圖鑑/cloudflare/migrations/0002_social_captures.sql",
      "utf8",
    ),
  ])
).join("\n");

const SPACE_ID = 15;
const entry = (await listTaskSpaces()).find((space) => space.id === SPACE_ID);
const task = entry?.ownership === "agentDelegatedToUser"
  ? await takeOverTaskSpace(SPACE_ID)
  : await taskSpace(SPACE_ID);
const page = task.page("p14");
await page.fill('input[name="query"]', sql);
await page.click('loc=role:button[name="Execute"]');
await page.waitForTimeout(4_000);
const state = await page.evaluate(() => ({
  url: location.href,
  body: document.body.innerText.slice(-4_000),
  inputs: [...document.querySelectorAll("input,textarea")].map((node) => ({
    name: node.name,
    value: node.value?.slice?.(0, 500),
  })),
}));
console.log(JSON.stringify(state, null, 2));
