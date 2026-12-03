# A. Wordware／Twitter Personality 完整原始碼研究報告

研究日期：2026-12-03  
Repo：https://github.com/wordware-ai/twitter  
研究快照：`2c8a289fccb36989028c6404f887bf298304bbba`  
快照提交日：2026-08-02  
研究方式：公開 GitHub repo、官方產品頁、官方復盤文章與原始碼靜態閱讀

## 1. 結論先行

這個專案不是一套需要完整照搬的社群產品，而是一個很清楚的「低門檻社群人格分析漏斗」：

`社群帳號輸入 → 公開資料取得 → 免費鉤子 → 串流報告 → 分享頁／分享圖 → 雙人相容性 → 付費解鎖 → 再行銷至母公司產品`

值得獨立重學的模式：

- 用一個最強、最好笑的結果當免費入口。
- 使用固定欄位讓前端可以邊生成邊顯示。
- 將單人與雙人共用資料與 UI 元件。
- 以 `/username`、`/username/pair` 形成天然分享 URL。
- 以 section query parameter 產生分段分享卡。
- 將昂貴生成結果快取；只在使用者再次造訪舊資料時刷新。
- 模型字串可透過環境變數替換。

不能直接帶入本專案的部分：

- 原始提示詞、應用程式碼、品牌名稱與 logo。
- 以公開社群帳號任意分析第三人，特別是沒有雙方同意的雙人分析。
- MBTI、依附型態、健康、財富機率、離婚／分手機率等功能語氣。
- SocialData 類型的非官方抓取 fallback。
- `brutal`、羞辱、身體或心理疾病相關的 roast 指令。

## 2. Repo 與版本狀態

GitHub API 於研究日的公開資訊：

- 建立：2024-06-03
- 最後 push：2026-08-02
- Stars：1,447
- Forks：227
- Open issues：10
- Default branch：`main`
- License metadata：`null`
- GitHub `/license` API：HTTP 404

此版本 README 記載：

- 原 2024 年產品爆紅。
- 目前為 Sauna 品牌重啟版。
- 資料來源改為官方 X API v2，SocialData 作為 fallback。
- 生成改為 Vercel AI SDK + AI Gateway。
- 舊分析仍保留在資料庫中，可持續渲染。

## 3. 技術棧

| 層 | 技術 | 用途 |
|---|---|---|
| Web | Next.js 15、React 19 | App Router、Server Components、Route Handlers |
| 樣式 | Tailwind CSS、Radix UI | UI 元件 |
| DB | Neon Postgres | 使用者、雙人、JSONB 分析與歷史 |
| ORM | Drizzle ORM | Schema、migration、查詢 |
| AI | Vercel AI SDK + AI Gateway | 以 model string 調用模型、文字串流 |
| 資料 | X API v2；SocialData fallback | 個人檔案與約 15 篇近期貼文 |
| 金流 | Stripe Checkout + webhook | 單人／雙人解鎖 |
| 分析 | PostHog | conversion、feature flag、低階事件 |
| 分享 | next/og | 1200×630 Open Graph 圖片 |
| 部署 | Vercel | 300 秒 API route |

關鍵環境變數：

- `DATABASE_URL`
- `AI_GATEWAY_API_KEY`
- `AI_MODEL`
- `X_API_BEARER_TOKEN`
- `SOCIALDATA_API_KEY`
- `NEXT_PUBLIC_BASE_URL`
- `NEXT_PUBLIC_POSTHOG_KEY`／`HOST`
- `STRIPE_SECRET_KEY`／`WEBHOOK_SECRET`／`PRICE_ID`／`PRODUCT_ID`

## 4. 使用者旅程

### 單人

1. 首頁輸入 `@username`。
2. `handleNewUsername` 先查 DB；不存在再呼叫 X API profile。
3. 若 X API profile 失敗，使用 SocialData。
4. 寫入 `users` row，再導向 `/username`。
5. 頁面載入後，`processScrapedUser` 取得按讚與互動 metrics 的近期貼文。
6. 先呼叫 `/api/analysis` 的免費 roast。
7. server 以 plain-text 模式流出一段 JSON；client 每收到一段就用 partial JSON parser 更新 UI。
8. 免費段落完成後，再跑 full analysis，合併到同一份 `analysis` JSONB。
9. 卡片、分享連結與 OG image 都以 section key 為單位呈現。

