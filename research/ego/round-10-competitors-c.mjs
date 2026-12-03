const SPACE_ID = 1;
const entry = (await listTaskSpaces()).find((space) => space.id === SPACE_ID);
const task = entry?.ownership === "agentDelegatedToUser"
  ? await takeOverTaskSpace(SPACE_ID)
  : await taskSpace(SPACE_ID);
const page = (await task.pages())[0];

const targets = [
  ["plexality", "https://plexality.com/"],
  ["merotalk", "https://merotalk.com/"],
  ["coelia", "https://coelia.jp/tools/aisho-shindan"],
  ["boo", "https://boo.world/"],
  ["so-syncd", "https://sosyncd.com/"],
];

for (const [key, url] of targets) {
  try {
    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 25_000 });
    await page.waitForTimeout(2_000);
    const extracted = await page.evaluate(() => {
      const allLines = (document.body?.innerText || "")
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean);
      return {
        title: document.title,
        canonical:
          document.querySelector('link[rel="canonical"]')?.href ||
          window.location.href,
        headings: [...document.querySelectorAll("h1,h2,h3")]
          .map((node) => node.innerText.trim().replace(/\s+/g, " "))
          .filter(Boolean)
          .slice(0, 40),
        relevant: allLines
          .filter((line) =>
            /(price|pricing|free|paid|premium|subscription|month|year|invite|friend|share|compatib|relationship|personality|quiz|test|payment|report|result|\$|€|¥|₩)/i.test(line),
          )
          .slice(0, 160),
        bodyStart: allLines.slice(0, 60),
      };
    });
    console.log(JSON.stringify({ key, url: await page.url(), ...extracted }));
  } catch (error) {
    console.log(JSON.stringify({
      key,
      url,
      error: error instanceof Error ? error.message : String(error),
    }));
  }
}
