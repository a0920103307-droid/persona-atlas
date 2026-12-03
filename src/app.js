import {
  ARCHETYPES,
  AXES,
  AXIS_IDS,
  FACETS,
  LIKERT_OPTIONS,
  PAIR_PREFERENCES,
  QUESTIONS,
  RELATIONSHIP_TYPES,
} from "./data.js";
import { decodeInvite, encodeInvite } from "./invite.js";
import { scoreAssessment, scoreRelationship } from "./scoring.js";
import { buildPersonaNarrative, buildRelationshipNarrative } from "./narrative.js";
import { downloadPairCard, downloadPersonaCard } from "./card.js";
import { clearAnalytics, ensureSessionId, trackEvent } from "./analytics.js";
import { createExportPayload, parseExportText } from "./data-portability.js";
import {
  consentServerInvite,
  createServerInvite,
  fetchServerInvite,
  requestAiNarrative,
  revokeServerInvite,
  sendRemoteEvent,
} from "./api.js";

const STORAGE_KEY = "persona-atlas-p0-v1";
const QUIZ_ITEMS = [...QUESTIONS, ...PAIR_PREFERENCES];

const COPY = {
  "zh-Hant": {
    brand: "人格圖鑑",
    brandSub: "PERSONA ATLAS",
    eyebrow: "以英文優先的社群人格分析",
    heroTitle: "你的社群輪廓，<br />不用再填長問卷。",
    heroIntro: "手機直接貼上 3–10 則近期貼文，或在電腦用擴充功能讀取自己的社群檔案；兩種方式都先預覽、再同意。",
    pasteCta: "貼上貼文，免安裝",
    start: "改用 5 分鐘問卷",
    resume: "繼續上次作答",
    extensionCta: "安裝瀏覽器擴充功能",
    trustOne: "手機可直貼，電腦可擷取自己的社群檔案",
    trustTwo: "不讀密碼、Cookie，也不背景爬取",
    trustThree: "AI 反思，不是心理診斷",
    sampleArchetype: "月光保管員",
    sampleTagline: "接住那些沒有說出口，卻很重要的情緒。",
    sampleNote: "01 / 先看懂節奏",
    howTitle: "一張卡，打開一場真正的對話。",
    howOneTitle: "擷取你的公開訊號",
    howOneBody: "開啟自己的社群檔案，先預覽可見貼文，再決定擴充功能能分析哪些內容。",
    howTwoTitle: "取得人格卡",
    howTwoBody: "AI 將同意後的頁面快照整理成原型、四個社群軸線與可分享的人格卡。",
    howThreeTitle: "比較互動節奏",
    howThreeBody: "雙方同意後再邀請對方，查看五個關係面向，而不是一個模糊的配對分數。",
    privacyTitle: "資料如何處理？",
    privacyBody: "社群擴充功能只讀取你主動開啟的頁面，上傳前顯示預覽並要求同意。快照在 30 天後刪除，分析完成後也可立即刪除。",
    inviteEyebrow: "你收到一張關係邀請",
    consentSee: "對方會看到：你的人格原型、四個偏好分數與五個關係面向。",
    consentNoSee: "對方不會看到：逐題答案、email、帳號、對話或裝置資料。",
    consentControl: "你之後可以停止、撤回或清除本機結果。",
    acceptInvite: "接受並開始",
    useExisting: "使用已有人格卡，查看關係",
    existingProfileNote: "你已經完成人格卡。接受後會直接使用相同結果，不需要重測。",
    declineInvite: "先不要",
    questionHint: "選最接近第一直覺的答案，不需要想得太久。",
    questionPrivacy: "題目與作答只保存在你的瀏覽器。",
    resultEyebrow: "你的本機人格卡已完成",
    resultPattern: "互動紋理",
    giftLabel: "你的自然優勢",
    watchLabel: "值得留意的盲點",
    atlasTitle: "你的私人關係圖鑑",
    atlasBody: "同一份人格結果可以連結不同的人；每段關係只保存在這台裝置。",
    viewRelationship: "查看",
    deleteRelationship: "刪除",
    deleteRelationshipConfirm: "從這台裝置刪除這段關係紀錄？原始邀請連結仍由對方持有。",
    relationshipDeleted: "已從本機關係圖鑑移除。",
    backToAtlas: "回到我的圖鑑",
    feedbackTitle: "這張圖有幫助你理解你們的互動嗎？",
    feedbackBody: "只記錄「有幫助／還沒有」，不會儲存任何自由文字。",
    feedbackYes: "有幫助",
    feedbackNo: "還沒有",
    feedbackThanks: "已記錄，謝謝。",
    aiTitle: "請 AI 再讀一次你們的互動",
    aiBody: "AI 只會收到原型、五個取整分數與關係類型，不會收到逐題答案或暱稱。失敗時固定解讀仍可使用。",
    generateAi: "產生 AI 解讀",
    aiWaiting: "正在整理一份簡短解讀…",
    aiUnavailable: "AI 目前不可用；你仍可閱讀固定關係圖。",
    aiReady: "AI 解讀已完成。",
    aiOpening: "第一印象",
    aiStrength: "自然優勢",
    aiFriction: "可能摩擦",
    aiExperiment: "可以試試",
    inviteBuilderTitle: "邀請一個人，看見你們的互動節奏。",
    inviteBuilderBody: "連結不會帶上你的逐題答案。對方會先看到邀請內容，再決定是否參與。",
    nicknameLabel: "你的顯示暱稱",
    relationshipLabel: "你們的關係",
    relationFriend: "朋友",
    relationLove: "戀愛",
    relationWork: "合作",
    createInvite: "建立安全邀請連結",
    inviteUrlLabel: "你的邀請連結",
    copy: "複製",
    shareInvite: "分享",
    revokeInvite: "撤銷伺服器邀請",
    revokeConfirm: "撤銷後，這個伺服器邀請連結會立即失效。要繼續嗎？",
    revokeSuccess: "伺服器邀請已撤銷。",
    revokeFailed: "無法撤銷這個邀請。",
    inviteExpiry: "本機版連結預設 7 天失效；正式版會加入伺服器端撤銷。",
    downloadCard: "下載人格卡",
    exportData: "匯出我的資料",
    importData: "匯入備份",
    exportSuccess: "資料檔已建立。",
    importConfirm: "匯入會取代這台裝置目前的人格與關係資料。要繼續嗎？",
    importSuccess: "備份已匯入。",
    importInvalid: "無法匯入這份備份。",
    clearAll: "清除本機資料",
    pairEyebrow: "雙方已完成，這是一張互動地圖",
    deepTitle: "解鎖你們的完整關係圖鑑",
    deepOne: "五面向的完整解釋與對話提示",
    deepTwo: "各個差異最可能出現在哪些日常情境",
    deepThree: "三個可以實際嘗試的協調實驗",
    deepFour: "下載雙人關係卡",
    oneTime: "一次購買，不是訂閱",
    paymentPending: "本機版尚未開通付款",
    downloadPair: "下載關係卡",
    footerNote: "娛樂與自我反思工具，不構成心理診斷、醫療建議或關係判決。",
    privacyLink: "隱私與資料控制",
    termsLink: "使用條款",
    defaultInviter: "一位朋友",
    defaultSelf: "你",
    someone: "一位朋友",
    inviteHeading: (name, relationship) => `${name} 想和你一起看一段${relationship}關係。`,
    inviteDescription: "這不是替你打分數，也不是判斷你們好不好。完成同一份測驗後，你們會看到一張互動地圖，說清楚哪些地方自然順、哪些地方值得先約定。",
    confidenceHigh: "四個偏好都有清楚方向。",
    confidenceMedium: "部分偏好有清楚方向，少數面向可能需要更多情境才能判斷。",
    confidenceLow: (alternate) => `你的分數接近兩種原型；另一個接近的是「${alternate}」。`,
    coreSection: "核心人格題",
    pairSection: "關係偏好",
    question: (current, total) => `第 ${current} 題，共 ${total} 題`,
    pairTagline: (type) => `這是一張${type}關係的互動地圖。高分不是「更適合」，低分也不是判決；它們是你們需要怎麼協調的線索。`,
    downloadSuccess: "分享卡已建立。",
    copySuccess: "邀請連結已複製。",
    copyFailed: "無法自動複製，請長按連結手動複製。",
    paymentUnavailable: "本機版沒有付款功能。正式開通前，不會向你收費。",
    resetConfirm: "確定要清除這台裝置上的作答與結果嗎？這不會影響別人手上的連結，但會刪除你的本機副本。",
    clearSuccess: "本機資料已清除。",
    inviteInvalid: "邀請連結無法讀取。你可以回首頁建立自己的測驗。",
    fragment: "一份本機人格卡",
    noInvite: "沒有讀到邀請資料。",
    axisSummary: (low, high, score) => `${low} ${Math.round(100 - score)} / ${high} ${Math.round(score)}`,
  },
  en: {
    brand: "PERSONA ATLAS",
    brandSub: "SOCIAL PERSONA CARDS",
    eyebrow: "ENGLISH-FIRST SOCIAL PERSONA ANALYSIS",
    heroTitle: "Your social profile,<br />not another questionnaire.",
    heroIntro: "Paste 3–10 recent posts on any phone, or let the extension capture your own profile on desktop. Either way, you review and consent first.",
    pasteCta: "Create from pasted posts",
    start: "Use the 5-minute questionnaire instead",
    resume: "Continue where I left off",
    extensionCta: "Install the browser extension",
    trustOne: "Paste on mobile or capture your own profile on desktop",
    trustTwo: "No passwords, cookies, or background scraping",
    trustThree: "AI reflection, not psychological diagnosis",
    sampleArchetype: "Moonkeeper",
    sampleTagline: "Holding the feelings that go unspoken but matter.",
    sampleNote: "01 / Read the rhythm",
    howTitle: "One card can open a real conversation.",
    howOneTitle: "Capture your public signal",
    howOneBody: "Open your own profile, review the visible posts, and approve exactly what the extension may analyze.",
    howTwoTitle: "Get your persona card",
    howTwoBody: "AI turns the approved profile snapshot into an archetype, four social axes, and a card built to share.",
    howThreeTitle: "Compare the rhythm",
    howThreeBody: "Invite someone when both sides agree, then read five relationship facets instead of one generic match score.",
    privacyTitle: "How is my data handled?",
    privacyBody: "The profile extension reads only the page you actively choose, shows a preview, and requires consent before upload. Captures expire after 30 days and can be deleted immediately after analysis.",
    inviteEyebrow: "YOU RECEIVED A RELATIONSHIP INVITE",
    consentSee: "They will see your persona archetype, four preference scores, and five relationship facets.",
    consentNoSee: "They will not see individual answers, email, accounts, chats, or device data.",
    consentControl: "You can stop, withdraw, or clear your local result later.",
    acceptInvite: "Accept and start",
    useExisting: "Use my existing persona card",
    existingProfileNote: "You already completed a persona card. Accepting will reuse the same result without retaking the test.",
    declineInvite: "Not now",
    questionHint: "Choose what feels closest to your first instinct. There is no right answer.",
    questionPrivacy: "Questions and answers stay in this browser.",
    resultEyebrow: "YOUR LOCAL PERSONA CARD IS READY",
    resultPattern: "Your pattern",
    giftLabel: "Your natural gift",
    watchLabel: "A blind spot to notice",
    atlasTitle: "Your private relationship atlas",
    atlasBody: "One persona result can connect to different people. Each relationship is stored only on this device.",
    viewRelationship: "View",
    deleteRelationship: "Delete",
    deleteRelationshipConfirm: "Remove this local relationship record? The person who shared the invite may still retain their copy.",
    relationshipDeleted: "Removed from your local relationship atlas.",
    backToAtlas: "Back to my atlas",
    feedbackTitle: "Did this map help you understand the dynamic?",
    feedbackBody: "We record only yes or not yet—never any free text.",
    feedbackYes: "Yes, helpful",
    feedbackNo: "Not yet",
    feedbackThanks: "Recorded. Thank you.",
    aiTitle: "Ask AI for one more read",
    aiBody: "AI receives only archetypes, five rounded scores, and relationship type—not individual answers or nicknames. Fixed interpretation remains available if AI fails.",
    generateAi: "Generate AI perspective",
    aiWaiting: "Writing a short perspective…",
    aiUnavailable: "AI is unavailable right now. The fixed relationship map still works.",
    aiReady: "AI perspective generated.",
    aiOpening: "First read",
    aiStrength: "Natural strength",
    aiFriction: "Likely friction",
    aiExperiment: "Try this",
    inviteBuilderTitle: "Invite one person into the rhythm between you.",
    inviteBuilderBody: "The link does not contain your individual answers. They see the invitation before deciding whether to take part.",
    nicknameLabel: "Your display nickname",
    relationshipLabel: "Your relationship",
    relationFriend: "Friends",
    relationLove: "Love",
    relationWork: "Work",
    createInvite: "Create a consent link",
    inviteUrlLabel: "Your invite link",
    copy: "Copy",
    shareInvite: "Share",
    revokeInvite: "Revoke server invite",
    revokeConfirm: "Revoking makes this server invite link unavailable immediately. Continue?",
    revokeSuccess: "Server invite revoked.",
    revokeFailed: "This invite could not be revoked.",
    inviteExpiry: "This local link expires after seven days. Production will add server-side revocation.",
    downloadCard: "Download persona card",
    exportData: "Export my data",
    importData: "Import backup",
    exportSuccess: "Your data file is ready.",
    importConfirm: "Importing will replace the current persona and relationship data on this device. Continue?",
    importSuccess: "Backup imported.",
    importInvalid: "This backup could not be imported.",
    clearAll: "Clear local data",
    pairEyebrow: "BOTH SIDES COMPLETED · HERE IS YOUR INTERACTION MAP",
    deepTitle: "Unlock the full relationship atlas",
    deepOne: "Full explanations for all five facets",
    deepTwo: "Where differences are likely to show up in daily life",
    deepThree: "Three practical coordination experiments",
    deepFour: "A downloadable relationship card",
    oneTime: "One-time purchase · not a subscription",
    paymentPending: "Payments are not enabled in this local build",
    downloadPair: "Download relationship card",
    footerNote: "A tool for reflection and conversation—not a diagnosis, medical advice, or verdict on a relationship.",
    privacyLink: "Privacy & data control",
    termsLink: "Terms of use",
    defaultInviter: "A friend",
    defaultSelf: "You",
    someone: "A friend",
    inviteHeading: (name, relationship) => `${name} wants to compare your ${relationship.toLowerCase()} relationship.`,
    inviteDescription: "This is not a score of who is better, and it is not a verdict on whether you belong together. After completing the same test, you will see an interaction map showing where things flow and what is worth agreeing on.",
    confidenceHigh: "All four preferences have a clear direction.",
    confidenceMedium: "Several preferences are clear; a few may depend on context.",
    confidenceLow: (alternate) => `Your result sits between two archetypes. The other close fit is “${alternate}”.`,
    coreSection: "Core persona questions",
    pairSection: "Relationship preferences",
    question: (current, total) => `Question ${current} of ${total}`,
    pairTagline: (type) => `An interaction map for your ${type.toLowerCase()} relationship. A high facet is not “more compatible,” and a low facet is not a verdict. Both are cues for coordination.`,
    downloadSuccess: "Your share card has been created.",
    copySuccess: "Invite link copied.",
    copyFailed: "Could not copy automatically. Press and hold to copy the link.",
    paymentUnavailable: "Payments are not enabled in this local build. Nothing will be charged.",
    resetConfirm: "Clear every answer and result stored on this device? This does not affect links held by other people, but it removes your local copy.",
    clearSuccess: "Local data cleared.",
    inviteInvalid: "This invite link could not be read. You can start your own test from the home screen.",
    fragment: "A local persona card",
    noInvite: "No invite data was found.",
    axisSummary: (low, high, score) => `${low} ${Math.round(100 - score)} / ${high} ${Math.round(score)}`,
  },
};

