const entry = (await listTaskSpaces())
  .filter((space) => space.name.startsWith("AI 人際關係人格圖鑑｜MVP-A 本機驗證"))
  .sort((left, right) => right.id - left.id)[0];
if (!entry) throw new Error("MVP-A task space not found.");
const SPACE_ID = entry.id;
const task = entry?.ownership === "agentDelegatedToUser"
  ? await takeOverTaskSpace(SPACE_ID)
  : await taskSpace(SPACE_ID);
const pages = await task.pages();

let pairPage;
for (const page of pages) {
  const visible = await page.evaluate(
    () => [...document.querySelectorAll(".screen")].find((node) => !node.hidden)?.id ?? null,
  );
  if (visible === "screen-pair") pairPage = page;
}
if (!pairPage) throw new Error("No completed pair page found.");

await pairPage.click("#back-to-atlas");
await pairPage.waitForSelector("#screen-result:not([hidden])");
const firstAtlasCount = await pairPage.evaluate(
  () => document.querySelectorAll("#atlas-list .atlas-entry").length,
);

await pairPage.fill("#invite-name", "第二位朋友");
await pairPage.selectOption("#relationship-type", "work");
await pairPage.click('#invite-form button[type="submit"]');
await pairPage.waitForSelector("#invite-output:not([hidden])");
const secondInviteUrl = await pairPage.evaluate(
  () => document.querySelector("#invite-url")?.value || "",
);

const secondPage = await task.newPage();
await secondPage.goto(secondInviteUrl, { waitUntil: "domcontentloaded", timeout: 20_000 });
await secondPage.waitForSelector("#screen-invite:not([hidden])");
const inviteState = await secondPage.evaluate(() => ({
  existingNoteHidden: document.querySelector("#invite-existing-note")?.hidden,
  acceptLabel: document.querySelector("#accept-invite span")?.textContent,
}));
await secondPage.click("#accept-invite");
await secondPage.waitForSelector("#screen-pair:not([hidden])");
const reusedWithoutTest = await secondPage.evaluate(() => ({
  quizHidden: document.querySelector("#screen-quiz")?.hidden,
  pairVisible: !document.querySelector("#screen-pair")?.hidden,
  facets: document.querySelectorAll("#facet-list .facet-row").length,
}));

await secondPage.click("#back-to-atlas");
await secondPage.waitForSelector("#screen-result:not([hidden])");
const secondAtlasCount = await secondPage.evaluate(
  () => document.querySelectorAll("#atlas-list .atlas-entry").length,
);

await secondPage.evaluate(() => {
  window.confirm = () => true;
  document.querySelector('#atlas-list button[data-action="delete"]')?.click();
});
await secondPage.waitForTimeout(200);
const afterDeleteCount = await secondPage.evaluate(
  () => document.querySelectorAll("#atlas-list .atlas-entry").length,
);

console.log(JSON.stringify({
  taskSpaceId: task.spaceId,
  firstAtlasCount,
  inviteState,
  reusedWithoutTest,
  secondAtlasCount,
  afterDeleteCount,
}, null, 2));
