# POS 系統 iPad 獨立運作 — 分階段實作方案

> 📅 建立日期：2026-04-29
> 📌 狀態：全部規劃確認完畢，尚未開始實作
> 💡 下次開啟對話時，只需說：**「請繼續執行 iPad 獨立運作方案的階段 X」**

---

## 目標

讓「作伙來 POS 系統」可以在 iPad 上獨立運作，具備離線使用、本機資料儲存、資料備份匯出、廚房出單機列印等功能，並部署到免費平台。

## 現況分析

| 項目 | 現狀 |
|------|------|
| 框架 | Vite + React 19 + TypeScript |
| 狀態管理 | Zustand（含 `persist` 中介軟體） |
| 資料儲存 | `localStorage`（透過 Zustand persist） |
| 元件數量 | 8 個主要元件（App、LeftPanel、FloorPlan、MenuDesign、TakeawayList、SettlementPanel、ReservationForm、RevenueHistoryModal） |
| 出單機 | Star Micronics TSP654（乙太網路版），IP: `192.168.50.225`，MAC: `00:11:62:15:80:81` |

---

## 階段總覽

| 階段 | 名稱 | 預估修改量 | 依賴 | 狀態 |
|------|------|-----------|------|------|
| 一 | PWA 基礎建設 + 密碼鎖 + 設定頁面 | 🟢 小 | 無 | ✅ 已完成 |
| 二 | IndexedDB 資料層（取代 localStorage） | 🟡 中 | 階段一完成 | ✅ 已完成 |
| 三 | 資料匯出/匯入功能 | 🟢 小 | 階段二完成 | ⬜ 未開始 |
| 四 | 出單機列印整合 | 🟡 中 | 無（可獨立） | ⬜ 未開始 |
| 五 | 部署上線（GitHub Pages） | 🟢 小 | 階段一~三完成 | ⬜ 未開始 |

階段依賴關係：
```
階段一（PWA + 密碼鎖 + 設定）───→ 階段二（IndexedDB）───→ 階段三（匯出/匯入）
                                                                    ↓
階段四（出單機列印）─────────────────────────→ 階段五（部署）
```

---

## 階段一：PWA 基礎建設 + 密碼鎖 + 設定頁面

### 目的
讓系統支援 PWA（離線運作），並加入 App 啟動密碼鎖與「設定」頁面。

### 修改 / 新增檔案

#### [NEW] public/manifest.json
- PWA 設定檔：App 名稱「作伙來 POS」、主題色、圖示、顯示模式（`standalone` 全螢幕）
- 設定 `start_url`、`scope`、`display: standalone`、`orientation: landscape`

#### [NEW] public/icons/（資料夾）
- 產生 PWA 所需的各尺寸圖示（192x192、512x512）
- 使用 AI 產生「作伙來」品牌圖示

#### [NEW] src/components/LockScreen.tsx
- App 啟動密碼鎖畫面
- 預設密碼：`0109`
- 數字鍵盤 UI（4 位數 PIN 碼輸入）
- 密碼正確後進入主系統
- 密碼儲存在 localStorage 中（階段二改為 IndexedDB），可在「設定」中修改

#### [NEW] src/components/MiddlePanel/SettingsPanel.tsx
- 系統設定頁面，從右側導覽列「⚙️ 設定」進入
- 功能區塊：

| 區塊 | 功能 |
|------|------|
| 🔒 **密碼管理** | 修改登入密碼（輸入舊密碼 → 設定新密碼） |
| 🖨️ **出單機設定** | 出單機 IP 位址、測試連線、啟用/停用列印、自動出單開關 |
| 📁 **資料管理** | 匯出全部資料（JSON）、匯入還原、匯出結算歷史（CSV）、清除所有資料 |
| 🎨 **顯示設定** | 菜單欄位寬度、字體大小等級 |
| ℹ️ **關於系統** | 版本號、系統名稱「作伙來 POS」 |

#### [MODIFY] src/App.tsx
- 新增 `LockScreen` 元件包裹主應用
- 在右側導覽列「菜單設計」下方新增「⚙️ 設定」按鈕
- 新增 `settings` tab 顯示 `SettingsPanel`

#### [MODIFY] src/store/useStore.ts
- TabType 新增 `'settings'`
- 新增 `appPassword` 狀態（預設 `'0109'`）
- 新增 `isUnlocked` 狀態
- 新增 `setAppPassword()`、`unlock()` actions

#### [NEW] public/sw.js（Service Worker）
- 快取策略：Cache First（靜態資源）+ Network First（API 請求）
- 預快取所有打包後的 JS/CSS/HTML 檔案
- 處理離線回退

#### [MODIFY] index.html
- 加入 `<link rel="manifest">` 引用
- 加入 Apple 特有的 meta tags（`apple-mobile-web-app-capable`、`apple-mobile-web-app-status-bar-style`）
- 加入 `apple-touch-icon` 連結

#### [MODIFY] vite.config.ts
- 安裝並設定 `vite-plugin-pwa` 套件（自動產生 Service Worker）
- 設定 workbox 快取策略

