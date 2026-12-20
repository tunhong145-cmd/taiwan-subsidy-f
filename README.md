# F 專案 · SBIR 補助諮詢

| 用途 | 入口 |
| --- | --- |
| 預設首頁（服務介紹、開始登記、常見問題） | `landing.html?page=main` |
| 預設頁單頁登記 | `landing.html?page=main#5` |
| 投手 2 原版預約 | `landing.html?page=page2#5` |
| 其他投手 | `landing.html?page=page1`，依投手管理頁產生的編號替換 |
| 總後台 | `admins.html` |
| 投手管理 | `agents.html` |
| 投手後台 | `agent.html?page=main` 或 `agent.html?page=page1` |

舊的 `form.html` 與 `apply.html` 會保留查詢參數，轉到同一投放頁的 `#5`。裸網域和舊的 `/?page=main` 繼續顯示 404。無效或停用的投放頁無法送件。

## 資料與分流

預設頁 `main` 在同一頁選擇申請用途（五選一）和希望申請金額（五個新臺幣區間，最高 20 萬元），填寫姓名、手機、LINE ID 並選擇警示戶狀態，直接送出。金額存於 `apply_amount`，選取的用途以「申請用途：選項名稱」寫入現有的 `message` 欄，維持 `apply_type` 為 `SBIR 補助諮詢`。只有 main 同時具備申請金額及指定用途格式的紀錄會以「申請用途」顯示。其他投手（包括 `page2`）維持原有五項表單，必須填寫訊息。歷史訊息與電子信箱仍可查詢及匯出，內部備註儲存在獨立的 `notes` 欄位。

每個 Page 使用原設定的 LINE 和 Pixel。預約成功後顯示編號，提供該 Page 的 LINE 聯絡方式，沒有設定時不會改用其他投手的連結。只有寫入成功才發出 Lead 和 CompleteRegistration 事件，事件參數不含表單內容。

## 更新與回退

1. 現有的 F 五項 SBIR 表單改用單頁登記時，資料庫無須變動。尚未支援 SBIR 的舊多投手資料庫才需要 `sbir-migration.sql`。全新資料庫使用 `supabase-schema.sql`。
   發布首頁與單頁表單時需一併包含 `main-registration.js`、`main-registration.css`、`assets/sbir/consultation.svg`。
2. 發布前核對各 Page 的 LINE 與 Pixel，避免沿用日本版的聯絡對象。同步更新 HTML、`sbir.js`、`sbir.css`、`lead-fields.js`、`lead-fields.css` 和 `assets/sbir/`。資料庫腳本不會隨 GitHub Pages 發布而執行。
3. 回退時可還原改版前的靜態檔案。保留新增的資料欄位與歷史紀錄，不需要刪表。若還要查詢補助預約，可保留新版後台，只還原投放與表單頁。

## 本機演示

專案旁的 `f-sbir-preview/server.cjs` 可用 Node.js 啟動。開啟 [手機預覽](http://127.0.0.1:4195/mobile) 或 [投放頁](http://127.0.0.1:4195/landing.html?page=main)。僅使用虛構資料，示範後台會自動登入，重啟後資料重置。預覽服務與正式站分開存放，不發布到 GitHub Pages。
