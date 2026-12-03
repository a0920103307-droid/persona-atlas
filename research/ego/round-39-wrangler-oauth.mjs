const SPACE_ID = 15;
const entry = (await listTaskSpaces()).find((space) => space.id === SPACE_ID);
const task = entry?.ownership === "agentDelegatedToUser"
  ? await takeOverTaskSpace(SPACE_ID)
  : await taskSpace(SPACE_ID);
const page = (await task.pages())[0];

await page.goto(
  "https://dash.cloudflare.com/oauth2/auth?response_type=code&client_id=54d11594-84e4-41aa-b438-e81b8fa78ee7&redirect_uri=http%3A%2F%2Flocalhost%3A8976%2Foauth%2Fcallback&scope=k2.read%20k2.write%20account%3Aread%20user%3Aread%20workers%3Awrite%20workers_kv%3Awrite%20workers_routes%3Awrite%20workers_scripts%3Awrite%20workers_tail%3Aread%20d1%3Awrite%20pages%3Awrite%20zone%3Aread%20ssl_certs%3Awrite%20ai%3Awrite%20ai-search%3Awrite%20ai-search%3Arun%20agent-memory%3Awrite%20queues%3Awrite%20pipelines%3Awrite%20secrets_store%3Awrite%20artifacts%3Awrite%20flagship%3Awrite%20containers%3Awrite%20cloudchamber%3Awrite%20connectivity%3Aadmin%20email_routing%3Awrite%20email_sending%3Awrite%20browser%3Awrite%20challenge-widgets.write%20billing%3Awrite%20offline_access&state=CU-CADtgxCs0axtJLGh2h~gC5SEgxu5I&code_challenge=GkdA0nWKOvu_H6GzW2QQzIA87brAy9R6Z-b9ClDoIDE&code_challenge_method=S256",
  { waitUntil: "domcontentloaded", timeout: 45_000 },
);
await page.waitForTimeout(2_000);

const state = await page.evaluate(() => ({
  url: window.location.href,
  title: document.title,
  headings: [...document.querySelectorAll("h1,h2,h3")]
    .map((node) => node.innerText.trim().replace(/\s+/g, " "))
    .filter(Boolean)
    .slice(0, 30),
  bodyStart: (document.body?.innerText || "").replace(/\n{3,}/g, "\n\n").slice(0, 3_000),
  buttons: [...document.querySelectorAll("button,a")]
    .map((node) => (node.innerText || "").trim().replace(/\s+/g, " "))
    .filter(Boolean)
    .slice(0, 50),
}));

console.log(JSON.stringify({ taskSpaceId: task.spaceId, page: page.label, state }, null, 2));
