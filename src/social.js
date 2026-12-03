import { ARCHETYPES, AXES, AXIS_IDS } from "./data.js";
import {
  analyzeSocialCapture,
  compareSocialPair,
  createSocialPairInvite,
  deleteSocialCapture,
  fetchSocialCapture,
  sendRemoteEvent,
} from "./api.js";
import { ensureSessionId, trackEvent } from "./analytics.js";
import { downloadPersonaCard, downloadSocialPairCard } from "./card.js";

const copy = {
  en: {
    title: (name) => `${name}'s social signal card`,
    subtitle:
      "A profile-level interpretation based only on the public or owner-visible posts you chose to capture.",
    platform: (value) => value.toUpperCase(),
    posts: (count) => `${count} posts captured`,
    expires: (date) => `Deletes after ${date}`,
    waiting: "Reading your consented profile snapshot…",
    ready: "Social persona ready.",
    error: "This snapshot could not be analyzed.",
    deleted: "Profile snapshot deleted.",
    deleteConfirm: "Delete this captured profile and analysis permanently?",
    download: "Persona card downloaded.",
    pairCreate: "Create pair invite",
    pairWaiting: "Creating a consent link…",
    pairReady: "Pair invite ready.",
    pairCopied: "Pair invite copied.",
    pairCompareWaiting: "Comparing the two consented personas…",
    pairCompareError: "The pair comparison could not be completed.",
    pairDownloaded: "Pair card downloaded.",
  },
  "zh-Hant": {
    title: (name) => `${name} 的社群訊號卡`,
    subtitle: "只根據你主動擷取並同意的公開或本人可見貼文，整理出社群表達輪廓。",
    platform: (value) => value.toUpperCase(),
    posts: (count) => `已擷取 ${count} 則貼文`,
    expires: (date) => `將於 ${date} 後刪除`,
    waiting: "正在讀取你同意的個人頁面快照…",
    ready: "社群人格卡已完成。",
    error: "這份快照目前無法分析。",
    deleted: "個人頁面快照已刪除。",
    deleteConfirm: "要永久刪除這份快照與分析嗎？",
    download: "人格卡已下載。",
    pairCreate: "建立雙人邀請",
    pairWaiting: "正在建立同意連結…",
    pairReady: "雙人邀請已建立。",
    pairCopied: "雙人邀請已複製。",
    pairCompareWaiting: "正在比對兩份已同意的社交人格…",
    pairCompareError: "目前無法完成雙人對比。",
    pairDownloaded: "雙人對比卡已下載。",
  },
};

const elements = {
  locale: document.querySelector("#social-locale"),
  loading: document.querySelector("#social-loading"),
  error: document.querySelector("#social-error"),
  ready: document.querySelector("#social-ready"),
  title: document.querySelector("#social-title"),
  subtitle: document.querySelector("#social-subtitle"),
  platform: document.querySelector("#social-platform"),
  postCount: document.querySelector("#social-post-count"),
  expiry: document.querySelector("#social-expiry"),
  analyze: document.querySelector("#analyze-social"),
  status: document.querySelector("#social-status"),
  result: document.querySelector("#social-result"),
  archetypeLabel: document.querySelector("#social-archetype-label"),
  archetype: document.querySelector("#social-archetype"),
  shareLine: document.querySelector("#social-share-line"),
  axisList: document.querySelector("#social-axis-list"),
  summary: document.querySelector("#social-summary"),
  strength: document.querySelector("#social-strength"),
  watch: document.querySelector("#social-watch"),
  love: document.querySelector("#social-love"),
  work: document.querySelector("#social-work"),
  download: document.querySelector("#download-social-card"),
  delete: document.querySelector("#delete-capture"),
  pairInvite: document.querySelector("#social-pair-invite"),
  createPair: document.querySelector("#create-pair-invite"),
  pairStatus: document.querySelector("#pair-status"),
  pairOutput: document.querySelector("#pair-invite-output"),
  pairUrl: document.querySelector("#pair-invite-url"),
  copyPair: document.querySelector("#copy-pair-invite"),
  sharePair: document.querySelector("#share-pair-invite"),
  pairResult: document.querySelector("#social-pair-result"),
  pairTitle: document.querySelector("#social-pair-title"),
  pairSummary: document.querySelector("#social-pair-summary"),
  pairAxes: document.querySelector("#social-pair-axes"),
  downloadPair: document.querySelector("#download-social-pair"),
  toast: document.querySelector("#social-toast"),
};

const search = new URL(location.href).searchParams;
const captureId = search.get("capture");
const pairToken = search.get("pair") || "";
let capture = null;
let analysis = null;
let pair = null;
let locale = localStorage.getItem("persona-atlas-language") || "en";
let deleteToken = "";

