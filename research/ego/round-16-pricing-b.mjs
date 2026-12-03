const SPACE_ID = 1;
const entry = (await listTaskSpaces()).find((space) => space.id === SPACE_ID);
const task = entry?.ownership === "agentDelegatedToUser"
  ? await takeOverTaskSpace(SPACE_ID)
  : await taskSpace(SPACE_ID);
const page = (await task.pages())[0];

const targets = [
  ["anthropic-docs", "https://platform.claude.com/docs/en/about-claude/pricing"],
  ["google-pricing", "https://ai.google.dev/gemini-api/docs/pricing?hl=en"],
  ["deepseek-pricing", "https://api-docs.deepseek.com/quick_start/pricing/"],
  ["groq-models", "https://console.groq.com/docs/models"],
  ["stripe-pricing", "https://stripe.com/pricing"],
];

for (const [key, url] of targets) {
  try {
    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 30_000 });
    await page.waitForTimeout(2_500);
    const extracted = await page.evaluate(() => {
      const allLines = (document.body?.innerText || "")
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean);
      return {
        title: document.title,
        url: window.location.href,
        headings: [...document.querySelectorAll("h1,h2,h3")]
          .map((node) => node.innerText.trim().replace(/\s+/g, " "))
          .filter(Boolean)
          .slice(0, 50),
        relevant: allLines
          .filter((line) =>
            /(\$|USD|token|million|1M|cache|input|output|per token|pricing|price|2\.9|3\.1|0\.30|Haiku|Sonnet|Opus|Flash|Pro|DeepSeek|Grok|model)/i.test(line),
          )
          .slice(0, 320),
        bodyStart: allLines.slice(0, 100),
      };
    });
    console.log(JSON.stringify({ key, ...extracted }));
  } catch (error) {
    console.log(JSON.stringify({
      key,
      url,
      error: error instanceof Error ? error.message : String(error),
    }));
  }
}
