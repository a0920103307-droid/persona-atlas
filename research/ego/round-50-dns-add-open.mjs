const SPACE_ID = 15;
const entry = (await listTaskSpaces()).find((space) => space.id === SPACE_ID);
const task = entry?.ownership === "agentDelegatedToUser"
  ? await takeOverTaskSpace(SPACE_ID)
  : await taskSpace(SPACE_ID);
const page = task.page("p16");
await page.evaluate(() => {
  const button = [...document.querySelectorAll("button")].find(
    (node) => node.innerText.trim() === "Add record",
  );
  button?.click();
});
await page.waitForTimeout(1_000);
console.log(await page.snapshot({ scope: "full_page" }));
