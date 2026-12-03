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
];

for (const [key, url] of targets) {
  try {
    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 25_000 });
    await page.waitForTimeout(2_000);
    const extracted = await page.evaluate(() => {
      const text = (document.body?.innerText || "").replace(/\n{3,}/g, "\n\n");
      return {
        title: document.title,
        canonical:
          document.querySelector('link[rel="canonical"]')?.href ||
          window.location.href,
        headings: [...document.querySelectorAll("h1,h2,h3")]
          .map((node) => node.innerText.trim().replace(/\s+/g, " "))
          .filter(Boolean)
          .slice(0, 40),
        text: text.slice(0, 15_000),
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
          .slice(0, 60),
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