const fragment = new URLSearchParams(location.hash.replace(/^#/, ""));
const fragmentDeleteToken = fragment.get("delete");
if (fragmentDeleteToken && captureId) {
  localStorage.setItem(`persona-atlas-delete:${captureId}`, fragmentDeleteToken);
  history.replaceState({}, "", `${location.pathname}${location.search}`);
}
if (captureId) {
  deleteToken = localStorage.getItem(`persona-atlas-delete:${captureId}`) || "";
}

function language() {
  return locale === "zh-Hant" ? "zh-Hant" : "en";
}

function t() {
  return copy[language()];
}

function track(name, properties) {
  const sessionId = ensureSessionId(localStorage);
  const event = trackEvent(localStorage, name, properties);
  sendRemoteEvent(event, sessionId).catch(() => {});
}

function showToast(message) {
  elements.toast.textContent = message;
  elements.toast.hidden = false;
  setTimeout(() => {
    elements.toast.hidden = true;
  }, 2600);
}

function setState(state) {
  elements.loading.hidden = state !== "loading";
  elements.error.hidden = state !== "error";
  elements.ready.hidden = state !== "ready";
}

function renderMeta() {
  const languageCode = language();
  elements.locale.textContent = languageCode === "en" ? "繁中" : "EN";
  document.documentElement.lang = languageCode;
  if (!capture) return;
  elements.title.textContent = t().title(capture.displayName || capture.handle || "You");
  elements.subtitle.textContent = t().subtitle;
  elements.platform.textContent = t().platform(capture.platform);
  elements.postCount.textContent = t().posts(capture.postCount);
  elements.expiry.textContent = t().expires(
    new Date(capture.expiresAt).toLocaleDateString(languageCode === "en" ? "en-US" : "zh-TW"),
  );
}

function createAxisRow(axis, score) {
  const row = document.createElement("article");
  row.className = "axis-row";
  const labels = AXES[axis][language()];
  const low = document.createElement("span");
  low.textContent = labels[0];
  const line = document.createElement("div");
  line.className = "axis-line";
  line.style.setProperty("--v", `${score}%`);
  line.append(document.createElement("i"));
  const high = document.createElement("span");
  high.textContent = labels[1];
  row.append(low, line, high);
  return row;
}

function renderAnalysis() {
  if (!analysis) return;
  const archetype = ARCHETYPES[analysis.archetypeId];
  const languageCode = language();
  elements.archetypeLabel.textContent = "SOCIAL SIGNAL ARCHETYPE";
  elements.archetype.textContent = archetype[languageCode];
  elements.shareLine.textContent = analysis.narrative.shareLine;
  elements.axisList.replaceChildren(
    ...AXIS_IDS.map((axis) => createAxisRow(axis, analysis.scores[axis])),
  );
  elements.summary.textContent = analysis.narrative.summary;
  elements.strength.textContent = analysis.narrative.strength;
  elements.watch.textContent = analysis.narrative.watch;
  elements.love.textContent = analysis.narrative.love;
  elements.work.textContent = analysis.narrative.work;
  elements.result.hidden = false;
  elements.pairInvite.hidden = false;
  setTextLabels();
}

function pairCopy(band) {
  const languageCode = language();
  const copyByBand = {
    aligned: {
      en: "Similar operating signals. The shorthand comes easily; the blind spots can rhyme too.",
      "zh-Hant": "你們的訊號相近，默契通常來得快，但盲點也可能彼此呼應。",
    },
    complementary: {
      en: "Different edges that can balance each other. Name the rhythm before assuming it.",
      "zh-Hant": "不同的邊緣可以互補，但先把節奏說清楚，別急著假設對方懂。",
    },
    contrast: {
      en: "Different operating systems. Clear expectations will matter more than guessing.",
      "zh-Hant": "你們的運作方式差異較大，清楚說明期待比互相猜測更重要。",
    },
  };
  return copyByBand[band]?.[languageCode] || copyByBand.complementary[languageCode];
}

function renderPair() {
  if (!pair) return;
  const languageCode = language();
  elements.pairTitle.textContent = `${pair.owner.displayName || "You"} × ${pair.friend.displayName || "Friend"}`;
  elements.pairSummary.textContent = pairCopy(pair.band);
  elements.pairAxes.replaceChildren(
    ...pair.axes.map((axis) => {
      const row = document.createElement("article");
      row.className = "pair-axis-row";
      const labels = AXES[axis.key][languageCode];
      const low = document.createElement("span");
      low.textContent = labels[0];
      const line = document.createElement("div");
      line.className = "pair-axis-line";
      const ownerMarker = document.createElement("i");
      ownerMarker.style.left = `${axis.ownerScore}%`;
      ownerMarker.title = `${pair.owner.displayName || "You"}: ${axis.ownerScore}`;
      const friendMarker = document.createElement("b");
      friendMarker.style.left = `${axis.friendScore}%`;
      friendMarker.title = `${pair.friend.displayName || "Friend"}: ${axis.friendScore}`;
      line.append(ownerMarker, friendMarker);
      const high = document.createElement("span");
      high.textContent = labels[1];
      const meta = document.createElement("small");
      meta.className = "pair-axis-meta";
      meta.textContent =
        languageCode === "en"
          ? `${axis.band} · ${axis.gap} point gap`
          : `${axis.band === "aligned" ? "接近" : axis.band === "complementary" ? "互補" : "差異明顯"} · 差距 ${axis.gap} 分`;
      row.append(low, line, high, meta);
      return row;
    }),
  );
  elements.pairResult.hidden = false;
  elements.downloadPair.hidden = false;
}

async function comparePairIfInvited() {
  if (!pairToken || !analysis) return;
  elements.pairStatus.textContent = t().pairCompareWaiting;
  try {
    const result = await compareSocialPair(
      pairToken,
      captureId,
      ensureSessionId(localStorage),
    );
    pair = result.pair;
    renderPair();
    elements.pairInvite.hidden = true;
    track("social_pair_completed", {
      locale: language(),
      source: "pair",
    });
  } catch {
    elements.pairStatus.textContent = t().pairCompareError;
  }
}

function setTextLabels() {
  const languageCode = language();
  document.querySelectorAll(".social-narrative article span")[0].textContent =
    languageCode === "en" ? "THE READ" : "整體解讀";
  document.querySelectorAll(".social-narrative article span")[1].textContent =
    languageCode === "en" ? "NATURAL EDGE" : "自然優勢";
  document.querySelectorAll(".social-narrative article span")[2].textContent =
    languageCode === "en" ? "WATCH FOR" : "值得留意";
  document.querySelectorAll(".social-narrative article span")[3].textContent =
    languageCode === "en" ? "IN LOVE" : "戀愛互動";
  document.querySelectorAll(".social-narrative article span")[4].textContent =
    languageCode === "en" ? "AT WORK" : "工作互動";
}

async function initialise() {
  if (!captureId) {
    setState("error");
    return;
  }
  try {
    const result = await fetchSocialCapture(captureId);
    capture = { ...result.capture, expiresAt: result.expiresAt };
    setState("ready");
    renderMeta();
    track("social_capture_opened", {
      locale: language(),
      source: "invite",
    });
  } catch {
    setState("error");
  }
}

elements.locale.addEventListener("click", () => {
  locale = language() === "en" ? "zh-Hant" : "en";
  localStorage.setItem("persona-atlas-language", locale);
  renderMeta();
  if (analysis) renderAnalysis();
  if (pair) renderPair();
});

elements.analyze.addEventListener("click", async () => {
  if (!capture) return;
  elements.analyze.disabled = true;
  elements.status.textContent = t().waiting;
  try {
    const result = await analyzeSocialCapture(captureId, ensureSessionId(localStorage));
    analysis = result.analysis;
    elements.status.textContent = t().ready;
    renderAnalysis();
    await comparePairIfInvited();
    track("social_persona_generated", {
      locale: language(),
      source: "result",
      archetypeId: analysis.archetypeId,
      confidence: analysis.confidence,
    });
  } catch {
    elements.status.textContent = t().error;
  } finally {
    elements.analyze.disabled = false;
  }
});

elements.createPair.addEventListener("click", async () => {
  if (!analysis) return;
  elements.createPair.disabled = true;
  elements.pairStatus.textContent = t().pairWaiting;
  try {
    const result = await createSocialPairInvite(
      captureId,
      ensureSessionId(localStorage),
    );
    elements.pairUrl.value = result.inviteUrl;
    elements.pairOutput.hidden = false;
    elements.pairStatus.textContent = t().pairReady;
    track("social_pair_invite_created", {
      locale: language(),
      source: "result",
      archetypeId: analysis.archetypeId,
    });
  } catch {
    elements.pairStatus.textContent = t().pairCompareError;
    elements.createPair.disabled = false;
  }
});

elements.copyPair.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(elements.pairUrl.value);
    showToast(t().pairCopied);
  } catch {
    elements.pairUrl.select();
    showToast(t().pairCopied);
  }
});