#### [NEW] src/hooks/usePWA.ts
- PWA 安裝提示 Hook
- 偵測是否已在 PWA 模式下運行
- 處理 Service Worker 更新提示

### 驗證方式
- 開啟 App 時出現密碼輸入畫面，輸入 `0109` 可進入
- 右側導覽列有「⚙️ 設定」按鈕，進入後看到各設定區塊
- Chrome 開發者工具 → Application → Manifest 確認 PWA 設定正確
- iPad Safari 開啟後可「加入主畫面」
- 斷開網路後系統仍可開啟

---

## 階段二：IndexedDB 資料層（取代 localStorage）

### 目的
將資料儲存從 `localStorage` 遷移至 `IndexedDB`，提升容量上限與 PWA 模式下的資料穩定性。

### 修改 / 新增檔案

#### [NEW] src/db/posDatabase.ts
- 使用 `idb-keyval`（IndexedDB 的輕量封裝庫）
- 資料庫名稱：`QiantaoPOS`

| 資料表 | 用途 | 對應原始資料 |
|--------|------|-------------|
| `tables` | 桌位配置 | `state.tables` |
| `waitlist` | 候位清單 | `state.waitlist` |
| `takeawayOrders` | 外帶訂單 | `state.takeawayOrders` |
| `settlements` | 當日結算紀錄 | `state.settlements` |
| `settlementHistory` | 歷史結算紀錄 | `state.settlementHistory` |
| `menuCategories` | 菜單分類 | `state.menuCategories` |
| `savedCustomers` | 常客資料庫 | `state.savedCustomers` |

#### [MODIFY] src/store/useStore.ts
- 將 Zustand `persist` 的 `storage` 選項改為自訂的 IndexedDB storage adapter
- 保持所有現有的 state 結構和 action 不變（零破壞性修改）
- 增加資料遷移邏輯：首次啟動時自動將 localStorage 現有資料搬移至 IndexedDB
- `appPassword` 也改為存在 IndexedDB 中

#### [NEW] src/db/migration.ts
- 偵測 localStorage 中是否有舊資料（key: `qiantao-pos-storage`）
- 自動遷移到 IndexedDB
- 遷移完成後標記，避免重複遷移

### 驗證方式
- 開發者工具 → Application → IndexedDB 確認資料正確儲存
- 確認舊 localStorage 資料自動遷移
- 重新整理頁面後資料仍存在
- 關閉瀏覽器重開後資料仍存在

---

## 階段三：資料匯出/匯入功能

### 目的
讓使用者可以手動備份/還原所有系統資料，以 JSON 檔案形式下載到裝置。

### 修改 / 新增檔案

#### [MODIFY] src/components/MiddlePanel/SettingsPanel.tsx
- 在「📁 資料管理」區塊中實作完整的匯出/匯入功能：
  - **匯出全部資料**：將所有 IndexedDB 資料打包成 JSON 下載
  - **匯入資料**：選擇 JSON 檔案上傳還原（預覽資料數量 → 確認覆蓋）
  - **匯出結算歷史**：僅匯出歷史結算紀錄（CSV 格式，可在 Excel 開啟）
  - **清除所有資料**：重置系統（需二次確認）

#### [MODIFY] src/store/useStore.ts
- 新增 `exportAllData()` action
- 新增 `importAllData(data)` action

### 匯出檔案格式
```json
{
  "version": "1.0",
  "exportDate": "2026-04-29T22:00:00+08:00",
  "appName": "作伙來 POS",
  "data": {
    "tables": [...],
    "waitlist": [...],
    "menuCategories": [...],
    "settlements": [...],
    "settlementHistory": [...],
    "savedCustomers": [...],
    "appSettings": { ... }
  }
}
```

### 驗證方式
- 匯出 JSON 檔案，確認內容完整
- 匯入 JSON 檔案，確認資料正確還原
- 匯出 CSV，確認可在 Excel 正確開啟
- 清除資料後確認系統回到初始狀態

---

## 階段四：Star TSP654 出單機列印整合

### 目的
透過 Wi-Fi 網路將訂單資料發送到 Star TSP654 出單機列印。

### 出單機資訊
- 型號：Star Micronics TSP654（乙太網路版）
- IP：`192.168.50.225`（DHCP）
- MAC：`00:11:62:15:80:81`
- 網路介面：IFBD-HE07/08
- 技術：Star WebPRNT（HTTP POST XML 格式）
- 端點：`http://192.168.50.225/StarWebPRNT/SendMessage`

### 修改 / 新增檔案

#### [NEW] src/services/printer.ts
- Star WebPRNT 列印服務模組
- 依據菜單分類的列印類型標籤，自動拆分列印
- 三種列印功能：`printKitchenOrder()`、`printDrinkOrder()`、`printReceipt()`

