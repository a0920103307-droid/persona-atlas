const DEFAULT_API_BASE = "https://persona.creatorreplyai.com";
const SUPPORTED = new Set(["x", "threads", "instagram", "linkedin"]);

const elements = {
  capture: document.querySelector("#capture"),
  analyze: document.querySelector("#analyze"),
  consent: document.querySelector("#consent"),
  status: document.querySelector("#status"),
  preview: document.querySelector("#preview"),
  platform: document.querySelector("#platform"),
  name: document.querySelector("#profile-name"),
  handle: document.querySelector("#profile-handle"),
  bio: document.querySelector("#profile-bio"),
  postSummary: document.querySelector("#post-summary"),
  postSamples: document.querySelector("#post-samples"),
  apiBase: document.querySelector("#api-base"),
};

let captureData = null;
let apiBase = DEFAULT_API_BASE;

async function loadSettings() {
  const saved = await chrome.storage.local.get(["apiBase"]);
  apiBase = saved.apiBase || DEFAULT_API_BASE;
  elements.apiBase.value = apiBase;
}

function detectPlatform(hostname) {
  const host = hostname.replace(/^www\./, "");
  if (host === "x.com" || host === "twitter.com") return "x";
  if (host === "threads.com" || host === "threads.net") return "threads";
  if (host === "instagram.com") return "instagram";
  if (host === "linkedin.com" || host.endsWith(".linkedin.com")) return "linkedin";
  return null;
}

async function extractVisibleProfile() {
  const clean = (value, max = 1_200) =>
    String(value || "")
      .replace(/https?:\/\/\S+/giu, "")
      .replace(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/giu, "")
      .replace(/\s+/gu, " ")
      .trim()
      .slice(0, max);
  const platform = (() => {
    const host = location.hostname.replace(/^www\./, "");
    if (host === "x.com" || host === "twitter.com") return "x";
    if (host === "threads.com" || host === "threads.net") return "threads";
    if (host === "instagram.com") return "instagram";
    if (host === "linkedin.com" || host.endsWith(".linkedin.com")) return "linkedin";
    return null;
  })();
  if (!platform) throw new Error("Open your own X, Threads, Instagram or LinkedIn profile first.");

  const pickText = (selectors) =>
    selectors
      .map((selector) => {
        const node = document.querySelector(selector);
        return (
          node?.innerText?.trim() ||
          node?.content?.trim() ||
          node?.getAttribute?.("content")?.trim()
        );
      })
      .find(Boolean) || "";
  const meta = (name) =>
    document.querySelector(`meta[property="${name}"],meta[name="${name}"]`)?.content || "";
  const allTexts = (selectors) =>
    selectors.flatMap((selector) => [...document.querySelectorAll(selector)])
      .map((node) => clean(node.innerText || node.textContent, 1_200))
      .filter((text) => text.length >= 12);

  let displayName = "";
  let bio = "";
  let posts = [];
  if (platform === "x") {
    const metadataTitle = pickText([
      'meta[property="og:title"]',
      'meta[name="twitter:title"]',
    ]);
    const pageTitle =
      document.title.includes("(@") || !metadataTitle
        ? document.title
        : metadataTitle;
    displayName = clean(
      pageTitle
        .replace(/\s+\(@[^)]+\).*$/u, "")
        .replace(/\s+on X.*$/iu, "")
        .replace(/^X\s*(?:上的|の|의)\s*/u, "")
        .replace(/\s*[/•|]\s*X\s*$/u, ""),
      100,
    );
    bio = pickText([
      '[data-testid="UserDescription"]',
      'div[data-testid="UserProfileHeader_Items"]',
      'meta[name="description"]',
      'meta[property="og:description"]',
    ]);
    const xTextNodes = [...document.querySelectorAll('[data-testid="tweetText"]')]
      .map((node) => clean(node.innerText || node.textContent, 1_200))
      .filter((text) => text.length >= 12);
    posts = xTextNodes.length
      ? xTextNodes
      : [...document.querySelectorAll("article")]
          .map((article) => {
            const candidates = [...article.querySelectorAll('div[dir="auto"], p')]
              .map((node) => clean(node.innerText || node.textContent, 1_200))
              .filter((text) => text.length >= 12)
              .sort((left, right) => right.length - left.length);
            return candidates[0] || "";
          })
          .filter(Boolean);
  } else if (platform === "threads") {
    displayName = pickText(["main h1", "main h2", 'meta[property="og:title"]']);
    bio = meta("og:description") || pickText(["main header"]);
    posts = allTexts([
      'article [dir="auto"]',
      'article span',
      'main p',
      'main div[dir="auto"]',
    ]);
  } else if (platform === "instagram") {
    displayName = meta("og:title").split("(")[0].trim();
    bio = meta("og:description");
    posts = [
      ...new Set(
        [...document.querySelectorAll('img[alt]')]
          .map((img) => clean(img.alt, 700))
          .filter((text) => text.length >= 12),
      ),
    ];
  } else {
    displayName = pickText(["main h1", "h1"]);
    bio = pickText([
      ".text-body-medium",
      '[data-generated-suggestion-target*="summary"]',
      "#about",
    ]);
    posts = allTexts([
      '[data-urn*="urn:li:activity"] p',
      "article p",
      ".feed-shared-update-v2 p",
    ]);
  }

  const uniquePosts = [
    ...new Set(posts.map((post) => clean(post)).filter((post) => post.length >= 12)),
  ].slice(0, 15);
  const fallbackPost = clean(meta("description") || meta("og:description"));
  if (!uniquePosts.length && fallbackPost.length >= 12) uniquePosts.push(fallbackPost);
  if (!uniquePosts.length) {
    throw new Error("No visible posts were found. Open the profile/activity page and try again.");
  }

  const pathHandle = location.pathname.split("/").filter(Boolean)[0] || "";
  return {
    platform,
    profileUrl: `${location.origin}${location.pathname}`,
    handle: clean(pathHandle.replace(/^in\//, ""), 80),
    displayName: clean(displayName || meta("og:title") || pathHandle, 100),
    bio: clean(bio, 600),
    posts: uniquePosts,
    capturedAt: new Date().toISOString(),
  };
}

function renderPreview(data) {
  elements.preview.hidden = false;
  elements.platform.textContent = data.platform.toUpperCase();
  elements.name.textContent = data.displayName || data.handle || "Profile";
  elements.handle.textContent = data.handle ? `@${data.handle}` : "";
  elements.bio.textContent = data.bio || "No profile description was visible.";
  elements.postSummary.textContent = `${data.posts.length} visible posts captured for preview.`;
  elements.postSamples.replaceChildren(
    ...data.posts.slice(0, 3).map((text) => {
      const paragraph = document.createElement("p");
      paragraph.textContent = text;
      return paragraph;
    }),
  );
  elements.analyze.disabled = !elements.consent.checked;
}

async function activeTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) throw new Error("No active tab is available.");
  return tab;
}

