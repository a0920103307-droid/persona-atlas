const entry = (await listTaskSpaces())
  .filter((space) => space.name.startsWith("AI 人際關係人格圖鑑｜MVP-A 本機驗證"))
  .sort((left, right) => right.id - left.id)[0];
const task = await taskSpace(entry.id);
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
if (!target) throw new Error("No result page");
await target.reload({ waitUntil: "domcontentloaded" });
await target.waitForTimeout(500);
const before = await target.evaluate(() => {
  const saved = JSON.parse(localStorage.getItem("persona-atlas-p0-v1") ?? "{}");
  return {
    visible: [...document.querySelectorAll(".screen")].find((node) => !node.hidden)?.id,
    atlasHidden: document.querySelector("#atlas-history")?.hidden,
    atlasCount: document.querySelectorAll("#atlas-list .atlas-entry").length,
    buttons: [...document.querySelectorAll("#atlas-list button")].map((button) => ({
      action: button.dataset.action,
      id: button.dataset.id,
      text: button.textContent,
    })),
    storedRelationships: saved.relationships,
    profile: Boolean(saved.profile),
  };
});

await target.evaluate(() => document.querySelector('#atlas-list button[data-action="view"]')?.click());
await target.waitForTimeout(500);
const after = await target.evaluate(() => ({
  visible: [...document.querySelectorAll(".screen")].find((node) => !node.hidden)?.id,
  title: document.title,
  toast: document.querySelector("#toast")?.textContent,
}));

console.log(JSON.stringify({ taskSpaceId: task.spaceId, before, after }, null, 2));
