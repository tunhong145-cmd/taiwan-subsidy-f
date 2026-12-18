# F 專案 · SBIR 補助諮詢

| 用途 | 入口 |
| --- | --- |
| 預設投放頁 | `landing.html?page=main` |
| 預設頁預約表單 | `landing.html?page=main#5` |
| 其他投手 | `landing.html?page=page1`，依投手管理頁產生的編號替換 |
| 總後台 | `admins.html` |
| 投手管理 | `agents.html` |
| 投手後台 | `agent.html?page=main` 或 `agent.html?page=page1` |

舊的 `form.html` 與 `apply.html` 會保留查詢參數，轉到同一投放頁的 `#5`。裸網域和舊的 `/?page=main` 繼續顯示 404。無效或停用的投放頁無法送件。

## 資料與分流

五個必填欄位為姓名、電話號碼、訊息、警示戶狀態及賴 ID。新表單不收集電子信箱。過去已填寫的信箱仍可查詢及匯出。聯絡訊息儲存在 `message`，不會被內部備註 `notes` 覆寫。新資料以 `apply_type = 'SBIR 補助諮詢'` 區分。舊申請保留原欄位，兩種資料可同時檢視及匯出。

每個 Page 使用原設定的 LINE 和 Pixel。預約成功後顯示編號，提供該 Page 的 LINE 聯絡方式，沒有設定時不會改用其他投手的連結。只有寫入成功才發出 Lead 和 CompleteRegistration 事件，事件參數不含表單內容。

## 更新與回退

1. 已有多投手的 F 資料庫使用 `sbir-migration.sql`，更新五個欄位的必填規則，保留歷史信箱及投手搜尋。只有首次建立全新資料庫才需要 `supabase-schema.sql`。
2. 發布前核對各 Page 的 LINE 與 Pixel，避免沿用日本版的聯絡對象。同步更新 HTML、`sbir.js`、`sbir.css`、`lead-fields.js`、`lead-fields.css` 和 `assets/sbir/`。資料庫腳本不會隨 GitHub Pages 發布而執行。
3. 回退時可還原改版前的靜態檔案。保留新增的資料欄位與歷史紀錄，不需要刪表。若還要查詢補助預約，可保留新版後台，只還原投放與表單頁。

## 本機演示

專案旁的 `f-sbir-preview/server.cjs` 可用 Node.js 啟動。開啟 [手機預覽](http://127.0.0.1:4195/mobile) 或 [投放頁](http://127.0.0.1:4195/landing.html?page=main)。僅使用虛構資料，示範後台會自動登入，重啟後資料重置。預覽服務與正式站分開存放，不發布到 GitHub Pages。