### 雙人

1. 首頁輸入兩個 username。
2. `handlePair` 將兩個小寫 username 排序後寫入 `pairs`。
3. 兩人的 profile／tweets 若尚未存在，分別完成 scrape。
4. `/api/analysis/pair` 組合兩份 profile 與 tweets，流出一份 26 欄位的 JSON。
5. 最終物件寫入 `pairs.analysis`。
6. 以 `/api/og/pair` 產生雙人分享圖。

## 5. 重點檔案逐項分析

### `src/lib/prompts.ts`

內容：

- `ASTROLOGER_SYSTEM` 要求模型扮演占星師，允許從 Twitter 資料做假設，並可「稍微爭議」。
- `roastPrompt` 產生姓名、摘要、emoji 與至少六句 roast。
- `fullPrompt` 產生 strengths、weaknesses、loveLife、money、health、biggestGoal、colleaguePerspective、pickupLines、famousPersonComparison、previousLife、animal、fiftyDollarThing、career、lifeSuggestion。
- `compatibilityPrompt` 產生 MBTI、red/green flags、attachment style、drama、love languages、離婚、結婚、分手百分比、整體相容性等 26 欄位。

可學習：

- 欄位以產品卡片為單位，而不是一大段不可控制文字。
- 單人與雙人都有清楚的 schema 與輸出約定。
- 明確要求使用兩人姓名，避免 UI 出現「Profile 1／2」。

不可沿用：

- 任意推斷年齡、性別、職業、MBTI、依附型態與健康。
- 以未經同意的公開帳號生成競爭性、關係性或羞辱性內容。
- `brutal`、羞辱弱點、財富 60–110% 機率、離婚等敘事。
- 原提示詞的文字、結構與語氣不可直接改寫後當成自己的 prompt。

### `src/lib/schemas.ts` 與 `src/types.ts`

內容：

- Zod schema 定義 roast、full 與 compatibility 的形狀。
- 註解指出 schema keys 必須與 2024 快取資料 key-for-key 相容，因舊資料仍在 DB。
- TypeScript 型別放手寫 interface，與 schema 重複。
- `Steps` 使用多個 boolean 追蹤 profile、tweet、免費生成、付費生成。

可學習：

- 版本化輸出 schema。
- 欄位順序等於串流顯示順序。
- 舊資料相容性很重要。

風險：

- API route 只 `safeParse` 後 log，失敗仍可能把不完整 output 寫入 DB。
- schema 與 TypeScript interface 雙軌維護，容易漂移。
- Pair percentage 是 string，不是 0–100 的 numeric/constrained type。

### `src/lib/parse-partial-json.ts` 與 `fix-json.ts`

流程：

1. 先以 `secure-json-parse` 嘗試正常 parse。
2. 失敗時，`fixJson` 逐字掃描未完成的 JSON。
3. 修補未閉合字串、物件與陣列。
4. 再 parse。

可學習：

- 生成式 JSON 需要 streaming parser。
- 不完整 JSON 可先顯示部分欄位，降低等待感。
- 多層安全檢查避免把任何模型文字當 trusted data。

風險：

- 每次 chunk 都重 parse 完整字串，長輸出可能呈平方成長。
- 無法保證不完整欄位是正確或最終內容。
- 最終 shape 驗證失敗只 warning，沒有阻擋保存。

本專案做法：

- 預設先顯示 deterministic 分數與 skeleton。
- 每個 AI section 獨立生成、獨立驗證；某段失敗顯示模板，不阻塞整份報告。
- 最終持久化前必須 schema pass；不接受 warning-only。

### `src/lib/config.tsx`

內容：

- `getURL()` 產生 canonical／分享 base URL。
- 三個 paywall flag：`PERSONALITY_PART1_PAYWALL`、`PERSONALITY_PART2_PAYWALL`、`PAIRS_PAYWALL`。
- 單人與雙人卡片主要由 config array 描述：title、icon、contentKey、顏色。
- 大量 placeholder 文案用於付費遮罩。

