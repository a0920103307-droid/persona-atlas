# MVP-A 本機實作說明

> Legacy document: this questionnaire-first flow is now the fallback. The
> primary product is the social-profile browser extension documented in
> [21_Social_Extension_Production.md](21_Social_Extension_Production.md).

版本：0.1  
完成日期：2026-12-03  
狀態：可操作的本機／靜態網站原型，尚未部署

## 1. 已實作

- 繁體中文／英文雙語。
- 48 題核心人格情境。
- 5 題關係偏好。
- 四軸固定計分。
- 16 個原創人格原型。
- 單人人格結果。
- 分數 confidence 與相近第二原型。
- 關係類型：朋友、戀愛、合作。
- 雙方同意邀請頁。
- 7 天邀請有效期與 consent version。
- 邀請資料只含暱稱、分數、關係偏好、原型與關係類型。
- 雙人五面向互動圖。
- 一次人格卡可連結多段關係。
- 私人關係圖鑑、單段查看與本機刪除。
- 隱私最小化的本機事件漏斗。
- 事件 JSON／CSV 匯出與本機清除。
- 雙人結果「有幫助／還沒有」單鍵回饋。
- 使用者可匯出並匯入經驗證的完整本機資料 JSON。
- 邀請可用系統分享；不支援時自動回退複製。
- 免費個人卡 PNG。
- 雙人關係卡 PNG。
- LocalStorage 保存作答與結果。
- 完成後重新整理可恢復雙人圖。
- 損壞邀請連結安全回退。
- PWA manifest、network-first service worker、離線重開。
- 明確顯示本機版無付款功能、無 AI provider。

## 2. 尚未實作

- 後端與跨裝置邀請。
- 真正的一次性付款。
- AI 個人化敘事；目前使用 deterministic template。
- 伺服器端 token 到期與撤銷。
- Email、登入、客服後台。
- 多人 Circle。
- 使用者上傳對話。
- 正式資料庫。

## 3. 如何執行

需求：Node.js 18 以上。

```powershell
cd "C:\Users\USER\Desktop\經營生意\人格圖鑑"
npm test
npm start
```

開啟：

```text
http://127.0.0.1:4173
```

專案沒有 npm dependencies；`package.json` 只用 Node 內建模組與瀏覽器 API。

## 4. 測試

### 單元測試

```powershell
npm test
```

2026-12-03 結果：

- 26 tests
- 26 passed
- 0 failed

涵蓋：

- 48 題唯一性。
- 四軸正反向平衡。
- 中性、全高端、全低端計分。
- 16 原型 coverage。
- 16×16×3 共 768 組關係組合。
- 缺答拒絕。
- 三種關係類型。
- 五面向分數 bound。
- 邀請 Unicode round-trip。
- 邀請有效期。
- 損壞 payload 拒絕。
- 暱稱清洗。

### JavaScript syntax

所有 `src/*.js`、`service-worker.js`、`scripts/serve.mjs` 均通過 `node --check`。

### Ego Lite 端到端

實際完成：

1. 首頁 → 53 題 → 單人結果。
2. 建立暱稱與戀愛邀請。
3. 新分頁開啟邀請。
4. 接受 → 53 題 → 雙人結果。
5. 重新整理仍保留雙人結果。
6. 中英文結果頁。
7. 390 CSS px mobile 寬度無水平溢出。
8. 損壞 invite → 回首頁並顯示提示。
9. 首次載入後 Network offline → 仍可重開。
10. 下載個人卡與雙人卡。
11. 已有結果接受第二個邀請時直接生成雙人圖，不重測。
12. 私人圖鑑建立兩段關係並成功單獨刪除一段。
13. 產生 121 筆匿名事件，涵蓋 12 種事件與完整漏斗。
14. 匯出無關係與含一段關係的資料檔，後者確認 `relationshipCount = 1`。
15. 從匯出檔重新匯入並恢復人格結果。

## 5. 視覺 QA 證據

- [手機首頁](qa/landing-mobile.png)
- [私人關係圖鑑](qa/atlas-mobile.png)
- [本機 QA 漏斗](qa/analytics-dashboard-mobile.png)
- [中文單人結果](qa/mobile-current.png)
- [英文單人結果](qa/result-mobile-en-final.png)
- [中文雙人結果](qa/pair-mobile.png)
- [英文雙人結果](qa/pair-mobile-en-final.png)
- [個人卡 1080×1350](qa/persona-card.png)
- [雙人卡 1080×1350](qa/pair-card.png)

## 6. 程式結構

```text
index.html                  UI 結構
styles.css                  手機優先視覺
src/app.js                  流程、狀態、i18n、事件
src/data.js                 題庫、16 原型、關係資料
src/scoring.js              單人與雙人 deterministic scoring
src/invite.js               邀請 payload 編碼／驗證
src/narrative.js            固定、可回退的關係文案
src/card.js                  Canvas 分享卡
src/analytics.js             允許欄位、匿名事件、漏斗與 CSV
src/data-portability.js      JSON 備份建立、限制與驗證
analytics.html               本機 QA 儀表板
src/analytics-dashboard.js   漏斗／事件 UI
service-worker.js           offline app shell
scripts/serve.mjs           零依賴本機 server
tests/                      Node test
qa/                         瀏覽器／卡片視覺證據
```

## 7. 資料流

```text
48 core answers + 5 preferences
  → deterministic score
  → archetype + confidence
  → Base64URL invite payload
  → recipient consent
  → recipient score
  → five-facet relationship map
  → fixed narrative + Canvas card
```

邀請 payload 不包含：

- 逐題答案。
- email。
- 社群帳號。
- 對話。
- 裝置資訊。
- 第三方人物資料。

## 8. 已知限制

- 靜態 URL 可被手動修改；本機版沒有簽章。
- 未完成與完成資料都存同一裝置 localStorage；清除後不可恢復。
- 無真正的伺服器端撤回；其他已分享 link 仍存在。
- 文字是固定模板，不應標成「AI 生成」。
- 關係模型是原創規則，未經心理計量驗證；所有文案均標娛樂／自我反思。
- 尚未做真人可用性測試。
- 尚未做 WCAG 完整審核。

## 9. 下一階段 Gate

進入公開測試前必須：

1. 完成至少 20 位真人可用性測試。
2. 選定正式題目與文案。
3. 完成伺服器端 invite consent、token 到期與撤回。
4. 將 local-only payment 改為 test-mode Stripe。
5. 接上 AI provider 前完成品質與安全 benchmark。
6. 通過隱私、刪除與客服 SLA。
7. 另行取得部署、API 與網域支出批准。

