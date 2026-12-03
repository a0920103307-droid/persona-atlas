const SPACE_ID = 1;
const entry = (await listTaskSpaces()).find((space) => space.id === SPACE_ID);
const task = entry?.ownership === "agentDelegatedToUser"
  ? await takeOverTaskSpace(SPACE_ID)
  : await taskSpace(SPACE_ID);
const managedPages = await task.pages();
const page = managedPages[0];

const queries = [
  "AI personality test relationship compatibility social app",
  "friend compatibility quiz invite friends viral app",
  "AI personality analysis social media profile product",
  "二人 相性 診断 AI アプリ",
  "คู่ compatibility personality test app Thailand",
  "성격 궁합 테스트 AI 앱",
  "AI personality report consumer pricing",
  "personality test friend invitation share card app",
];

const results = [];
for (const query of queries) {
  const url = `https://html.duckduckgo.com/html/?q=${encodeURIComponent(query)}`;
  await page.goto(url, { waitUntil: "domcontentloaded", timeout: 45_000 });
  await page.waitForLoadState("networkidle", { timeout: 10_000 }).catch(() => {});
  const rows = await page.evaluate(() =>
    [...document.querySelectorAll(".result")]
      .map((node) => {
        const a = node.querySelector(".result__a");
        const snippet = node.querySelector(".result__snippet");
        return {
          title: a?.textContent?.trim().replace(/\s+/g, " ") || "",
          href: a?.href || "",
          snippet: snippet?.textContent?.trim().replace(/\s+/g, " ") || "",
        };
      })
      .filter((item) => item.href)
      .slice(0, 12),
  );
  results.push({ query, rows });
}

console.log(JSON.stringify({ taskSpaceId: task.spaceId, results }, null, 2));
