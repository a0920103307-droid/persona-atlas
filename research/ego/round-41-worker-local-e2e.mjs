const SPACE_ID = 15;
const entry = (await listTaskSpaces()).find((space) => space.id === SPACE_ID);
const task = entry?.ownership === "agentDelegatedToUser"
  ? await takeOverTaskSpace(SPACE_ID)
  : await taskSpace(SPACE_ID);

const page = await task.newPage();
await page.cdp("Emulation.setDeviceMetricsOverride", {
  width: 390,
  height: 844,
  deviceScaleFactor: 1,
  mobile: true,
});
await page.goto("http://127.0.0.1:8787/", { waitUntil: "domcontentloaded", timeout: 20_000 });
await page.evaluate(() => {
  localStorage.clear();
  sessionStorage.clear();
});
await page.evaluate(async () => {
  const registrations = await navigator.serviceWorker?.getRegistrations?.() ?? [];
  await Promise.all(registrations.map((registration) => registration.unregister()));
  const keys = await caches?.keys?.() ?? [];
  await Promise.all(keys.map((key) => caches.delete(key)));
});
await page.reload({ waitUntil: "domcontentloaded" });
await page.waitForTimeout(300);

await page.evaluate(() => document.querySelector("#start-button")?.click());
await page.waitForSelector("#screen-quiz:not([hidden])");
for (let index = 0; index < 53; index += 1) {
  await page.evaluate(() =>
    document.querySelector('#answer-options button[data-value="5"]')?.click(),
  );
  await page.waitForTimeout(120);
}
await page.waitForSelector("#screen-result:not([hidden])", { timeout: 10_000 });
await page.fill("#invite-name", "伺服器邀請");
await page.selectOption("#relationship-type", "friend");
await page.evaluate(() => document.querySelector("#invite-form")?.requestSubmit());
await page.waitForSelector("#invite-output:not([hidden])");
await page.waitForTimeout(400);

const generated = await page.evaluate(() => ({
  inviteUrl: document.querySelector("#invite-url")?.value,
  revokeHidden: document.querySelector("#revoke-invite")?.hidden,
  serverInvites: JSON.parse(
    localStorage.getItem("persona-atlas-p0-v1") ?? "{}",
  ).serverInvites,
}));
if (!generated.inviteUrl.includes("inviteServer=")) {
  throw new Error(`Server invite was not used: ${generated.inviteUrl}`);
}

const recipient = await task.newPage();
await recipient.goto("http://127.0.0.1:8787/", {
  waitUntil: "domcontentloaded",
  timeout: 20_000,
});
await recipient.evaluate(() => {
  localStorage.clear();
  sessionStorage.clear();
});
await recipient.evaluate(async () => {
  const registrations = await navigator.serviceWorker?.getRegistrations?.() ?? [];
  await Promise.all(registrations.map((registration) => registration.unregister()));
  const keys = await caches?.keys?.() ?? [];
  await Promise.all(keys.map((key) => caches.delete(key)));
});
await recipient.cdp("Emulation.setDeviceMetricsOverride", {
  width: 390,
  height: 844,
  deviceScaleFactor: 1,
  mobile: true,
});
await recipient.goto(generated.inviteUrl, {
  waitUntil: "domcontentloaded",
  timeout: 20_000,
});
await recipient.waitForSelector("#screen-invite:not([hidden])");
const inviteHeading = await recipient.evaluate(
  () => document.querySelector("#invite-heading")?.textContent,
);
await recipient.evaluate(() => document.querySelector("#accept-invite")?.click());
await recipient.waitForSelector("#screen-quiz:not([hidden])");
for (let index = 0; index < 53; index += 1) {
  const value = index % 2 === 0 ? 4 : 2;
  await recipient.evaluate((answer) => {
    document.querySelector(`#answer-options button[data-value="${answer}"]`)?.click();
  }, value);
  await recipient.waitForTimeout(120);
}
await recipient.waitForSelector("#screen-pair:not([hidden])", { timeout: 10_000 });
await recipient.evaluate(() => document.querySelector("#generate-ai")?.click());
await recipient.waitForFunction(
  () => document.querySelector("#ai-status")?.textContent?.length > 0,
  undefined,
  { timeout: 10_000 },
);
await recipient.waitForTimeout(300);
const aiState = await recipient.evaluate(() => ({
  status: document.querySelector("#ai-status")?.textContent,
  outputHidden: document.querySelector("#ai-output")?.hidden,
}));
await recipient.screenshot({
  path: "C:/Users/USER/Desktop/經營生意/人格圖鑑/qa/worker-pair-mobile.png",
  fullPage: true,
});

await page.evaluate(() => {
  window.confirm = () => true;
  document.querySelector("#revoke-invite")?.click();
});
await page.waitForTimeout(500);
const serverInvite = generated.serverInvites[0];
const revokedResponse = await fetch(
  `http://127.0.0.1:8787/api/invites/${serverInvite.token}`,
);

console.log(JSON.stringify({
  taskSpaceId: task.spaceId,
  page: page.label,
  recipient: recipient.label,
  generated: {
    hasServerInvite: generated.inviteUrl.includes("inviteServer="),
    revokeVisible: !generated.revokeHidden,
    managedCount: generated.serverInvites.length,
  },
  inviteHeading,
  aiState,
  afterRevokeStatus: revokedResponse.status,
}, null, 2));