可學習：

- 用 config 驅動卡片可快速增加段落。
- 分享頁與 UI 共用 section key。
- URL canonicalization 集中管理。

風險：

- 付費價格從 PostHog feature flag 或 query string 取得，再交給 server action；若未限制白名單，會有價格與 UI 一致性風險。
- UI 卡片增加不等於產品有價值；此專案 card 數量偏多，可能稀釋主要結果。
- placeholder 字串很長，增加 bundle 與維護成本。

### `package.json`

重點：

- `next` 15.5.21、`react` 19.2.7、`ai` 7.0.31。
- `@neondatabase/serverless`、`drizzle-orm`。
- `secure-json-parse`、`zod`。
- `stripe`、`posthog-js`。
- `@radix-ui/*`、Tailwind、react-hook-form。
- 沒有測試 script、沒有 unit／integration／e2e framework。

對本專案的意義：

- 可以選擇成熟的 TypeScript 生態，但需獨立寫自己的程式。
- 不應照搬其缺少測試、缺少 auth、缺少 atomic lock 的設計。

### `.env.example`

暴露了完整第三方依賴邊界：DB、AI gateway、X、SocialData、PostHog、Stripe。這表示其功能高度依賴多個外部服務，且沒有單一 provider abstraction 去處理成本與穩定性。

本專案不需要在 P0 同時串接這麼多服務。MVP 可先用問卷與合成資料完成，不依賴 X 或社群爬取。

## 6. 單人分析流程

核心 server route：`src/app/api/analysis/route.ts`

1. 接受 `{ username, full }`。
2. 直接以 username 查 DB，沒有登入或 ownership 檢查。
3. 以 boolean status 與 3 分鐘時間窗避免重複生成。
4. 取得該 row 的 tweets，格式化為 Markdown。
5. 依 `full` 選 `roastPrompt` 或 `fullPrompt`。
6. 立即把 `started` 與 started time 寫入 DB。
7. 以 `streamText()` 生成，`toTextStreamResponse()` 回傳純文字 JSON stream。
8. `onEnd` parse 並 merge 進既有 analysis JSONB。
9. 成功標記 completed；生成或 parse 失敗重設狀態。

優點：

- 串流可快速顯示。
- 同一 row 可以循序完成 roast 與 full。
- 最終資料可快取。

問題：

- 只用 flag 與時間窗 dedupe，不是原子鎖；並行請求可能同時通過。
- 沒有 rate limiting、bot 防護或 per-IP budget。
- 沒有使用者身分，任何知道 username 的人都能觸發資源。
- `onEnd` 不是耐久 job；連線中止／部署替換等情況仍可能留下不一致狀態。
- schema 失敗仍可能保存不完整資料。
- 模型輸出可能被公開 tweets 中的 prompt injection 影響。

## 7. 雙人分析流程

Route：`src/app/api/analysis/pair/route.ts`

1. 輸入 `usernames`。
2. 讀取兩位 users 與 pair。
3. 沒有確認雙方同意、帳號所有權或可見性。
4. 3 分鐘布林狀態避免重複。
5. 將兩人 profile 與 tweets 一起放入 prompt。
6. 串流一份 26 section JSON。
7. 寫入 `pairs.analysis`。

設計優點：

- pair key 先 lowercase 再排序，單一無序 pair 有唯一索引。
- 兩人資料一次生成，較能寫出互動而非兩個獨立段落。

風險：

- 第三人可在未同意的情況下被分析。
- 任一 username 錯誤就 throw；沒有友善錯誤模型。
- 公開快取可能造成名譽或親密關係推論問題。
- `useCompatibilityAnalysis` 會 console.log 完整、包含兩人的分析 JSON，營運環境不應記錄。

本專案必需改為：

- 雙方 accept 後才排入 pair job。
- pair 權限由同意與 visibility 決定，不由 username 猜測。
- 可撤回與真正刪除。
- 不記錄完整 AI 文字到一般 logs。

