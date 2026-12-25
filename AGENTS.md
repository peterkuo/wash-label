# wash-label 專案規則

此為獨立的 GitHub Pages Web App（顯示名稱：**這件能烘嗎？**／英文：**Can I Dry It?**）。先讀相鄰的 `../webapp-kit/AGENTS.md` 及其共用章節，無法存取時讀 [docs/WEBAPP-RULES.md](docs/WEBAPP-RULES.md)。

- 使用繁體中文（台灣）溝通；嚴格隔離本專案知識，不讀其他專案。
- 開工依序查 `README.md`、`docs/HANDOFF.md`、`docs/KNOWLEDGE.md`（先讀第一、二層且絕不擅改真人原話與憲法）、`docs/RIGHTS.md` 與 Git 狀態。

## 本專案特有需求與避坑
1. **嚴格禁止相機辨識**：絕不使用 `getUserMedia` 或 OCR 掃標，核心體驗為照領標手動點選五大類極簡 SVG 線條洗標（2～4 個符號即時判決）。附加衣物縮圖僅允許本機 `<input type="file" accept="image/*">` 讀取裁切，零上傳。
2. **版本標記**：`version.js` 維持標準三位數 `const RELEASE = 'v001';`，頁首低調顯示 `v001 · Beta` 與純文字不可點擊 `by TaiOne`。
3. **語言範圍（Beta）**：`v001 · Beta` 介面採繁體中文（主語言 `zh-TW`）與英文（`en`）；`tools/directory-names.json` 已填滿完整 18 語系在地化短名。日後轉正時可視需求補齊 18 語系介面。
4. **圖卡匯出**：1080px PNG 提醒圖卡全程以 Canvas 2D 本機繪製，洗標圖示用 `symbols.js` 共享路徑向量重繪，確保不失真、不污染 Canvas、且單檔 `offline.html` 完整可用。

## 常用指令
- 產生圖示：`node tools/icons.mjs`
- 準備預覽與離線單檔：`node tools/prepare-preview.mjs`
- 自動測試：`node --test tools/verify.mjs`
- 本機預覽：`node tools/preview.mjs`
- 發布前靜態檢查（於 `webapp-kit` 執行）：`node tools/stability-lint.mjs wash-label`
