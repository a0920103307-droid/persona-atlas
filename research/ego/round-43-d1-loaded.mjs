const SPACE_ID = 15;
const entry = (await listTaskSpaces()).find((space) => space.id === SPACE_ID);
const task = entry?.ownership === "agentDelegatedToUser"
  ? await takeOverTaskSpace(SPACE_ID)
  : await taskSpace(SPACE_ID);
const page = task.page("p14");
await page.waitForTimeout(5_000);
console.log(await page.snapshot({ scope: "full_page" }));
