const task = await taskSpace("AI 人際關係人格圖鑑｜參考產品證據");
const page =
  (await task.pages())[0] ??
  (await task.adopt((await task.tabs())[0].page));

await page.goto("https://github.com/wordware-ai/twitter", {
  waitUntil: "domcontentloaded",
  timeout: 45_000,
});
await page.waitForLoadState("networkidle", { timeout: 15_000 }).catch(() => {});
await page.waitForTimeout(1_500);

const extracted = await page.evaluate(() => {
  const root =
    document.querySelector("article") ||
    document.querySelector("main") ||
    document.body;
  return {
    title: document.title,
    canonical:
      document.querySelector('link[rel="canonical"]')?.href ||
      window.location.href,
    headings: [...document.querySelectorAll("h1,h2,h3")]
      .map((node) => node.innerText.trim())
      .filter(Boolean)
      .slice(0, 50),
    links: [...document.querySelectorAll("a[href]")]
      .map((node) => ({
        text: (node.innerText || "").trim().replace(/\s+/g, " ").slice(0, 120),
        href: node.href,
      }))
      .filter((item) => item.text || item.href)
      .slice(0, 120),
    text: (root.innerText || "")
      .replace(/\n{3,}/g, "\n\n")
      .slice(0, 30_000),
  };
});

console.log(JSON.stringify({
  taskSpaceId: task.spaceId,
  page: page.label,
  url: await page.url(),
  ...extracted,
}, null, 2));
