const SPACE_ID = 1;
const entry = (await listTaskSpaces()).find((space) => space.id === SPACE_ID);
const task = entry?.ownership === "agentDelegatedToUser"
  ? await takeOverTaskSpace(SPACE_ID)
  : await taskSpace(SPACE_ID);
const page = (await task.pages())[0];

const queries = [
  "AI personality test relationship compatibility social app",
  "friend compatibility quiz invite friends viral app",
  "AI personality analysis social media profile consumer product",
  "二人 相性 診断 AI アプリ",
  "성격 궁합 테스트 AI 앱",
  "personality test friend invitation share card app",
];

const results = [];
for (const query of queries) {
  const url = `https://www.bing.com/search?q=${encodeURIComponent(query)}`;
  await page.goto(url, { waitUntil: "domcontentloaded", timeout: 45_000 });
  await page.waitForLoadState("networkidle", { timeout: 10_000 }).catch(() => {});
  const state = await page.evaluate(() => ({
    title: document.title,
    bodyStart: (document.body?.innerText || "").slice(0, 500),
    rows: [...document.querySelectorAll("li.b_algo")]
      .map((node) => {
        const a = node.querySelector("h2 a");
        const snippet = node.querySelector(".b_caption p, p");
        return {
          title: a?.textContent?.trim().replace(/\s+/g, " ") || "",
          href: a?.href || "",
          snippet: snippet?.textContent?.trim().replace(/\s+/g, " ") || "",
        };
      })
      .filter((item) => item.href)
      .slice(0, 12),
  }));
  results.push({ query, ...state });
}

console.log(JSON.stringify({ taskSpaceId: task.spaceId, results }, null, 2));
