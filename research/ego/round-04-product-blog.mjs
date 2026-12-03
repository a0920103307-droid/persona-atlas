const SPACE_ID = 1;
const entry = (await listTaskSpaces()).find((space) => space.id === SPACE_ID);
const task = !entry
  ? await taskSpace("AI 人際關係人格圖鑑｜參考產品證據")
  : entry.ownership === "user"
    ? await claimTaskSpace(SPACE_ID)
    : entry.ownership === "agentDelegatedToUser"
      ? await takeOverTaskSpace(SPACE_ID)
      : await taskSpace(SPACE_ID);
const page =
  (await task.pages())[0] ??
  (await task.adopt((await task.tabs())[0].page));

const targets = [
  {
    key: "product",
    url: "https://twitter.wordware.ai/",
    candidates: ["main", "body"],
  },
  {
    key: "case_study",
    url: "https://blog.wordware.ai/twitter-roast-ai-with-llm-orchestration",
    candidates: ["article", "main", "body"],
  },
];

const results = [];
for (const target of targets) {
  await page.goto(target.url, {
    waitUntil: "domcontentloaded",
    timeout: 45_000,
  });
  await page.waitForLoadState("networkidle", { timeout: 15_000 }).catch(() => {});
  await page.waitForTimeout(2_000);
  const extracted = await page.evaluate(({ candidates }) => {
    const pick = candidates
      .map((selector) => document.querySelector(selector))
      .find((node) => node && node.innerText && node.innerText.trim().length > 200);
    const text = (pick || document.body)?.innerText || "";
    return {
      title: document.title,
      canonical:
        document.querySelector('link[rel="canonical"]')?.href ||
        window.location.href,
      headings: [...document.querySelectorAll("h1,h2,h3")]
        .map((node) => node.innerText.trim())
        .filter(Boolean)
        .slice(0, 80),
      visibleControls: [...document.querySelectorAll("button,input,select,textarea")]
        .map((node) => ({
          tag: node.tagName,
          type: node.getAttribute("type"),
          text: (node.innerText || node.getAttribute("placeholder") || node.value || "")
            .trim()
            .replace(/\s+/g, " ")
            .slice(0, 160),
          disabled: node.disabled,
        }))
        .slice(0, 100),
      text: text.replace(/\n{3,}/g, "\n\n").slice(0, 40_000),
    };
  }, { candidates: target.candidates });
  results.push({ key: target.key, url: await page.url(), ...extracted });
}

console.log(JSON.stringify({
  taskSpaceId: task.spaceId,
  page: page.label,
  results,
}, null, 2));
