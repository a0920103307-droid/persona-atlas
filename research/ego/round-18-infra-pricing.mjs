const SPACE_ID = 1;
const entry = (await listTaskSpaces()).find((space) => space.id === SPACE_ID);
const task = entry?.ownership === "agentDelegatedToUser"
  ? await takeOverTaskSpace(SPACE_ID)
  : await taskSpace(SPACE_ID);
const page = (await task.pages())[0];

const targets = [
  ["cloudflare-workers", "https://developers.cloudflare.com/workers/platform/pricing/"],
  ["cloudflare-d1", "https://developers.cloudflare.com/d1/platform/pricing/"],
  ["cloudflare-r2", "https://developers.cloudflare.com/r2/pricing/"],
  ["neon", "https://neon.com/pricing"],
  ["supabase", "https://supabase.com/pricing"],
  ["vercel", "https://vercel.com/pricing"],
];

for (const [key, url] of targets) {
  try {
    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 30_000 });
    await page.waitForTimeout(2_000);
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
          .slice(0, 45),
        relevant: allLines
          .filter((line) =>
            /(\$|USD|free|paid|pro|month|year|request|million|GB|storage|egress|bandwidth|seat|usage)/i.test(line),
          )
          .slice(0, 180),
        bodyStart: allLines.slice(0, 70),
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