const screens = {
  landing: document.querySelector("#screen-landing"),
  invite: document.querySelector("#screen-invite"),
  quiz: document.querySelector("#screen-quiz"),
  result: document.querySelector("#screen-result"),
  pair: document.querySelector("#screen-pair"),
};

const elements = {
  localeToggle: document.querySelector("#locale-toggle"),
  startButton: document.querySelector("#start-button"),
  resumeButton: document.querySelector("#resume-button"),
  inviteHeading: document.querySelector("#invite-heading"),
  inviteDescription: document.querySelector("#invite-description"),
  inviteExistingNote: document.querySelector("#invite-existing-note"),
  acceptInvite: document.querySelector("#accept-invite"),
  declineInvite: document.querySelector("#decline-invite"),
  quizBack: document.querySelector("#quiz-back"),
  quizStepLabel: document.querySelector("#quiz-step-label"),
  quizSection: document.querySelector("#quiz-section"),
  progressFill: document.querySelector("#progress-fill"),
  questionNumber: document.querySelector("#question-number"),
  questionText: document.querySelector("#question-text"),
  answerOptions: document.querySelector("#answer-options"),
  resultTitle: document.querySelector("#result-title"),
  resultTagline: document.querySelector("#result-tagline"),
  confidenceNote: document.querySelector("#confidence-note"),
  resultSummary: document.querySelector("#result-summary"),
  resultGift: document.querySelector("#result-gift"),
  resultWatch: document.querySelector("#result-watch"),
  axisList: document.querySelector("#axis-list"),
  atlasHistory: document.querySelector("#atlas-history"),
  atlasList: document.querySelector("#atlas-list"),
  inviteForm: document.querySelector("#invite-form"),
  inviteName: document.querySelector("#invite-name"),
  relationshipType: document.querySelector("#relationship-type"),
  inviteOutput: document.querySelector("#invite-output"),
  inviteUrl: document.querySelector("#invite-url"),
  copyInvite: document.querySelector("#copy-invite"),
  shareInvite: document.querySelector("#share-invite"),
  revokeInvite: document.querySelector("#revoke-invite"),
  downloadPersona: document.querySelector("#download-persona"),
  exportData: document.querySelector("#export-data"),
  importData: document.querySelector("#import-data"),
  importFile: document.querySelector("#import-file"),
  resetApp: document.querySelector("#reset-app"),
  pairTitle: document.querySelector("#pair-title"),
  pairTagline: document.querySelector("#pair-tagline"),
  leftNickname: document.querySelector("#left-nickname"),
  leftArchetype: document.querySelector("#left-archetype"),
  rightNickname: document.querySelector("#right-nickname"),
  rightArchetype: document.querySelector("#right-archetype"),
  facetList: document.querySelector("#facet-list"),
  strongestLabel: document.querySelector("#strongest-label"),
  strongestCopy: document.querySelector("#strongest-copy"),
  lowestLabel: document.querySelector("#lowest-label"),
  lowestCopy: document.querySelector("#lowest-copy"),
  priorityLabel: document.querySelector("#priority-label"),
  priorityCopy: document.querySelector("#priority-copy"),
  notifyPayment: document.querySelector("#notify-payment"),
  downloadPair: document.querySelector("#download-pair"),
  backToAtlas: document.querySelector("#back-to-atlas"),
  pairReset: document.querySelector("#pair-reset"),
  pairDisclaimer: document.querySelector("#pair-disclaimer"),
  feedback: document.querySelector("#pair-feedback"),
  feedbackThanks: document.querySelector("#feedback-thanks"),
  generateAi: document.querySelector("#generate-ai"),
  aiStatus: document.querySelector("#ai-status"),
  aiOutput: document.querySelector("#ai-output"),
  qaLink: document.querySelector("#qa-link"),
  toast: document.querySelector("#toast"),
};

