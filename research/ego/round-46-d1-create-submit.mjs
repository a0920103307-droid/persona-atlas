const SPACE_ID = 15;
const entry = (await listTaskSpaces()).find((space) => space.id === SPACE_ID);
const task = entry?.ownership === "agentDelegatedToUser"
  ? await takeOverTaskSpace(SPACE_ID)
  : await taskSpace(SPACE_ID);
const page = task.page("p14");
await page.fill('input[name="name"]', "persona-atlas");
await page.click('loc=role:button[name="Create"]');
await page.waitForTimeout(3_000);
console.log(JSON.stringify({
  url: await page.url(),
  title: await page.title(),
  body: (await page.evaluate(() => document.body.innerText)).slice(0, 3_000),
}, null, 2));