elements.sharePair.addEventListener("click", async () => {
  const url = elements.pairUrl.value;
  if (!url) return;
  try {
    if (navigator.share) {
      await navigator.share({
        title: "Persona Atlas pair comparison",
        text: "Compare our social rhythm with a consent-based pair card.",
        url,
      });
    } else {
      await navigator.clipboard.writeText(url);
      showToast(t().pairCopied);
    }
  } catch {
    elements.pairUrl.select();
  }
});

elements.download.addEventListener("click", async () => {
  if (!analysis) return;
  try {
    await downloadPersonaCard({
      nickname: analysis.displayName || analysis.handle,
      archetypeId: analysis.archetypeId,
      scores: analysis.scores,
      locale: language(),
    });
    showToast(t().download);
  } catch {
    showToast(t().error);
  }
});

elements.downloadPair.addEventListener("click", async () => {
  if (!pair) return;
  try {
    await downloadSocialPairCard({ pair, locale: language() });
    track("social_pair_card_downloaded", {
      locale: language(),
      source: "pair",
    });
    showToast(t().pairDownloaded);
  } catch {
    showToast(t().error);
  }
});

elements.delete.addEventListener("click", async () => {
  if (!capture || !deleteToken || !window.confirm(t().deleteConfirm)) return;
  try {
    await deleteSocialCapture(captureId, deleteToken);
    localStorage.removeItem(`persona-atlas-delete:${captureId}`);
    showToast(t().deleted);
    document.querySelector("#social-result").hidden = true;
    setState("error");
  } catch {
    showToast(t().error);
  }
});

initialise();