let toastTimer;
let state = loadState();

function defaultState() {
  return {
    locale: "en",
    answers: {},
    preferences: {},
    questionIndex: 0,
    profile: null,
    currentInvite: null,
    currentInviteToken: "",
    currentServerInviteToken: "",
    activeRelationshipRecord: null,
    activeInviteToken: "",
    relationships: [],
    serverInvites: [],
    inviteUrl: "",
    userNickname: "",
    currentScreen: "landing",
  };
}

function loadState() {
  const base = defaultState();
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null");
    if (!saved || typeof saved !== "object") return base;
    return {
      ...base,
      ...saved,
      answers: saved.answers && typeof saved.answers === "object" ? saved.answers : {},
      preferences: saved.preferences && typeof saved.preferences === "object" ? saved.preferences : {},
      relationships: Array.isArray(saved.relationships) ? saved.relationships : [],
      serverInvites: Array.isArray(saved.serverInvites) ? saved.serverInvites : [],
      currentInvite: null,
    };
  } catch {
    return base;
  }
}

function persist() {
  const snapshot = {
    locale: state.locale,
    answers: state.answers,
    preferences: state.preferences,
    questionIndex: state.questionIndex,
    profile: state.profile,
    activeInviteToken: state.activeInviteToken,
    relationships: state.relationships,
    serverInvites: state.serverInvites,
    inviteUrl: state.inviteUrl,
    userNickname: state.userNickname,
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
}

function copy() {
  return COPY[state.locale];
}

function languageKey() {
  return state.locale === "en" ? "en" : "zh";
}

function setText(node, text) {
  if (node) node.textContent = text;
}

function applyLocale() {
  document.documentElement.lang = state.locale;
  elements.localeToggle.textContent = state.locale === "en" ? "繁中" : "EN";
  for (const node of document.querySelectorAll("[data-i18n]")) {
    const key = node.dataset.i18n;
    const value = copy()[key];
    if (typeof value === "string") {
      if (key === "heroTitle") node.innerHTML = value;
      else node.textContent = value;
    }
  }
  document.querySelectorAll("#relationship-type option").forEach((option) => {
    const key = `relation${option.value[0].toUpperCase()}${option.value.slice(1)}`;
    option.textContent = copy()[key];
  });
  elements.resumeButton.hidden = !hasDraft();
}

function hasDraft() {
  return Object.keys(state.answers).length > 0 || Object.keys(state.preferences).length > 0;
}

function showScreen(name) {
  state.currentScreen = name;
  for (const [screenName, node] of Object.entries(screens)) {
    node.hidden = screenName !== name;
  }
  window.scrollTo({ top: 0, behavior: "instant" });
  if (name === "invite") renderInvite();
  if (name === "quiz") renderQuiz();
  if (name === "result") renderResult();
  if (name === "pair") renderPair();
}

function resetQuiz() {
  state.answers = {};
  state.preferences = {};
  state.questionIndex = 0;
  state.profile = null;
  state.inviteUrl = "";
  persist();
}

function startFreshQuiz(fromInvite = false) {
  const source = fromInvite ? "invite" : "home";
  resetQuiz();
  state.activeInviteToken = fromInvite ? state.currentInviteToken : "";
  persist();
  track("test_started", {
    source,
    locale: state.locale,
    hasProfile: false,
  });
  showScreen("quiz");
}

function showToast(message) {
  clearTimeout(toastTimer);
  elements.toast.textContent = message;
  elements.toast.hidden = false;
  toastTimer = setTimeout(() => {
    elements.toast.hidden = true;
  }, 3400);
}

function track(name, properties = {}) {
  try {
    const event = trackEvent(localStorage, name, properties);
    sendRemoteEvent(event, ensureSessionId(localStorage)).catch(() => {});
    return event;
  } catch {
    // Analytics must never block the product flow.
    return null;
  }
}

function trackOnce(scope, name, properties = {}) {
  try {
    const key = `persona-atlas-tracked:${scope}`;
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
    track(name, properties);
  } catch {
    // Ignore storage restrictions.
  }
}

function renderInvite() {
  const invite = state.currentInvite;
  if (!invite) {
    showScreen("landing");
    return;
  }
  const inviter = ARCHETYPES[invite.archetypeId];
  const relationship = RELATIONSHIP_TYPES[invite.relationshipType][languageKey()];
  const name = invite.nickname || copy().defaultInviter;
  setText(elements.inviteHeading, copy().inviteHeading(name, relationship));
  setText(elements.inviteDescription, copy().inviteDescription);
  elements.inviteExistingNote.hidden = !state.profile;
  setText(elements.inviteExistingNote, copy().existingProfileNote);
  const acceptLabel = elements.acceptInvite.querySelector("span");
  setText(acceptLabel, state.profile ? copy().useExisting : copy().acceptInvite);
  document.title = `${name} × ${inviter[languageKey()]}｜Persona Atlas`;
  trackOnce(`invite:${state.currentInviteToken}`, "invite_opened", {
    relationshipType: invite.relationshipType,
    locale: state.locale,
    hasProfile: Boolean(state.profile),
  });
}

function renderQuiz() {
  if (state.questionIndex >= QUIZ_ITEMS.length) {
    completeAssessment();
    return;
  }

  const item = QUIZ_ITEMS[state.questionIndex];
  const answerKey = QUESTIONS.some((question) => question.id === item.id)
    ? state.answers
    : state.preferences;
  const selected = answerKey[item.id];
  const total = QUIZ_ITEMS.length;
  const current = state.questionIndex + 1;

  setText(elements.quizStepLabel, `${current} / ${total}`);
  setText(elements.quizSection, current <= QUESTIONS.length ? copy().coreSection : copy().pairSection);
  setText(elements.questionNumber, copy().question(current, total));
  setText(elements.questionText, item[languageKey()]);
  elements.progressFill.style.width = `${(state.questionIndex / total) * 100}%`;
  elements.quizBack.disabled = state.questionIndex === 0;

  elements.answerOptions.replaceChildren();
  for (const option of LIKERT_OPTIONS) {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.value = String(option.value);
    button.classList.toggle("is-selected", selected === option.value);
    const label = document.createElement("span");
    label.textContent = option[languageKey()];
    const marker = document.createElement("span");
    marker.textContent = String(option.value);
    button.append(label, marker);
    elements.answerOptions.append(button);
  }
  elements.quizBack.setAttribute("aria-label", state.locale === "en" ? "Previous question" : "上一題");
  document.title = `${copy().question(current, total)}｜Persona Atlas`;
}

function selectAnswer(value) {
  const item = QUIZ_ITEMS[state.questionIndex];
  if (!item) return;
  const isCore = QUESTIONS.some((question) => question.id === item.id);
  if (isCore) state.answers[item.id] = value;
  else state.preferences[item.id] = value;
  persist();
  track("question_answered", {
    questionIndex: state.questionIndex,
    questionCount: QUIZ_ITEMS.length,
    locale: state.locale,
  });

  window.setTimeout(() => {
    if (state.questionIndex < QUIZ_ITEMS.length - 1) {
      state.questionIndex += 1;
      persist();
      renderQuiz();
    } else {
      completeAssessment();
    }
  }, 95);
}

function completeAssessment() {
  const scored = scoreAssessment(state.answers);
  state.profile = {
    ...scored,
    preferences: { ...state.preferences },
  };
  track("test_completed", {
    archetypeId: state.profile.archetypeId,
    confidence: state.profile.confidence,
    questionCount: QUIZ_ITEMS.length,
    locale: state.locale,
  });
  if (state.currentInvite) {
    state.activeInviteToken = state.currentInviteToken;
    state.activeRelationshipRecord = recordCurrentRelationship();
  }
  state.questionIndex = QUIZ_ITEMS.length - 1;
  persist();
  if (state.currentInvite) showScreen("pair");
  else showScreen("result");
}

function recordCurrentRelationship() {
  if (!state.currentInvite || !state.profile) return;
  const id =
    state.currentInviteToken ||
    `local-${state.currentInvite.createdAt}-${state.currentInvite.relationshipType}-${state.currentInvite.archetypeId}`;
  const record = {
    id,
    createdAt: new Date(state.currentInvite.createdAt || Date.now()).toISOString(),
    completedAt: new Date().toISOString(),
    relationshipType: state.currentInvite.relationshipType,
    selfProfile: {
      scores: state.profile.scores,
      archetypeId: state.profile.archetypeId,
      alternateArchetypeId: state.profile.alternateArchetypeId,
      confidence: state.profile.confidence,
      preferences: state.profile.preferences,
    },
    partner: {
      version: state.currentInvite.version,
      createdAt: state.currentInvite.createdAt,
      consentVersion: state.currentInvite.consentVersion,
      nickname: state.currentInvite.nickname,
      archetypeId: state.currentInvite.archetypeId,
      scores: state.currentInvite.scores,
      preferences: state.currentInvite.preferences,
    },
  };
  const existingIndex = state.relationships.findIndex((item) => item.id === id);
  if (existingIndex >= 0) state.relationships.splice(existingIndex, 1);
  state.relationships.unshift(record);
  persist();
  if (existingIndex < 0) {
    track("pair_completed", {
      relationshipType: record.relationshipType,
      facetCount: 5,
      locale: state.locale,
      source: "invite",
    });
  }
  return record;
}

function openRelationship(record) {
  if (!record || !state.profile) return;
  state.currentInvite = {
    ...record.partner,
    relationshipType: record.relationshipType,
  };
  state.currentInviteToken = record.id;
  state.activeRelationshipRecord = record;
  history.replaceState({}, "", location.pathname);
  track("relationship_viewed", {
    relationshipType: record.relationshipType,
    archetypeId: record.partner?.archetypeId,
    locale: state.locale,
    source: "atlas",
  });
  showScreen("pair");
}

function deleteRelationship(recordId) {
  if (!window.confirm(copy().deleteRelationshipConfirm)) return;
  state.relationships = state.relationships.filter((item) => item.id !== recordId);
  persist();
  track("relationship_deleted", {
    relationshipType: state.activeRelationshipRecord?.relationshipType,
    locale: state.locale,
    action: "delete",
  });
  renderAtlasHistory();
  showToast(copy().relationshipDeleted);
}

function renderAtlasHistory() {
  elements.atlasHistory.hidden = state.relationships.length === 0;
  elements.atlasList.replaceChildren();
  for (const record of state.relationships) {
    const partner = ARCHETYPES[record.partner?.archetypeId];
    if (!partner) continue;
    const row = document.createElement("article");
    row.className = "atlas-entry";

    const text = document.createElement("div");
    text.className = "atlas-entry-copy";
    const title = document.createElement("strong");
    title.textContent = `${record.partner.nickname || copy().defaultInviter} × ${copy().defaultSelf}`;
    const meta = document.createElement("span");
    const type = RELATIONSHIP_TYPES[record.relationshipType]?.[languageKey()] ?? record.relationshipType;
    meta.textContent = `${type} · ${partner[languageKey()]}`;
    text.append(title, meta);

    const view = document.createElement("button");
    view.type = "button";
    view.dataset.action = "view";
    view.dataset.id = record.id;
    view.textContent = copy().viewRelationship;

    const remove = document.createElement("button");
    remove.type = "button";
    remove.dataset.action = "delete";
    remove.dataset.id = record.id;
    remove.textContent = copy().deleteRelationship;

    row.append(text, view, remove);
    elements.atlasList.append(row);
  }
}

function createAxisRow(axis, score) {
  const axisInfo = AXES[axis];
  const labels = axisInfo[languageKey()];
  const row = document.createElement("article");
  row.className = "axis-row";

  const low = document.createElement("span");
  low.textContent = labels[0];
  const line = document.createElement("div");
  line.className = "axis-line";
  line.style.setProperty("--v", `${score}%`);
  const marker = document.createElement("i");
  line.append(marker);
  const high = document.createElement("span");
  high.textContent = labels[1];
  row.append(low, line, high);
  return row;
}

function renderResult() {
  if (!state.profile) {
    showScreen("landing");
    return;
  }
  const archetype = ARCHETYPES[state.profile.archetypeId];
  const alternate = state.profile.alternateArchetypeId
    ? ARCHETYPES[state.profile.alternateArchetypeId]
    : null;
  const narrative = buildPersonaNarrative(archetype.id, state.locale);
  setText(elements.resultTitle, archetype[languageKey()]);
  setText(elements.resultTagline, narrative.tagline);
  setText(elements.resultSummary, narrative.summary);
  setText(elements.resultGift, narrative.gift);
  setText(elements.resultWatch, narrative.watch);
  setText(
    elements.confidenceNote,
    state.profile.confidence === "high"
      ? copy().confidenceHigh
      : state.profile.confidence === "medium"
        ? copy().confidenceMedium
        : copy().confidenceLow(alternate[languageKey()]),
  );

  elements.axisList.replaceChildren(
    ...AXIS_IDS.map((axis) => createAxisRow(axis, state.profile.scores[axis])),
  );
  renderAtlasHistory();

  if (!elements.inviteName.value) {
    elements.inviteName.value =
      state.userNickname ||
      (state.locale === "en" ? "Moon" : "月亮");
  }
  document.title = `${archetype[languageKey()]}｜Persona Atlas`;
}

function createFacetRow(key, facet) {
  const row = document.createElement("article");
  row.className = "facet-row";
  const label = document.createElement("strong");
  label.textContent = FACETS[key][languageKey()];
  const track = document.createElement("div");
  track.className = "facet-track";
  const bar = document.createElement("i");
  bar.style.setProperty("--v", `${facet.score}%`);
  bar.dataset.band = facet.band;
  track.append(bar);
  const output = document.createElement("output");
  output.textContent = String(facet.score);
  row.append(label, track, output);
  return row;
}

function renderPair() {
  if (!state.currentInvite || !state.profile) {
    showScreen("landing");
    return;
  }

  const ownProfile = state.activeRelationshipRecord?.selfProfile || state.profile;
  const relationship = scoreRelationship({
    left: {
      scores: state.currentInvite.scores,
      preferences: state.currentInvite.preferences,
    },
    right: {
      scores: ownProfile.scores,
      preferences: ownProfile.preferences,
    },
    relationshipType: state.currentInvite.relationshipType,
  });
  const left = ARCHETYPES[state.currentInvite.archetypeId];
  const right = ARCHETYPES[ownProfile.archetypeId];
  const narrative = buildRelationshipNarrative({
    relationship,
    leftArchetypeId: left.id,
    rightArchetypeId: right.id,
    locale: state.locale,
  });
  const type = RELATIONSHIP_TYPES[state.currentInvite.relationshipType][languageKey()];

  setText(elements.pairTitle, narrative.headline);
  setText(elements.pairTagline, copy().pairTagline(type));
  setText(elements.leftNickname, state.currentInvite.nickname || copy().defaultInviter);
  setText(elements.leftArchetype, left[languageKey()]);
  setText(elements.rightNickname, copy().defaultSelf);
  setText(elements.rightArchetype, right[languageKey()]);

  elements.facetList.replaceChildren(
    ...Object.entries(relationship.facets).map(([key, facet]) => createFacetRow(key, facet)),
  );
  setText(elements.strongestLabel, narrative.strongestLabel);
  setText(elements.strongestCopy, narrative.strongest);
  setText(elements.lowestLabel, narrative.lowestLabel);
  setText(elements.lowestCopy, narrative.lowest);
  setText(elements.priorityLabel, narrative.priorityLabel);
  setText(elements.priorityCopy, narrative.priority);
  setText(elements.pairDisclaimer, narrative.reminder);
  setText(elements.aiStatus, "");
  elements.aiOutput.hidden = true;
  elements.aiOutput.replaceChildren();
  elements.generateAi.disabled = false;
  const feedbackGiven = Boolean(
    state.currentInviteToken &&
      sessionStorage.getItem(`persona-atlas-feedback:${state.currentInviteToken}`),
  );
  elements.feedbackThanks.hidden = !feedbackGiven;
  for (const button of elements.feedback.querySelectorAll("button[data-helpful]")) {
    button.disabled = feedbackGiven;
  }
  document.title = `${left[languageKey()]} × ${right[languageKey()]}｜Persona Atlas`;
  state.lastRelationship = relationship;
}

async function copyInvite() {
  if (!state.inviteUrl) return;
  try {
    await navigator.clipboard.writeText(state.inviteUrl);
    showToast(copy().copySuccess);
  } catch {
    elements.inviteUrl.focus();
    elements.inviteUrl.select();
    showToast(copy().copyFailed);
  }
}

function downloadFile(filename, content, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function shareInvite() {
  if (!state.inviteUrl) return;
  const text =
    state.locale === "en"
      ? "Compare the rhythm between us with this consent-first persona card."
      : "用一張以同意為前提的人格卡，看看我們的互動節奏。";
  try {
    if (navigator.share) {
      await navigator.share({
        title: "Persona Atlas",
        text,
        url: state.inviteUrl,
      });
      track("invite_shared", {
        relationshipType: elements.relationshipType.value,
        locale: state.locale,
        action: "share",
      });
      return;
    }
  } catch (error) {
    if (error?.name === "AbortError") return;
  }
  await copyInvite();
}

function clearAll() {
  if (!window.confirm(copy().resetConfirm)) return;
  localStorage.removeItem(STORAGE_KEY);
  clearAnalytics(localStorage);
  const locale = state.locale;
  state = { ...defaultState(), locale };
  history.replaceState({}, "", location.pathname);
  elements.inviteOutput.hidden = true;
  elements.inviteUrl.value = "";
  elements.inviteName.value = "";
  applyLocale();
  showScreen("landing");
  showToast(copy().clearSuccess);
}

elements.localeToggle.addEventListener("click", () => {
  state.locale = state.locale === "en" ? "zh-Hant" : "en";
  persist();
  applyLocale();
  if (state.currentScreen === "invite") renderInvite();
  if (state.currentScreen === "quiz") renderQuiz();
  if (state.currentScreen === "result") renderResult();
  if (state.currentScreen === "pair") renderPair();
});

elements.startButton.addEventListener("click", () => startFreshQuiz(false));
elements.resumeButton.addEventListener("click", () => {
  if (state.questionIndex >= QUIZ_ITEMS.length) state.questionIndex = QUIZ_ITEMS.length - 1;
  showScreen("quiz");
});
elements.acceptInvite.addEventListener("click", async () => {
  if (!state.currentInvite) return;
  if (state.currentServerInviteToken) {
    try {
      await consentServerInvite(
        state.currentServerInviteToken,
        ensureSessionId(localStorage),
      );
    } catch {
      showToast(copy().inviteInvalid);
      return;
    }
  }
  if (state.profile) {
    track("invite_accepted", {
      relationshipType: state.currentInvite.relationshipType,
      locale: state.locale,
      hasProfile: true,
    });
    state.activeRelationshipRecord = recordCurrentRelationship();
    showScreen("pair");
  } else {
    track("invite_accepted", {
      relationshipType: state.currentInvite.relationshipType,
      locale: state.locale,
      hasProfile: false,
    });
    startFreshQuiz(true);
  }
});
elements.declineInvite.addEventListener("click", () => {
  state.currentInvite = null;
  state.currentInviteToken = "";
  state.currentServerInviteToken = "";
  state.activeInviteToken = "";
  history.replaceState({}, "", location.pathname);
  showScreen("landing");
});
elements.quizBack.addEventListener("click", () => {
  if (state.questionIndex > 0) {
    state.questionIndex -= 1;
    persist();
    renderQuiz();
  }
});
elements.answerOptions.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-value]");
  if (!button) return;
  selectAnswer(Number(button.dataset.value));
});

