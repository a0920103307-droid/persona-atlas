const SPACE_ID = 15;
const entry = (await listTaskSpaces()).find((space) => space.id === SPACE_ID);
const task = entry?.ownership === "agentDelegatedToUser"
  ? await takeOverTaskSpace(SPACE_ID)
  : await taskSpace(SPACE_ID);
const page = await task.newPage();
await page.goto(
  "https://dash.cloudflare.com/681209559ba33ed4c913f363c714d3b2/creatorreplyai.com/dns/records",
  { waitUntil: "domcontentloaded", timeout: 45_000 },
);
await page.waitForTimeout(3_000);
console.log(await page.snapshot({ scope: "full_page" }));