## 8. 快取、重複請求與更新

### Users

- `username` 與 `lowercaseUsername` 都 unique。
- 有 profile、tweets、analysis、analysisHistory JSONB。
- 以 `wordwareStarted`、`wordwareCompleted`、`paidWordware*` 管理兩階段。
- 180 天後 lazy refresh；舊分析放進 `analysisHistory`。

### Pairs

- 以排序後的兩個 lowercase username 建 unique index。
- 狀態只有 started/completed；沒有 history。

### 快取的問題

- 「cache」實際是 DB 檢查＋狀態旗標，不是 request coalescing lock。
- 所有 update 以完整 user object set 為主，可能有 lost update。
- 180 天 refresh 在 page request 中執行，會拉長 TTFB。
- 3 分鐘 dedupe 只是 heuristic。

### 本專案建議

- `generation_jobs` 以 `(entity_type, entity_id, version)` unique key 合併。
- DB transaction 設 `queued/running`；重複請求回傳同一 job ID。
- 快取分三層：
  - deterministic score：永久依 assessment + rules version。
  - AI narrative：依 cache key + model + prompt version。
  - share card：依 data hash 產生並存 R2。
- 背景 queue 執行，不綁定使用者 HTTP request。

## 9. 串流輸出

其實作：

- Server 回傳 raw JSON text stream，不是 SSE。
- Client 用 `ReadableStreamDefaultReader` 累積整段字串。
- 每筆 chunk 呼叫 partial parser。

優點：

- 不需要額外 WebSocket 或 SSE 協議。
- 可直接顯示文字逐步出現。

缺點：

- 客戶端難以區分 JSON 語法錯誤、模型錯誤、網路中斷與 schema 缺失。
- raw JSON 可能包含未完成 markdown、控制字元或不安全內容。
- 無法先送 progress event 或錯誤碼。

本專案建議：

- 分數與關係圖先以 deterministic API 回傳。
- AI section 用 server-sent events 或 NDJSON，每個 event 有 `type`、`sectionId`、`status`、`data`。
- 前端只渲染已通過該 section schema 的結果。

## 10. 分享與 Open Graph 圖片

`generateMetadata` 以 query params 把人物名稱、頭像、section 與內容帶入 `/api/og`。

優點：

- 每張卡可產生自己的 OG。
- 分享文案會帶回對應 section。
- 圖卡可被 X／LinkedIn／WhatsApp／Threads 抓取。

風險：

- content JSON 直接放 URL，可能過長、可在分享鏈接中外洩或在 CDN／log 留痕。
- 將頭像 URL 直接傳入 image generator，未見下載限制。
- 分享圖可表達 MBTI／依附／關係等敏感推論。
- 單人頁把 `robots` 設為 noindex，但資料本身仍公開。

本專案改法：

- 使用不透明 `shareToken`，伺服器才解析內容。
- 預設只分享使用者主動選擇的欄位。
- 預設不含頭像與真名。
- 分享連結可到期與撤銷。
- 卡片產生與輸出存快取，內容需經安全模板，不接受任意 URL。

## 11. 金流

流程：

1. 前端從 PostHog feature flag 或 query string 取 price。
2. Server action 以 `price_data.unit_amount` 建立 Stripe Checkout Session。
3. metadata 記錄 username／pair 與 type。
4. webhook 驗證簽章。
5. `checkout.session.completed` 發生時，解鎖 user 或 pair。

優點：

- 不在 client 保管 secret。
- webhook 有簽章驗證。
- 價格可以做實驗。

問題：

- 任意 price 由 client 可讀來源傳入 server；若沒伺服器端 allowlist，可能產生錯誤金額。
- webhook 沒有持久化 event ID 去重；重送時雖多數 update 可重複，但不是嚴格 idempotent。
- 記錄整個 checkout session，可能包含 email、billing 等 PII。
- 依賴全量覆寫 user/pair row，與其他流程併發時風險高。
- 測試與付款失敗處理不完整。

本專案建議：