elements.inviteForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!state.profile) return;
  const nickname = elements.inviteName.value.trim() || copy().someone;
  const relationshipType = elements.relationshipType.value;
  state.userNickname = nickname;
  const invitePayload = {
    version: 2,
    createdAt: Date.now(),
    consentVersion: 1,
    nickname,
    relationshipType,
    archetypeId: state.profile.archetypeId,
    scores: state.profile.scores,
    preferences: state.profile.preferences,
  };
  const encoded = encodeInvite(invitePayload);
  const url = new URL(location.href);
  url.search = "";
  url.hash = "";
  url.searchParams.set("invite", encoded);
  state.inviteUrl = url.toString();
  state.currentServerInviteToken = "";
  try {
    const serverInvite = await createServerInvite({
      invite: invitePayload,
      sessionId: ensureSessionId(localStorage),
    });
    state.inviteUrl = serverInvite.inviteUrl;
    state.currentServerInviteToken = serverInvite.token;
    state.serverInvites.unshift({
      token: serverInvite.token,
      manageToken: serverInvite.manageToken,
      inviteUrl: serverInvite.inviteUrl,
      expiresAt: serverInvite.expiresAt,
      relationshipType,
    });
    state.serverInvites = state.serverInvites.slice(0, 20);
  } catch {
    // Static/local mode keeps the self-contained URL fallback.
  }
  elements.inviteUrl.value = state.inviteUrl;
  elements.inviteOutput.hidden = false;
  elements.revokeInvite.hidden = !state.currentServerInviteToken;
  track("invite_created", {
    relationshipType,
    locale: state.locale,
    payloadBucket:
      encoded.length < 500 ? "under-500" : encoded.length < 1000 ? "500-1000" : "over-1000",
  });
  persist();
  elements.inviteOutput.scrollIntoView({ behavior: "smooth", block: "nearest" });
});

