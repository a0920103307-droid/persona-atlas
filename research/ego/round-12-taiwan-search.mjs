const SPACE_ID = 1;
const entry = (await listTaskSpaces()).find((space) => space.id === SPACE_ID);
const task = entry?.ownership === "agentDelegatedToUser"
  ? await takeOverTaskSpace(SPACE_ID)
  : await taskSpace(SPACE_ID);
const page = (await task.pages())[0];

const queries = [
  "台灣 MBTI 人格測驗 朋友 分享 關係",
  "台灣 心理測驗 交友 關係 分享 結果 2026",
  "匿名 朋友印象 測驗 分享 連結",
  "AI 雙人 關係 測驗 台灣",
  "人格測驗 付費 報告 台灣",
];

for (const query of queries) {
  try {
    await page.goto(`https://www.bing.com/search?q=${encodeURIComponent(query)}`, {
      waitUntil: "domcontentloaded",
      timeout: 25_000,
    });
    await page.waitForTimeout(1_500);
    const rows = await page.evaluate(() =>
      [...document.querySelectorAll("li.b_algo")]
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
        .slice(0, 10),
    );
    console.log(JSON.stringify({ query, rows }));
  } catch (error) {
    console.log(JSON.stringify({
      query,
      error: error instanceof Error ? error.message : String(error),
    }));
  }
}