elements.capture.addEventListener("click", async () => {
  elements.status.textContent = "";
  elements.analyze.disabled = true;
  try {
    const tab = await activeTab();
    const platform = detectPlatform(new URL(tab.url).hostname);
    if (!platform) throw new Error("Open your own X, Threads, Instagram or LinkedIn profile first.");
    const [{ result }] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: extractVisibleProfile,
    });
    captureData = result;
    renderPreview(captureData);
    elements.status.textContent = "Preview ready. Review it before consenting.";
  } catch (error) {
    captureData = null;
    elements.preview.hidden = true;
    elements.status.textContent = error.message || String(error);
  }
});

elements.consent.addEventListener("change", () => {
  elements.analyze.disabled = !captureData || !elements.consent.checked;
});

elements.apiBase.addEventListener("change", async () => {
  apiBase = elements.apiBase.value.trim().replace(/\/+$/, "");
  await chrome.storage.local.set({ apiBase });
});

elements.analyze.addEventListener("click", async () => {
  if (!captureData || !elements.consent.checked) return;
  elements.analyze.disabled = true;
  elements.status.textContent = "Sending your consented profile snapshot…";
  try {
    const response = await fetch(`${apiBase}/api/captures`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...captureData,
        consent: true,
        consentVersion: 1,
        locale: "en",
      }),
    });
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.error || `HTTP ${response.status}`);
    await chrome.tabs.create({
      url: `${payload.analysisUrl}#delete=${encodeURIComponent(payload.deleteToken)}`,
    });
    elements.status.textContent = "Persona Atlas opened in a new tab.";
  } catch (error) {
    elements.status.textContent = `Could not analyze: ${error.message || error}`;
    elements.analyze.disabled = false;
  }
});

loadSettings();