- 伺服器用 price catalog `sku -> Stripe Price ID -> amount/currency`。
- webhook 建 unique `stripe_event_id` table。
- 保存最少 metadata，避免 log PII。
- entitlement 以 immutable ledger + idempotent grant 設計。

## 12. 使用者行為分析

其實作：

- PostHog 初始化於 client。
- `success` query 時 capture `conversion`。
- PostHog feature flag 可控制 paywall price／control。
- PostHog 被用作定價 A/B 來源。

優點：

- 可在不部署程式的情況下測價與付費牆位置。
- 有 conversion 事件可對照付款。

問題：

- 只有 `conversion`，沒有完整漏斗 schema。
- 事件命名與屬性不足，難分析邀請、完成、分享、付費。
- 把 feature flag 值直接當價格，容易混淆實驗與帳務。
- 沒有在 client 顯示隱私／consent 控制細節。

本專案需有事件字典：

- `assessment_started`
- `assessment_completed`
- `card_generated`
- `invite_created`
- `invite_opened`
- `invite_accepted`
- `pair_completed`
- `paywall_viewed`
- `checkout_started`
- `purchase_completed`
- `report_opened`
- `share_clicked`
- `delete_requested`

所有事件不含 email、答案原文、邀請人真名或 AI 完整文字。

## 13. 官方成功敘事

官方文章自述：

- 8.1M users
- US$100K+ revenue
- 400K+ new users on Wordware platform

文章說成功原因：

- 娛樂性輸出。
- 內建分享性與客製圖片。
- 把 roast 放在最上方。
- 只需輸入 Twitter handle。

證據等級：

- 屬於公司自述與行銷內容。
- 未提供營收對帳、使用者定義、時間範圍、留存、CAC 或退款。
- 不可直接作為本專案的財務預測。

可用作產品假設：

- 輸入步驟越少越好。
- 第一個結果必須足以讓使用者想分享。
- 分享資產與結果要綁定同一個 context。

## 14. 架構優缺點總表

| 面向 | 優點 | 主要問題 | 本專案決策 |
|---|---|---|---|
| 入口 | username 一句話完成 | 未經同意的第三者分析 | 改為自願問卷與邀請 |
| 輸出 | section 化、可串流 | 欄位太多、敏感推論 | 4–6 個核心面向，AI 後置 |
| 資料 | JSONB 易迭代 | schema 與型別重複、無嚴格驗證 | Zod 單一真相＋migration |
| 快取 | DB 與 180 天刷新 | 非原子、無 job queue | job table + queue + versioned cache |
| 分享 | 每 section OG | content 放 URL、隱私預設弱 | opaque token + 可撤銷 |
| 金流 | Stripe 標準流程 | 價格來源與 webhook idempotency | catalog + event ledger |
| Analytics | 可遠端調價格 | 漏斗事件不足 | 明確事件字典與 guardrails |
| 安全 | secret 留在 server | 無授權、限流、內容濫用 | consent、auth、rate limit、budget |
| 測試 | 有基本型別 | 幾乎沒有測試 | 規則與權限先 TDD |

## 15. 獨立實作範圍

若要達到類似產品效果，本專案應自行完成：

- 自己的題庫、人格原型、命名、插畫與品牌。
- 自己的固定計分與關係規則。
- 自己的 prompt，不含原專案文字或模仿其專屬語氣。
- 自己的資料模型與 API。
- 自己的分享卡產生器。
- 自己的定價、金流與分析事件。
- 自己的同意、撤回、刪除與 rate limit。

可借鏡的高層次模式：

- 免費先給有價值結果。
- 結構化生成。
- 串流顯示。
- 版本化快取。
- 單人與雙人共用人格節點。
- 分享連結帶回新用戶。

## 16. 原始碼研究完成判定

- 已讀取使用者指定七個檔案。
- 已追蹤其單人、雙人、資料取得、生成、快取、分享圖、金流與分析流程。
- 已核對最新 main 與全部遠端 branches 的 license。
- 已辨識可借鏡架構、不可複製內容與需修正的安全問題。
- 本報告足以支持 clean-room 獨立實作，不需要也不應導入其 codebase。

