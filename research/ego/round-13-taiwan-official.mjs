const SPACE_ID = 1;
const entry = (await listTaskSpaces()).find((space) => space.id === SPACE_ID);
const task = entry?.ownership === "agentDelegatedToUser"
  ? await takeOverTaskSpace(SPACE_ID)
  : await taskSpace(SPACE_ID);
const page = (await task.pages())[0];

const targets = [
  ["typecard", "https://typecard.net/"],
  ["mbt1", "https://mbt1.org/"],
  ["lbti-pricing", "https://lbtitest.com/pricing?lang=zh-TW"],
  ["made-studio-tests", "https://madestudio.com.tw/zh/tests/"],
  ["rikaido-tw", "https://rikaidome.com/zh/"],
  ["types-tw", "https://types.tw/"],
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
          .slice(0, 45),
        relevant: allLines
          .filter((line) =>
            /(價格|定價|免費|付費|訂閱|月|年|朋友|好友|分享|匿名|關係|人格|測驗|測試|報告|結果|NT\$|US\$|\$)/i.test(line),
          )
          .slice(0, 180),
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