#### [MODIFY] src/store/useStore.ts
- `MenuCategory` 介面新增 `printType` 欄位：`'kitchen' | 'drink'`（預設 `'kitchen'`）
- 新增 `printerSettings` 狀態：`{ ip: string; enabled: boolean; autoPrint: boolean }`
- 新增 `setPrinterSettings()`、`updateCategoryPrintType()` actions

#### [MODIFY] src/components/MiddlePanel/MenuDesign.tsx
- 在菜單分類旁新增「列印類型」下拉選單（🍛 主餐 / 🥤 飲料冰品）

#### [MODIFY] src/components/MiddlePanel/FloorPlan.tsx
- 出單時依菜品分類的 `printType` 拆分為主餐單 + 飲料單分別列印
- 結帳時可列印結帳收據

#### [MODIFY] src/components/MiddlePanel/TakeawayList.tsx
- 同上邏輯：出單時依菜品分類拆分列印

#### [MODIFY] src/components/MiddlePanel/SettingsPanel.tsx
- 實作「🖨️ 出單機設定」完整功能（IP 輸入、測試連線、啟用/停用）

### 列印模式設計（三種出單）

#### 🍛 出單一：主餐單（送廚房）
```
================================
     【 廚 房 單 】
================================
日期：2026/04/29    時間：22:00
番號：#005    桌號：T3
--------------------------------
品項            數量
--------------------------------
招牌紅燒牛肉麵    1
  → 不加蔥
  → 加麵
松露野菇燉飯      1
================================
```

#### 🥤 出單二：飲料/冰品單（送吧台）
```
================================
     【 飲料冰品單 】
================================
日期：2026/04/29    時間：22:00
番號：#005    桌號：T3
--------------------------------
品項            數量
--------------------------------
冰紅茶            2
  → 少冰
芒果冰沙          1
================================
```

#### 🧾 出單三：結帳收據（給顧客）
```
================================
        作 伙 來
      複合式餐館
================================
日期：2026/04/29    時間：22:00
番號：#005
桌號：T3
--------------------------------
品項            數量    小計
--------------------------------
招牌紅燒牛肉麵    1    $220
  → 不加蔥
  → 加麵         +$30
松露野菇燉飯      1    $320
冰紅茶            2    $60
芒果冰沙          1    $80
--------------------------------
合計：              $710
付款方式：現金
================================
        謝謝光臨！
================================
```

### 驗證方式
- 設定出單機 IP 後，測試連線成功
- 手動按下「列印測試頁」確認出單機有反應
- 完成一筆結帳後，確認自動列印收據

---

## 階段五：部署上線

### 目的
將系統部署到免費平台，讓 iPad 透過網址存取。

### 修改 / 新增檔案

#### [MODIFY] vite.config.ts
- 設定 `base` 路徑（GitHub Pages 需要）
- 最佳化打包設定

#### [NEW] .github/workflows/deploy.yml
- GitHub Actions 自動部署工作流程
- 每次 push 到 main 分支自動建置並部署

#### [MODIFY] package.json
- 新增 `deploy` 腳本

### 部署平台：GitHub Pages（Private Repository）

| 項目 | 說明 |
|------|------|
| 平台 | GitHub Pages |
| 倉庫類型 | Private（私有），原始碼不公開 |
| 費用 | 免費 |
| 自動部署 | 透過 GitHub Actions，每次 push 自動建置部署 |

### 安全性措施

| 措施 | 說明 |
|------|------|
| 私有倉庫 | 原始碼（.tsx/.ts 等）不對外公開 |
| 程式碼壓縮 | 打包後的 JS/CSS 經過 minify 混淆處理 |
| 資料隔離 | 所有營業資料儲存在 iPad 本機 IndexedDB，不上傳 |
| 密碼鎖 | App 啟動需輸入密碼（預設 0109），防止他人操作 |

### 驗證方式
- 存取部署後的網址，確認系統正常運作
- iPad Safari 開啟網址，確認「加入主畫面」功能正常
- 加入主畫面後，關閉 Wi-Fi，確認離線仍可使用
- 測試出單機列印功能（需在同一區域網路）

---

## 安裝新增的套件總覽

| 套件 | 用途 | 階段 |
|------|------|------|
| `vite-plugin-pwa` | PWA 支援（Service Worker 自動產生） | 階段一 |
| `idb-keyval` | IndexedDB 輕量封裝 | 階段二 |
| 無需額外套件 | 匯出/匯入使用原生 API | 階段三 |
| 無需額外套件 | 列印使用 fetch / XMLHttpRequest | 階段四 |

---

## 全部已確認事項

- ✅ 執行順序：階段一 → 二 → 三 → 四 → 五
- ✅ 收據格式：出單時分為「主餐單」「飲料冰品單」「結帳收據」三種
- ✅ 菜單列印分類：在菜單設計介面中加入「列印類型」下拉選單，使用者自行標記
- ✅ PWA 圖示：由 AI 產生
- ✅ 密碼鎖：預設密碼 `0109`，可在「設定」中修改
- ✅ 設定頁面：右側導覽列「菜單設計」下方新增「⚙️ 設定」
- ✅ 部署平台：GitHub Pages（Private Repository）