elements.copyInvite.addEventListener("click", copyInvite);
elements.shareInvite.addEventListener("click", shareInvite);
elements.revokeInvite.addEventListener("click", async () => {
  const record = state.serverInvites.find(
    (invite) => invite.token === state.currentServerInviteToken,
  );
  if (!record || !window.confirm(copy().revokeConfirm)) return;
  try {
    await revokeServerInvite(record.token, record.manageToken);
    state.serverInvites = state.serverInvites.filter(
      (invite) => invite.token !== record.token,
    );
    state.currentServerInviteToken = "";
    state.inviteUrl = "";
    elements.inviteUrl.value = "";
    elements.inviteOutput.hidden = true;
    elements.revokeInvite.hidden = true;
    persist();
    showToast(copy().revokeSuccess);
  } catch {
    showToast(copy().revokeFailed);
  }
});
elements.atlasList.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-id]");
  if (!button) return;
  const record = state.relationships.find((item) => item.id === button.dataset.id);
  if (!record) return;
  if (button.dataset.action === "view") openRelationship(record);
  if (button.dataset.action === "delete") deleteRelationship(record.id);
});
elements.downloadPersona.addEventListener("click", async () => {
  if (!state.profile) return;
  try {
    await downloadPersonaCard({
      nickname: state.userNickname || elements.inviteName.value.trim(),
      archetypeId: state.profile.archetypeId,
      scores: state.profile.scores,
      locale: state.locale,
    });
    track("share_card_downloaded", {
      source: "result",
      archetypeId: state.profile.archetypeId,
      locale: state.locale,
    });
    showToast(copy().downloadSuccess);
  } catch (error) {
    showToast(error instanceof Error ? error.message : String(error));
  }
});
elements.exportData.addEventListener("click", () => {
  if (!state.profile) return;
  const payload = createExportPayload({
    locale: state.locale,
    answers: state.answers,
    preferences: state.preferences,
    profile: state.profile,
    relationships: state.relationships,
  });
  downloadFile(
    "persona-atlas-my-data.json",
    JSON.stringify(payload, null, 2),
    "application/json",
  );
  track("data_exported", {
    locale: state.locale,
    action: "export",
  });
  showToast(copy().exportSuccess);
});
elements.importData.addEventListener("click", () => elements.importFile.click());
elements.importFile.addEventListener("change", async () => {
  const file = elements.importFile.files?.[0];
  if (!file) return;
  try {
    const imported = parseExportText(await file.text());
    if (!window.confirm(copy().importConfirm)) return;
    state.locale = imported.locale;
    state.answers = imported.answers;
    state.preferences = imported.preferences;
    state.profile = imported.profile;
    state.relationships = imported.relationships;
    state.questionIndex = QUIZ_ITEMS.length - 1;
    state.currentInvite = null;
    state.currentInviteToken = "";
    state.activeInviteToken = "";
    state.activeRelationshipRecord = null;
    state.inviteUrl = "";
    persist();
    applyLocale();
    showScreen("result");
    track("data_imported", {
      locale: state.locale,
      action: "import",
    });
    showToast(copy().importSuccess);
  } catch {
    showToast(copy().importInvalid);
  } finally {
    elements.importFile.value = "";
  }
});
elements.downloadPair.addEventListener("click", async () => {
  if (!state.currentInvite || !state.profile || !state.lastRelationship) return;
  const ownProfile = state.activeRelationshipRecord?.selfProfile || state.profile;
  try {
    await downloadPairCard({
      leftNickname: state.currentInvite.nickname || copy().defaultInviter,
      rightNickname: copy().defaultSelf,
      leftArchetypeId: state.currentInvite.archetypeId,
      rightArchetypeId: ownProfile.archetypeId,
      relationship: state.lastRelationship,
      relationshipType: state.currentInvite.relationshipType,
      locale: state.locale,
    });
    track("share_card_downloaded", {
      source: "pair",
      archetypeId: ownProfile.archetypeId,
      relationshipType: state.currentInvite.relationshipType,
      locale: state.locale,
    });
    showToast(copy().downloadSuccess);
  } catch (error) {
    showToast(error instanceof Error ? error.message : String(error));
  }
});
elements.notifyPayment.addEventListener("click", () => {
  track("paywall_clicked", {
    relationshipType: state.currentInvite?.relationshipType,
    locale: state.locale,
    action: "paywall",
  });
  showToast(copy().paymentUnavailable);
});
elements.generateAi.addEventListener("click", async () => {
  if (
    !state.currentInvite ||
    !state.profile ||
    !state.lastRelationship ||
    elements.generateAi.disabled
  ) {
    return;
  }
  const ownProfile = state.activeRelationshipRecord?.selfProfile || state.profile;
  elements.generateAi.disabled = true;
  elements.aiOutput.hidden = true;
  elements.aiOutput.replaceChildren();
  setText(elements.aiStatus, copy().aiWaiting);
  try {
    const result = await requestAiNarrative({
      archetypeA: state.currentInvite.archetypeId,
      archetypeB: ownProfile.archetypeId,
      relationshipType: state.currentInvite.relationshipType,
      facets: state.lastRelationship.facets,
      locale: state.locale,
      sessionId: ensureSessionId(localStorage),
    });
    const labels = {
      opening: copy().aiOpening,
      strength: copy().aiStrength,
      friction: copy().aiFriction,
      experiment: copy().aiExperiment,
    };
    elements.aiOutput.replaceChildren(
      ...Object.entries(result.narrative).map(([key, text]) => {
        const article = document.createElement("article");
        const label = document.createElement("strong");
        label.textContent = labels[key] || key;
        const paragraph = document.createElement("p");
        paragraph.textContent = text;
        article.append(label, paragraph);
        return article;
      }),
    );
    elements.aiOutput.hidden = false;
    setText(
      elements.aiStatus,
      `${copy().aiReady} ${result.source === "cache" ? "Cache" : result.model} · ${result.disclaimer}`,
    );
    track("ai_narrative_generated", {
      relationshipType: state.currentInvite.relationshipType,
      locale: state.locale,
      source: "pair",
      archetypeId: ownProfile.archetypeId,
    });
  } catch {
    setText(elements.aiStatus, copy().aiUnavailable);
  } finally {
    elements.generateAi.disabled = false;
  }
});
elements.feedback.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-helpful]");
  if (!button || button.disabled) return;
  const helpful = button.dataset.helpful === "true";
  track("pair_feedback", {
    helpful,
    relationshipType: state.currentInvite?.relationshipType,
    locale: state.locale,
  });
  if (state.currentInviteToken) {
    sessionStorage.setItem(
      `persona-atlas-feedback:${state.currentInviteToken}`,
      helpful ? "helpful" : "not-yet",
    );
  }
  for (const item of elements.feedback.querySelectorAll("button[data-helpful]")) {
    item.disabled = true;
  }
  elements.feedbackThanks.hidden = false;
});
elements.backToAtlas.addEventListener("click", () => {
  state.currentInvite = null;
  state.currentInviteToken = "";
  state.activeRelationshipRecord = null;
  history.replaceState({}, "", location.pathname);
  showScreen("result");
});
elements.resetApp.addEventListener("click", clearAll);
elements.pairReset.addEventListener("click", clearAll);

