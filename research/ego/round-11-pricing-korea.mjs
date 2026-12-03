const SPACE_ID = 1;
const entry = (await listTaskSpaces()).find((space) => space.id === SPACE_ID);
const task = entry?.ownership === "agentDelegatedToUser"
  ? await takeOverTaskSpace(SPACE_ID)
  : await taskSpace(SPACE_ID);
const page = (await task.pages())[0];

const targets = [
  ["16p-premium", "https://www.16personalities.com/premium"],
  ["syro-pricing", "https://syropersonality.com/pricing"],
  ["truity-enneagram", "https://www.truity.com/test/enneagram-personality-test"],
  ["venn-kr", "https://apps.apple.com/kr/app/venn-ai-%EA%B6%81%ED%95%A9-%EB%A7%A4%EC%B9%AD/id6774343034"],
  ["quirk-kr", "https://apps.apple.com/kr/app/quirk-%EC%84%B1%EA%B2%A9%EC%9C%A0%ED%98%95-%EA%B2%80%EC%82%AC-%EA%B6%81%ED%95%A9/id6783502435"],
  ["tarock-pricing", "https://tarock.me/pricing"],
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
          .slice(0, 35),
        relevant: allLines
          .filter((line) =>
            /(price|pricing|free|paid|premium|subscription|month|year|weekly|daily|invite|friend|share|compatib|relationship|personality|quiz|test|payment|purchase|voucher|report|result|\$|€|¥|₩)/i.test(line),
          )
          .slice(0, 200),
        bodyStart: allLines.slice(0, 80),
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
