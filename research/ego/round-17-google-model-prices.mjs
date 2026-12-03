const SPACE_ID = 1;
const entry = (await listTaskSpaces()).find((space) => space.id === SPACE_ID);
const task = entry?.ownership === "agentDelegatedToUser"
  ? await takeOverTaskSpace(SPACE_ID)
  : await taskSpace(SPACE_ID);
const page = (await task.pages())[0];

await page.goto("https://ai.google.dev/gemini-api/docs/pricing?hl=en", {
  waitUntil: "domcontentloaded",
  timeout: 30_000,
});
await page.waitForTimeout(3_000);

const result = await page.evaluate(() => {
  const lines = (document.body?.innerText || "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  const needles = [
    "Gemini 4 Carbon",
    "Gemini 4 Neon",
    "Gemini 4 Hydrogen",
    "Gemini 3.8 Flash",
    "Gemini 3.5 Flash-Lite",
    "Gemini 3.1 Flash-Lite",
  ];
  return needles.map((needle) => {
    const indexes = [];
    lines.forEach((line, index) => {
      if (line.includes(needle)) indexes.push(index);
    });
    const index = indexes.find((i) => i > 100) ?? indexes[0] ?? -1;
    return {
      needle,
      index,
      sample:
        index >= 0
          ? lines.slice(Math.max(0, index - 3), Math.min(lines.length, index + 28))
          : [],
    };
  });
});

console.log(JSON.stringify({ taskSpaceId: task.spaceId, result }, null, 2));
