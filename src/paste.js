import { createSocialCapture, fetchSocialPair, sendRemoteEvent } from "./api.js";
import { ensureSessionId, trackEvent } from "./analytics.js";

const MAX_POSTS = 10;
const MIN_POSTS = 3;
const params = new URLSearchParams(location.search);
const pairToken = params.get("pair") || "";
const sessionId = ensureSessionId(localStorage);

const elements = {
  form: document.querySelector("#paste-form"),
  name: document.querySelector("#paste-name"),
  handle: document.querySelector("#paste-handle"),
  platform: document.querySelector("#paste-platform"),
  bio: document.querySelector("#paste-bio"),
  posts: document.querySelector("#post-fields"),
  addPost: document.querySelector("#add-post"),
  consent: document.querySelector("#paste-consent"),
  submit: document.querySelector("#paste-submit"),
  status: document.querySelector("#paste-status"),
  pairContext: document.querySelector("#pair-context"),
  pairTitle: document.querySelector("#pair-context-title"),
  pairBody: document.querySelector("#pair-context-body"),
};

let started = false;

function track(name, properties) {
  const event = trackEvent(localStorage, name, properties);
  sendRemoteEvent(event, sessionId).catch(() => {});
}

function markStarted() {
  if (started) return;
  started = true;
  track("web_paste_started", { locale: "en", source: "home" });
}

function addPost(value = "") {
  const current = elements.posts.querySelectorAll(".post-field").length;
  if (current >= MAX_POSTS) return;
  const wrapper = document.createElement("div");
  wrapper.className = "post-field";
  const textarea = document.createElement("textarea");
  textarea.rows = 4;
  textarea.maxLength = 1200;
  textarea.placeholder = `Post ${current + 1}`;
  textarea.value = value;
  textarea.addEventListener("input", markStarted);
  const remove = document.createElement("button");
  remove.className = "remove-post";
  remove.type = "button";
  remove.setAttribute("aria-label", `Remove post ${current + 1}`);
  remove.textContent = "×";
  remove.addEventListener("click", () => {
    if (elements.posts.querySelectorAll(".post-field").length <= MIN_POSTS) return;
    wrapper.remove();
    updateAddButton();
  });
  wrapper.append(textarea, remove);
  elements.posts.append(wrapper);
  updateAddButton();
}

function updateAddButton() {
  const count = elements.posts.querySelectorAll(".post-field").length;
  elements.addPost.disabled = count >= MAX_POSTS;
  elements.addPost.textContent =
    count >= MAX_POSTS ? "10 post limit reached" : "+ Add another post";
}

function collectPosts() {
  return [...elements.posts.querySelectorAll("textarea")]
    .map((textarea) => textarea.value.trim())
    .filter(Boolean)
    .slice(0, MAX_POSTS);
}

async function loadPairContext() {
  if (!pairToken) return;
  try {
    const data = await fetchSocialPair(pairToken);
    const owner = data.pair.owner;
    elements.pairContext.hidden = false;
    elements.pairTitle.textContent = `Compare your rhythm with ${owner.displayName || owner.handle || "your friend"}.`;
    elements.pairBody.textContent =
      "Your friend already created a consent-based persona card. Add yours to reveal the pair comparison.";
  } catch {
    elements.pairContext.hidden = false;
    elements.pairTitle.textContent = "This pair invite is unavailable.";
    elements.pairBody.textContent =
      "You can still create your own persona card, but the pair comparison cannot be completed.";
  }
}

for (let index = 0; index < MIN_POSTS; index += 1) addPost();
loadPairContext();

elements.addPost.addEventListener("click", () => {
  markStarted();
  addPost();
});

elements.form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!elements.consent.checked) return;
  const posts = collectPosts();
  if (posts.length < MIN_POSTS) {
    elements.status.textContent = "Add at least three recent posts.";
    return;
  }

  elements.submit.disabled = true;
  elements.status.textContent = "Preparing your consented snapshot…";
  try {
    const bio = elements.bio.value.trim();
    const payload = await createSocialCapture({
      platform: elements.platform.value,
      profileUrl: `${location.origin}/paste.html`,
      webPaste: true,
      handle: elements.handle.value.trim(),
      displayName: elements.name.value.trim(),
      posts: bio ? [`Profile bio: ${bio}`, ...posts] : posts,
      consent: true,
      consentVersion: 1,
      locale: "en",
    });

    track("web_paste_submitted", {
      locale: "en",
      source: pairToken ? "pair" : "home",
    });

    const destination = new URL(payload.analysisUrl, location.href);
    if (pairToken) destination.searchParams.set("pair", pairToken);
    destination.hash = `delete=${encodeURIComponent(payload.deleteToken)}`;
    elements.status.textContent = "Snapshot created. Opening your result…";
    location.href = destination.toString();
  } catch (error) {
    elements.status.textContent =
      error.message === "posts_required"
        ? "Add at least three posts with enough text to analyze."
        : "Could not create the capture. Try again with shorter text.";
    elements.submit.disabled = false;
  }
});
