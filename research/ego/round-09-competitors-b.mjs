const SPACE_ID = 1;
const entry = (await listTaskSpaces()).find((space) => space.id === SPACE_ID);
const task = entry?.ownership === "agentDelegatedToUser"
  ? await takeOverTaskSpace(SPACE_ID)
  : await taskSpace(SPACE_ID);
const page = (await task.pages())[0];

const targets = [
  ["firstvibe", "https://firstvibe.app/ai-compatibility-test"],
  ["friendrank", "https://friendrank.app/friend-test"],
  ["vivatok", "https://vivatok.com/"],
  ["wabi-circle", "https://www.wabiro.com/circle"],
  ["tarock", "https://tarock.me/"],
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
            /(price|pricing|free|paid|premium|subscription|month|year|invite|friend|share|anonymous|anonym|compatib|relationship|personality|quiz|test|payment|report|result|\$|€|¥|₩)/i.test(line),
          )
          .slice(0, 140),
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
