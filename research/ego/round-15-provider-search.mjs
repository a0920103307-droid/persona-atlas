const SPACE_ID = 1;
const entry = (await listTaskSpaces()).find((space) => space.id === SPACE_ID);
const task = entry?.ownership === "agentDelegatedToUser"
  ? await takeOverTaskSpace(SPACE_ID)
  : await taskSpace(SPACE_ID);
const page = (await task.pages())[0];

const queries = [
  "site:platform.claude.com pricing Sonnet 5.5 Haiku 5.5 API",
  "site:ai.google.dev Gemini API pricing Flash per 1M tokens",
  "site:api-docs.deepseek.com pricing deepseek chat API",
  "site:groq.com pricing API per million tokens",
  "site:stripe.com pricing 2.9% 30 cents",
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
        .slice(0, 8),
    );
    console.log(JSON.stringify({ query, rows }));
  } catch (error) {
    console.log(JSON.stringify({
      query,
      error: error instanceof Error ? error.message : String(error),
    }));
  }
}
