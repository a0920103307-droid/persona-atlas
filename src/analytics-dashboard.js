import {
  clearAnalytics,
  eventsToCsv,
  readEvents,
  summarizeEvents,
} from "./analytics.js";

const summaryGrid = document.querySelector("#summary-grid");
const funnel = document.querySelector("#funnel");
const rows = document.querySelector("#event-rows");
const status = document.querySelector("#status");

const FUNNEL_LABELS = {
  appOpened: "開啟產品",
  testStarted: "開始測驗",
  testCompleted: "完成測驗",
  inviteCreated: "建立邀請",
  inviteOpened: "邀請被打開",
  inviteAccepted: "接受邀請",
  pairCompleted: "完成雙人圖",
  paywallClicked: "點擊付費資訊",
};

function showStatus(message) {
  status.textContent = message;
  status.classList.add("visible");
  setTimeout(() => status.classList.remove("visible"), 2200);
}

function renderSummary(summary) {
  summaryGrid.replaceChildren();
  const cards = [
    ["事件數", summary.totalEvents],
    ["匿名工作階段", summary.uniqueSessions],
    ["完成 → 邀請", `${Math.round(summary.rates.completeToInvite * 100)}%`],
    ["接受 → 雙人圖", `${Math.round(summary.rates.acceptToPair * 100)}%`],
  ];
  for (const [label, value] of cards) {
    const card = document.createElement("article");
    card.className = "summary-card";
    const name = document.createElement("span");
    name.textContent = label;
    const metric = document.createElement("strong");
    metric.textContent = String(value);
    card.append(name, metric);
    summaryGrid.append(card);
  }
}

function renderFunnel(summary) {
  funnel.replaceChildren();
  const maximum = Math.max(1, ...Object.values(summary.funnel));
  for (const [key, label] of Object.entries(FUNNEL_LABELS)) {
    const value = summary.funnel[key] ?? 0;
    const row = document.createElement("div");
    row.className = "funnel-row";
    const name = document.createElement("span");
    name.textContent = label;
    const track = document.createElement("div");
    track.className = "funnel-bar";
    const bar = document.createElement("i");
    bar.style.setProperty("--v", `${(value / maximum) * 100}%`);
    track.append(bar);
    const output = document.createElement("output");
    output.textContent = String(value);
    row.append(name, track, output);
    funnel.append(row);
  }
}

function renderEvents(events) {
  rows.replaceChildren();
  const recent = [...events].reverse().slice(0, 300);
  for (const event of recent) {
    const row = document.createElement("tr");
    const time = document.createElement("td");
    time.textContent = new Date(event.at).toLocaleString();
    const session = document.createElement("td");
    session.textContent = event.sessionId.slice(0, 8);
    const name = document.createElement("td");
    name.textContent = event.name;
    const properties = document.createElement("td");
    const code = document.createElement("code");
    code.textContent = JSON.stringify(event.properties);
    properties.append(code);
    row.append(time, session, name, properties);
    rows.append(row);
  }
}

function render() {
  const events = readEvents(localStorage);
  const summary = summarizeEvents(events);
  renderSummary(summary);
  renderFunnel(summary);
  renderEvents(events);
}

function download(filename, content, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

document.querySelector("#refresh").addEventListener("click", () => {
  render();
  showStatus("已重新整理。");
});
document.querySelector("#export-json").addEventListener("click", () => {
  download(
    "persona-atlas-events.json",
    JSON.stringify(readEvents(localStorage), null, 2),
    "application/json",
  );
  showStatus("已匯出 JSON。");
});
document.querySelector("#export-csv").addEventListener("click", () => {
  download(
    "persona-atlas-events.csv",
    eventsToCsv(readEvents(localStorage)),
    "text/csv;charset=utf-8",
  );
  showStatus("已匯出 CSV。");
});
document.querySelector("#clear").addEventListener("click", () => {
  if (!window.confirm("清除這台裝置的全部本機 QA 事件？")) return;
  clearAnalytics(localStorage);
  render();
  showStatus("本機事件已清除。");
});

render();
