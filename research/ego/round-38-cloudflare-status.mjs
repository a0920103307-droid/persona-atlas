const task = await taskSpace("AI人際關係人格圖鑑｜Cloudflare 部署");
const page = (await task.pages())[0];

await page.goto("https://dash.cloudflare.com/", {
  waitUntil: "domcontentloaded",
  timeout: 45_000,
});
await page.waitForTimeout(3_000);

const state = await page.evaluate(() => ({
  url: window.location.href,
  title: document.title,
  headings: [...document.querySelectorAll("h1,h2,h3")]
    .map((node) => node.innerText.trim().replace(/\s+/g, " "))
    .filter(Boolean)
    .slice(0, 30),
  bodyStart: (document.body?.innerText || "").replace(/\n{3,}/g, "\n\n").slice(0, 4_000),
}));

console.log(JSON.stringify({ taskSpaceId: task.spaceId, page: page.label, state }, null, 2));