function showLoadedInvite(inviteToken) {
  const relationshipExists = state.relationships.some(
    (relationship) => relationship.id === inviteToken,
  );
  showScreen(
    state.profile && relationshipExists
      ? "pair"
      : !state.profile && state.activeInviteToken === inviteToken && hasDraft()
        ? "quiz"
        : "invite",
  );
}

async function initialise() {
  applyLocale();
  if (!["127.0.0.1", "localhost"].includes(location.hostname)) {
    elements.qaLink.hidden = true;
  }
  track("app_opened", {
    locale: state.locale,
    hasProfile: Boolean(state.profile),
    source: location.search ? "invite" : "home",
  });
  if (hasDraft()) elements.resumeButton.hidden = false;

  const params = new URL(location.href).searchParams;
  const serverInvite = params.get("inviteServer");
  if (serverInvite) {
    try {
      const response = await fetchServerInvite(serverInvite);
      state.currentInvite = response.invite;
      state.currentInviteToken = `server:${serverInvite}`;
      state.currentServerInviteToken = serverInvite;
      showLoadedInvite(state.currentInviteToken);
    } catch {
      history.replaceState({}, "", location.pathname);
      showScreen("landing");
      showToast(copy().inviteInvalid);
    }
    return;
  }

  const encodedInvite = params.get("invite");
  if (encodedInvite) {
    try {
      state.currentInvite = decodeInvite(encodedInvite);
      state.currentInviteToken = encodedInvite;
      state.currentServerInviteToken = "";
      showLoadedInvite(encodedInvite);
      return;
    } catch {
      history.replaceState({}, "", location.pathname);
      showScreen("landing");
      showToast(copy().inviteInvalid);
      return;
    }
  }

  if (state.profile) {
    showScreen("result");
    return;
  }
  showScreen("landing");
}

if ("serviceWorker" in navigator && location.protocol !== "file:") {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./service-worker.js").catch(() => {});
  });
}

initialise().catch(() => showScreen("landing"));
