import { ARCHETYPES, AXES, FACETS } from "./data.js";

const COLORS = {
  ink: "#17221f",
  paper: "#f6f1e6",
  coral: "#ed6a5a",
  teal: "#3b8274",
  yellow: "#f4c95d",
  sky: "#8fc8d8",
  white: "#fffaf0",
};

function roundedRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
  ctx.closePath();
}

function wrapText(ctx, text, maxWidth) {
  if (/\s/.test(text) && /[A-Za-z]/.test(text)) {
    const words = text.trim().split(/\s+/);
    const lines = [];
    let line = "";
    for (const word of words) {
      const candidate = line ? `${line} ${word}` : word;
      if (ctx.measureText(candidate).width > maxWidth && line) {
        lines.push(line);
        line = word;
      } else {
        line = candidate;
      }
    }
    if (line) lines.push(line);
    return lines;
  }

  const characters = Array.from(text);
  const lines = [];
  let line = "";
  for (const character of characters) {
    const candidate = line + character;
    if (ctx.measureText(candidate).width > maxWidth && line) {
      lines.push(line);
      line = character;
    } else {
      line = candidate;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawWrapped(ctx, text, x, y, maxWidth, lineHeight, maxLines = 6) {
  const lines = wrapText(ctx, text, maxWidth).slice(0, maxLines);
  lines.forEach((line, index) => {
    ctx.fillText(line, x, y + index * lineHeight);
  });
  return y + lines.length * lineHeight;
}

function drawBackdrop(ctx, width, height, accent) {
  const background = ctx.createLinearGradient(0, 0, width, height);
  background.addColorStop(0, COLORS.paper);
  background.addColorStop(0.58, "#f3ead9");
  background.addColorStop(1, "#e3eee8");
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = accent;
  ctx.globalAlpha = 0.17;
  ctx.beginPath();
  ctx.arc(width * 0.93, height * 0.08, width * 0.28, 0, Math.PI * 2);
  ctx.fill();

  ctx.globalAlpha = 0.11;
  ctx.fillStyle = COLORS.ink;
  for (let index = 0; index < 5; index += 1) {
    ctx.beginPath();
    ctx.arc(80 + index * 54, height - 90, 8 + index * 9, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawBrand(ctx, width, locale) {
  ctx.fillStyle = COLORS.ink;
  ctx.font = "700 28px Arial, sans-serif";
  ctx.letterSpacing = "4px";
  ctx.fillText(locale === "en" ? "PERSONA ATLAS" : "人格圖鑑", 72, 84);
  ctx.font = "400 20px Arial, sans-serif";
  ctx.letterSpacing = "1px";
  ctx.fillStyle = "rgba(23,34,31,.66)";
  ctx.fillText(
    locale === "en" ? "A consent-first relationship map" : "以同意為前提的關係圖鑑",
    72,
    118,
  );
}

function drawAxisBar(ctx, x, y, width, axis, score, locale) {
  const axisInfo = AXES[axis];
  const language = locale === "en" ? "en" : "zh";
  const low = axisInfo[language][0];
  const high = axisInfo[language][1];
  ctx.fillStyle = COLORS.ink;
  ctx.font = "600 21px Arial, sans-serif";
  ctx.fillText(low, x, y);
  ctx.textAlign = "right";
  ctx.fillText(high, x + width, y);
  ctx.textAlign = "left";

  roundedRect(ctx, x, y + 16, width, 15, 8);
  ctx.fillStyle = "rgba(23,34,31,.11)";
  ctx.fill();

  const markerX = x + (width * score) / 100;
  ctx.fillStyle = score >= 50 ? COLORS.teal : COLORS.coral;
  ctx.beginPath();
  ctx.arc(markerX, y + 23.5, 11, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "rgba(23,34,31,.65)";
  ctx.font = "400 18px Arial, sans-serif";
  ctx.fillText(`${Math.round(score)} / 100`, x, y + 58);
}

function createCanvas(width, height) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function saveCanvas(canvas, filename) {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error("Could not create card image."));
        return;
      }
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = filename;
      anchor.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      resolve();
    }, "image/png");
  });
}

export function downloadPersonaCard({ nickname, archetypeId, scores, locale = "zh-Hant" }) {
  const archetype = ARCHETYPES[archetypeId];
  const language = locale === "en" ? "en" : "zh";
  const nameField = locale === "en" ? "en" : "zh";
  const copySuffix = locale === "en" ? "En" : "Zh";
  const width = 1080;
  const height = 1350;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext("2d");

  drawBackdrop(ctx, width, height, COLORS.coral);
  drawBrand(ctx, width, locale);

  ctx.fillStyle = "rgba(23,34,31,.72)";
  ctx.font = "500 22px Arial, sans-serif";
  ctx.fillText(nickname || (locale === "en" ? "MY PERSONA" : "我的角色"), 72, 212);

  ctx.fillStyle = COLORS.ink;
  ctx.font = `700 ${language === "zh" ? "92px" : "78px"} Georgia, "Noto Serif TC", serif`;
  ctx.fillText(archetype[nameField], 72, 316);

  ctx.fillStyle = COLORS.teal;
  ctx.font = "500 30px Arial, sans-serif";
  drawWrapped(ctx, archetype[`tagline${copySuffix}`], 72, 372, 850, 43, 3);

  roundedRect(ctx, 72, 505, 936, 310, 30);
  ctx.fillStyle = COLORS.white;
  ctx.fill();
  ctx.fillStyle = COLORS.ink;
  ctx.font = "600 24px Arial, sans-serif";
  ctx.fillText(locale === "en" ? "YOUR PATTERN" : "你的互動紋理", 112, 555);
  ctx.font = "400 27px Arial, sans-serif";
  drawWrapped(ctx, archetype[`summary${copySuffix}`], 112, 607, 850, 37, 5);

  const axisOrder = ["energy", "attention", "decision", "rhythm"];
  axisOrder.forEach((axis, index) => {
    drawAxisBar(ctx, 84, 885 + index * 90, 900, axis, scores[axis], locale);
  });

  ctx.fillStyle = COLORS.ink;
  ctx.font = "600 20px Arial, sans-serif";
  ctx.fillText(
    locale === "en"
      ? "For reflection and conversation — not a diagnosis."
      : "用於自我反思與對話，不是心理診斷。",
    72,
    1292,
  );

  return saveCanvas(canvas, `persona-${archetype.id}.png`);
}

export function downloadSocialPairCard({ pair, locale = "zh-Hant" }) {
  const language = locale === "en" ? "en" : "zh";
  const width = 1080;
  const height = 1350;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext("2d");
  const left = pair.owner;
  const right = pair.friend;
  const leftArchetype = ARCHETYPES[left.archetypeId];
  const rightArchetype = ARCHETYPES[right.archetypeId];

  drawBackdrop(ctx, width, height, COLORS.teal);
  drawBrand(ctx, width, locale);

  ctx.fillStyle = "rgba(23,34,31,.72)";
  ctx.font = "600 21px Arial, sans-serif";
  ctx.fillText(
    language === "en" ? "SOCIAL RHYTHM COMPARISON" : "雙人社交節奏對比",
    72,
    202,
  );

  ctx.fillStyle = COLORS.ink;
  ctx.font = '700 46px Georgia, "Noto Serif TC", serif';
  drawWrapped(ctx, leftArchetype[language], 72, 286, 410, 50, 2);
  ctx.fillStyle = COLORS.coral;
  ctx.font = "500 46px Georgia, serif";
  ctx.fillText("×", 506, 282);
  ctx.fillStyle = COLORS.ink;
  ctx.font = '700 46px Georgia, "Noto Serif TC", serif';
  drawWrapped(ctx, rightArchetype[language], 570, 286, 410, 50, 2);

  ctx.fillStyle = "rgba(23,34,31,.66)";
  ctx.font = "400 22px Arial, sans-serif";
  ctx.fillText(left.displayName || "You", 72, 354);
  ctx.fillText(right.displayName || "Friend", 570, 354);

  roundedRect(ctx, 72, 400, 936, 560, 36);
  ctx.fillStyle = COLORS.white;
  ctx.fill();

  pair.axes.forEach((axis, index) => {
    const y = 478 + index * 116;
    const labels = AXES[axis.key][language];
    ctx.fillStyle = COLORS.ink;
    ctx.font = "600 20px Arial, sans-serif";
    ctx.fillText(labels[0], 112, y);
    ctx.textAlign = "right";
    ctx.fillText(labels[1], 968, y);
    ctx.textAlign = "left";

    roundedRect(ctx, 112, y + 20, 856, 18, 9);
    ctx.fillStyle = "rgba(23,34,31,.1)";
    ctx.fill();

    for (const [score, color, offset] of [
      [axis.ownerScore, COLORS.coral, -9],
      [axis.friendScore, COLORS.teal, 9],
    ]) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(112 + (856 * score) / 100 + offset, y + 29, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = COLORS.white;
      ctx.lineWidth = 4;
      ctx.stroke();
    }
  });

  ctx.fillStyle = COLORS.coral;
  ctx.beginPath();
  ctx.arc(112, 997, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.ink;
  ctx.font = "600 18px Arial, sans-serif";
  ctx.fillText(left.displayName || "You", 128, 1003);
  ctx.fillStyle = COLORS.teal;
  ctx.beginPath();
  ctx.arc(320, 997, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.ink;
  ctx.fillText(right.displayName || "Friend", 336, 1003);

  const copy = {
    aligned: {
      en: "Similar operating signals. The shorthand comes easily; the blind spots can rhyme too.",
      zh: "你們的訊號相近，默契通常來得快，但盲點也可能彼此呼應。",
    },
    complementary: {
      en: "Different edges that can balance each other. Name the rhythm before assuming it.",
      zh: "不同的邊緣可以互補，但先把節奏說清楚，別急著假設對方懂。",
    },
    contrast: {
      en: "Different operating systems. Clear expectations will matter more than guessing.",
      zh: "你們的運作方式差異較大，清楚說明期待比互相猜測更重要。",
    },
  };
  ctx.fillStyle = COLORS.ink;
  ctx.font = '700 31px Georgia, "Noto Serif TC", serif';
  drawWrapped(ctx, copy[pair.band][language], 72, 1070, 920, 45, 4);

  ctx.fillStyle = "rgba(23,34,31,.58)";
  ctx.font = "400 18px Arial, sans-serif";
  ctx.fillText(
    language === "en"
      ? "Consent-based reflection and conversation — not a diagnosis or compatibility verdict."
      : "以雙方同意為前提的反思與對話，不是心理診斷或關係判決。",
    72,
    1292,
  );

  return saveCanvas(canvas, "persona-atlas-social-pair.png");
}

export function downloadPairCard({
  leftNickname,
  rightNickname,
  leftArchetypeId,
  rightArchetypeId,
  relationship,
  relationshipType,
  locale = "zh-Hant",
}) {
  const left = ARCHETYPES[leftArchetypeId];
  const right = ARCHETYPES[rightArchetypeId];
  const language = locale === "en" ? "en" : "zh";
  const width = 1080;
  const height = 1350;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext("2d");

  drawBackdrop(ctx, width, height, COLORS.teal);
  drawBrand(ctx, width, locale);

  ctx.fillStyle = "rgba(23,34,31,.72)";
  ctx.font = "500 22px Arial, sans-serif";
  ctx.fillText(
    locale === "en"
      ? `A ${relationshipType.toUpperCase()} RELATIONSHIP MAP`
      : `${relationshipType === "love" ? "戀愛" : relationshipType === "work" ? "合作" : "朋友"}關係圖`,
    72,
    202,
  );

  ctx.fillStyle = COLORS.ink;
  ctx.font = `700 ${language === "zh" ? "64px" : "54px"} Georgia, "Noto Serif TC", serif`;
  ctx.fillText(left[language], 72, 286);
  ctx.fillStyle = COLORS.coral;
  ctx.font = "500 48px Georgia, serif";
  ctx.fillText("×", 500, 282);
  ctx.fillStyle = COLORS.ink;
  ctx.font = `700 ${language === "zh" ? "64px" : "54px"} Georgia, "Noto Serif TC", serif`;
  ctx.fillText(right[language], 570, 286);

  roundedRect(ctx, 72, 355, 936, 580, 36);
  ctx.fillStyle = COLORS.white;
  ctx.fill();

  Object.entries(relationship.facets).forEach(([key, facet], index) => {
    const y = 420 + index * 92;
    const label = FACETS[key][language];
    ctx.fillStyle = COLORS.ink;
    ctx.font = "600 25px Arial, sans-serif";
    ctx.fillText(label, 112, y);
    ctx.textAlign = "right";
    ctx.fillStyle = COLORS.teal;
    ctx.font = "700 27px Arial, sans-serif";
    ctx.fillText(String(facet.score), 968, y);
    ctx.textAlign = "left";

    roundedRect(ctx, 112, y + 18, 856, 17, 9);
    ctx.fillStyle = "rgba(23,34,31,.1)";
    ctx.fill();
    roundedRect(ctx, 112, y + 18, Math.max(24, 856 * (facet.score / 100)), 17, 9);
    ctx.fillStyle = index === 0 ? COLORS.coral : COLORS.teal;
    ctx.fill();
  });

  ctx.fillStyle = "rgba(23,34,31,.76)";
  ctx.font = "400 27px Arial, sans-serif";
  const names = `${leftNickname || (locale === "en" ? "You" : "你")} × ${rightNickname || (locale === "en" ? "Friend" : "朋友")}`;
  ctx.fillText(names, 72, 1004);

  ctx.fillStyle = COLORS.ink;
  ctx.font = "600 31px Arial, sans-serif";
  drawWrapped(
    ctx,
    locale === "en"
      ? "A relationship does not need to be identical to work. It needs a rhythm both people can name."
      : "關係不需要完全一樣才能運作，但需要一種兩個人都說得清楚的節奏。",
    72,
    1080,
    920,
    45,
    4,
  );

  ctx.fillStyle = "rgba(23,34,31,.58)";
  ctx.font = "400 19px Arial, sans-serif";
  ctx.fillText(
    locale === "en"
      ? "For reflection and conversation — not a diagnosis or compatibility verdict."
      : "用於自我反思與對話，不是心理診斷或關係判決。",
    72,
    1292,
  );

  return saveCanvas(canvas, `relationship-${relationshipType}.png`);
}
