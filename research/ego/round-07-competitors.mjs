const SPACE_ID = 1;
const entry = (await listTaskSpaces()).find((space) => space.id === SPACE_ID);
const task = entry?.ownership === "agentDelegatedToUser"
  ? await takeOverTaskSpace(SPACE_ID)
  : await taskSpace(SPACE_ID);
const page = (await task.pages())[0];

const targets = [
  ["16personalities", "https://www.16personalities.com/free-personality-test"],
  ["understand-myself", "https://www.understandmyself.com/"],
  ["truity", "https://www.truity.com/"],
  ["syro", "https://syropersonality.com/"],
  ["compatibilitytest-ai", "https://compatibilitytest.ai/"],
  ["firstvibe", "https://firstvibe.app/ai-compatibility-test"],
  ["friendrank", "https://friendrank.app/friend-test"],
  ["vivatok", "https://vivatok.com/"],
  ["wabi-circle", "https://www.wabiro.com/circle"],
  ["tarock", "https://tarock.me/"],
  ["plexality", "https://plexality.com/"],
  ["merotalk", "https://merotalk.com/"],
  ["coelia", "https://coelia.jp/tools/aisho-shindan"],
  ["boo", "https://boo.world/"],
  ["so-syncd", "https://sosyncd.com/"],
];

function decodeBing(url) {
  try {
    const u = new URL(url);
    const encoded = u.searchParams.get("u");
    if (!encoded) return url;
    const normalized = encoded.startsWith("a1") ? encoded.slice(2) : encoded;
    return Buffer.from(normalized, "base64url").toString("utf8");
  } catch {
    return url;
  }
}

const results = [];
for (const [key, url] of targets) {
  try {
    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 45_000 });
    await page.waitForLoadState("networkidle", { timeout: 8_000 }).catch(() => {});
    await page.waitForTimeout(1_000);
    const extracted = await page.evaluate(() => {
      const text = (document.body?.innerText || "").replace(/\n{3,}/g, "\n\n");
      const relevant = text
        .split("\n")
        .map((line) => line.trim())
        .filter((line) => line.length > 0)
        .filter((line) =>
          /(price|pricing|free|paid|premium|subscription|month|year|usd|\$|€|¥|₩|invite|friend|share|compatib|relationship|personality|quiz|test|payment|report|result)/i.test(
            line,
          ),
        )
        .slice(0, 120);
      return {
        title: document.title,
        canonical:
          document.querySelector('link[rel="canonical"]')?.href ||
          window.location.href,
        headings: [...document.querySelectorAll("h1,h2,h3")]
          .map((node) => node.innerText.trim().replace(/\s+/g, " "))
          .filter(Boolean)
          .slice(0, 50),
        relevant,
        text: text.slice(0, 12_000),
        links: [...document.querySelectorAll("a[href]")]
          .map((node) => ({
            text: (node.innerText || "").trim().replace(/\s+/g, " ").slice(0, 100),
            href: node.href,
          }))
          .filter((item) =>
            /(pricing|premium|subscribe|app|test|quiz|compatib|friend|share|relationship|mbti|legal|privacy|terms)/i.test(
              `${item.text} ${item.href}`,
            ),
          )
          .slice(0, 80),
      };
    });
    results.push({ key, requestedUrl: url, url: await page.url(), ...extracted });
  } catch (error) {
    results.push({
      key,
      requestedUrl: url,
      error: error instanceof Error ? error.message : String(error),
    });
  }
}

console.log(JSON.stringify({ taskSpaceId: task.spaceId, results }, null, 2));
