# wash-label 專案交接

## 目標與使用情境
- 專案名稱：`wash-label`（繁體中文：**這件能烘嗎？**／英文：**Can I Dry It?**）
- 核心用途：衣服洗標符號極速翻譯＋1080px 防烘壞提醒圖卡生成器，方便丟進家庭 LINE 群組防烘壞衣物。
- 避坑原則：絕不使用相機辨識；100% 本機零上傳，斷網與單檔離線 HTML 完整可用。

## 版本、檔案分工與資料保存
- 目前版本：`v002 · Beta`（`version.js` 為 `const RELEASE = 'v002';`）。
- 檔案分工：
  - `index.html`：主頁面、五大類洗標區、圖卡生成表單與說明 `<dialog>`。
  - `style.css`：無印良品極簡明快低彩度樣式、紅綠燈語意色、手機單手 44px+ 按鍵。
  - `symbols.js`：ISO 3758 / 台灣 CNS 8148 五大類 27 個標準洗標、SVG 與 Canvas 2D 共用向量繪製、紅綠燈判決與衝突偵測引擎。
  - `card.js`：純本機 1080px PNG 提醒圖卡渲染器與衣物縮圖等比裁切讀取。
  - `app.js`：互動狀態、已選膠囊取消、清除 Undo 復原、下載 PNG、分享圖卡、複製純文字、`localStorage` 容錯還原。
  - `locales.js`：Beta 雙語（`zh-TW` 預設、`en`）。
  - `site.js`、`download.js`、`versions.js`、`sw.js`：沿用 `webapp-kit` 標準契約（GoatCounter 僅正式站觸發、browser/installed 快取隔離、離線單檔下載與歷史版本）。
- 資料保存：`localStorage` 鍵 `wash-label.state.v1` 與 `wash-label.language`（全部包 `try/catch`，照片若超過配額自動降級僅存文字與符號）。

## 授權與素材
- MIT License，著作權 `© 2026 TaiOne`。
- 所有洗標 SVG、Canvas 圖示與 App PNG 圖示均為自製原創幾何線條，零外部套件、零執行期 CDN。

## 本機預覽、測試與發布指令
- `node tools/icons.mjs`
- `node tools/prepare-preview.mjs`
- `node --test tools/verify.mjs`
- `node tools/preview.mjs`
- `node ../webapp-kit/tools/stability-lint.mjs wash-label`

## GitHub 儲存庫、Pages 與清單狀態
- 儲存庫：`https://github.com/peterkuo/wash-label`（公開、分支 `main`）
- 正式網址：`https://peterkuo.github.io/wash-label/`
- 發布提交（產品版本）：`2a2e00e9e7c0bc15526e282638e2236730589fd9`（`v001 · Beta`）
- GitHub Pages API：`status: "built"`、`https_enforced: true`（`source: main /`），建置時間 `2026-12-25T08:30:57Z`，無建置錯誤。
- 線上 HTTP 查證：本機環境對 `peterkuo.github.io` 之 DNS 解析返回 `202.39.62.156`（非 GitHub Pages 標準 IP），本機 `fetch`／`curl` 皆連線逾時，未能直接由本機測得 HTTP 200；請於一般外部網路或手機瀏覽器開啟正式網址複驗。
- Local 清單：`webapp-kit/catalog.local` 已登記 `wash-label: "這件能烘嗎？"`；執行 `catalog.mjs --refresh` 時本機 4417 服務未啟動（`fetch failed`），待服務啟動後刷新。
- 公開目錄投遞箱：`directory-queue.mjs` 已入列（`id: 8`, `status: "pending"`, `version: "v001"`, `sha: "2a2e00e9e7c0bc15526e282638e2236730589fd9"`），待總排程統一 `flush`。
- 備註：因目前 GitHub CLI OAuth token 未含 `workflow` scope，初始提交未包含 `.github/workflows/verify.yml`（所有測試已於本機完整通過）；如需 GitHub Actions 自動化，待以含 `workflow` scope 之憑證補回即可。

## 已測項目與結果、實機待測項目
- `v002 · Beta`（依 `docs/REVIEW.md` 完成 Top 3 與關鍵 Bug 修繕）：
  - 判決引擎收嚴：`symbols.js` `evaluateCare()` 在 `dry-normal`／`dry-any` 同時選到柔洗（`wash-30-delicate`、`wash-40-delicate`、`wash-30-extra`）、手洗、平放或不可扭乾時降為黃燈警示，不再亮純綠燈。
  - 圖卡與複製完整化：`card.js` 補繪第二行符號標籤（不再截字）、解除 `tips.slice(0, 6)` 與 `app.js` `tips.slice(0, 5)` 無聲截斷。
  - 互動與空狀態防呆：點選洗標改只呼叫 `renderVerdictAndCard()` 不重建 `#symbolGroups` DOM（保留鍵盤焦點）；未選洗標時禁用下載／分享／複製並提示先選洗標；新增「換下一件（`#resetAll`）」一鍵清空洗標、暱稱、叮嚀與照片並支援 5 秒 Undo 完整復原（含照片）；`#toast` 升級為 `popover="manual"` Top Layer（R098）。
  - 手機與版面最佳化：捲出頂部判決列時底部浮現單行紅綠燈膠囊條（`#floatingVerdict`＋一鍵跳回）；圖卡預覽移至匯出按鈕上方並收合選填欄位（`#cardExtras`）；「熨燙」與「專業乾洗」分列排版；移除「1080px」「僅本機裁切」等工程師腔文案並同步更新 `zh-TW`/`en`。
- `node --test tools/verify.mjs`：**13/13 PASS**
- `node ../webapp-kit/tools/stability-lint.mjs wash-label`：**0 error(s), 0 warn(s)**
- `node ../webapp-kit/tools/stability-smoke.mjs wash-label`：**5/5 gates PASS**
- 實機待測：iPhone Safari / Android Chrome 加入主畫面與分享圖卡至 LINE、外部網路實開正式站確認 HTTP 200 與 GoatCounter 統計。

## 已知限制與下一步
- `v001 · Beta` 目前介面提供 `zh-TW` + `en`，轉正前可視需求補齊 18 語系介面。
- `hang`（自然晾乾）類的 `不可扭乾` 採獨立複選，與實物領標相符。
- 若本機尚未過 GitHub `createRepository` 全域節流冷卻時間，待冷卻解除後執行建倉與推送。

- 2026-12-27 (v003): 依 R105/R154 補齊 `[hidden] { display: none !important; }` / `#toast:not(:popover-open):not(.show)` 防護，`stability-lint` 0 錯誤與 `stability-smoke` 8/8 通過。
