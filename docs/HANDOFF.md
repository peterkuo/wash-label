# wash-label 專案交接

## 目標與使用情境
- 專案名稱：`wash-label`（繁體中文：**這件能烘嗎？**／英文：**Can I Dry It?**）
- 核心用途：衣服洗標符號極速翻譯＋1080px 防烘壞提醒圖卡生成器，方便丟進家庭 LINE 群組防烘壞衣物。
- 避坑原則：絕不使用相機辨識；100% 本機零上傳，斷網與單檔離線 HTML 完整可用。

## 版本、檔案分工與資料保存
- 目前版本：`v001 · Beta`（`version.js` 為 `const RELEASE = 'v001';`）。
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
- 儲存庫：`https://github.com/peterkuo/wash-label`（分支 `main`）
- 正式網址：`https://peterkuo.github.io/wash-label/`
- 本次狀態：`v001 · Beta` 已建倉並推送發布；Local 已登記 `catalog.local`；公開目錄即將送入投遞箱佇列。
- 備註：因目前 GitHub CLI OAuth token 未含 `workflow` scope，初始提交未包含 `.github/workflows/verify.yml`（所有測試已於本機完整通過）；如需 GitHub Actions 自動化，待以含 `workflow` scope 之憑證補回即可。

## 已知限制與下一步
- `v001 · Beta` 目前介面提供 `zh-TW` + `en`，轉正前可視需求補齊 18 語系介面。
- `hang`（自然晾乾）類的 `不可扭乾` 採獨立複選，與實物領標相符。
- 若本機尚未過 GitHub `createRepository` 全域節流冷卻時間，待冷卻解除後執行建倉與推送。
