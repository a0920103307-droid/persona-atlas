import { ARCHETYPES, FACETS, RELATIONSHIP_TYPES } from "./data.js";

const FACET_COPY = {
  communication: {
    zh: {
      clear: "你們比較容易聽懂彼此的重點，也知道什麼時候該把話說白。",
      workable: "你們的溝通需要一點翻譯，但不是無法協調；先確認彼此在意的重點會差很多。",
      attention: "同一句話對你們可能代表不同意思。遇到重要事情時，先複述理解再回應。",
    },
    en: {
      clear: "You tend to catch each other’s point and know when to make things explicit.",
      workable: "Your communication needs a little translation. Confirm what each of you heard before moving on.",
      attention: "The same sentence may mean different things to each of you. Repeat your understanding before replying.",
    },
  },
  energy: {
    zh: {
      clear: "你們對相處與獨處的節奏相對接近，安排見面時比較不容易互相誤會。",
      workable: "你們需要不同的充電方式，但只要先講清楚空間與回覆節奏，就能相處得順。",
      attention: "一個人靠靠近恢復，另一個人可能需要先安靜。把『我需要空間』和『我沒有離開』說清楚。",
    },
    en: {
      clear: "Your rhythms for togetherness and solitude are relatively close.",
      workable: "You recharge differently. Naming space and reply-time expectations will make the difference manageable.",
      attention: "One of you may recover through closeness while the other needs quiet. Say both “I need space” and “I’m not leaving.”",
    },
  },
  planning: {
    zh: {
      clear: "你們對安排與變動的接受度接近，通常不用為每一步重新談判。",
      workable: "一個需要先知道方向，另一個想保留現場彈性。留一個備案會讓兩邊都安心。",
      attention: "計畫方式的差異很容易被解讀成不在意。把哪些事情必須先定、哪些可以即興列出來。",
    },
    en: {
      clear: "You are relatively aligned on structure and change.",
      workable: "One of you wants direction; the other wants room to improvise. Keep one backup plan so both feel secure.",
      attention: "Different planning styles can be misread as not caring. List what must be decided in advance and what can stay open.",
    },
  },
  reliability: {
    zh: {
      clear: "你們對承諾與完成的期待接近，容易建立穩定的合作節奏。",
      workable: "你們對可靠的定義不完全一樣。把時間、標準與完成方式說具體，就能少很多猜測。",
      attention: "一方可能重結果，另一方重當下感受。重要承諾要寫下來，並約定變更時怎麼通知。",
    },
    en: {
      clear: "Your expectations around commitment and completion are close.",
      workable: "You define reliability a little differently. Make timing, standards, and completion explicit.",
      attention: "One may focus on outcomes while the other focuses on the moment. Write down important promises and how changes will be communicated.",
    },
  },
  repair: {
    zh: {
      clear: "衝突後，你們相對容易找到回來的路。仍要記得道歉不等於自動恢復。",
      workable: "你們的修復節奏不同，先講好需要的冷卻時間與重啟方式會很有幫助。",
      attention: "衝突後你們可能一個想立刻說開，另一個需要先退開。把『多久後再談』變成明確約定。",
    },
    en: {
      clear: "You tend to find your way back after friction. Remember that an apology does not automatically restore trust.",
      workable: "Your repair rhythms differ. Agree on cooling time and how to restart the conversation.",
      attention: "One may want to resolve immediately while the other needs distance. Make a clear agreement about when you will return to it.",
    },
  },
};

const EXPERIMENTS = {
  communication: {
    zh: "這週選一件事，只用「我觀察到、我感覺、我希望」三句話表達，不回顧舊帳。",
    en: "This week, describe one issue in three lines: what I noticed, how I felt, and what I hope for.",
  },
  energy: {
    zh: "約見面時各自說出「這次需要多少互動、什麼時候需要休息」，不用猜對方。",
    en: "Before meeting, each person names how much interaction they want and when they may need a break.",
  },
  planning: {
    zh: "先把一件事分成「現在要定」和「到現場再說」，確認兩種資訊都有人需要。",
    en: "Split one plan into “decide now” and “decide later” so both needs are visible.",
  },
  reliability: {
    zh: "挑一個小承諾，明確寫下完成時間與變更方式，下一次一起檢查有沒有減少誤會。",
    en: "Choose one small promise and make the timing and change process explicit. Review it next time.",
  },
  repair: {
    zh: "先約定衝突後的暫停時間與重啟句，例如「我們 30 分鐘後回來談」。",
    en: "Agree on a pause time and a restart sentence, such as “We’ll come back in 30 minutes.”",
  },
};

export function buildPersonaNarrative(archetypeId, locale = "zh-Hant") {
  const archetype = ARCHETYPES[archetypeId];
  if (!archetype) throw new Error(`Unknown archetype: ${archetypeId}`);
  const key = locale === "en" ? "En" : "Zh";
  return {
    tagline: archetype[`tagline${key}`],
    summary: archetype[`summary${key}`],
    gift: archetype[`gift${key}`],
    watch: archetype[`watch${key}`],
  };
}

export function buildRelationshipNarrative({
  relationship,
  leftArchetypeId,
  rightArchetypeId,
  locale = "zh-Hant",
}) {
  const language = locale === "en" ? "en" : "zh";
  const type = RELATIONSHIP_TYPES[relationship.relationshipType][language];
  const left = ARCHETYPES[leftArchetypeId];
  const right = ARCHETYPES[rightArchetypeId];
  const strongest = relationship.strongest;
  const lowest = relationship.lowest;
  const priority = relationship.priority;

  return {
    headline:
      language === "zh"
        ? `${left.zh} × ${right.zh}：這是一張${type}關係的互動地圖`
        : `${left.en} × ${right.en}: an interaction map for ${type.toLowerCase()}`,
    strongest:
      FACET_COPY[strongest][language][relationship.facets[strongest].band],
    lowest:
      FACET_COPY[lowest][language][relationship.facets[lowest].band],
    priority: EXPERIMENTS[priority][language],
    reminder:
      language === "zh"
        ? "這些是指引對話的假設，不是對方的人格真相，也不是關係好壞的判決。"
        : "These are prompts for conversation, not the truth about anyone or a verdict on the relationship.",
    strongestLabel:
      language === "zh"
        ? `相對自然的地方 · ${FACETS[strongest].zh}`
        : `What flows · ${FACETS[strongest].en}`,
    lowestLabel:
      language === "zh"
        ? `需要先說清楚 · ${FACETS[lowest].zh}`
        : `What to name · ${FACETS[lowest].en}`,
    priorityLabel:
      language === "zh"
        ? `可以試的小實驗 · ${FACETS[priority].zh}`
        : `Try this · ${FACETS[priority].en}`,
  };
}
