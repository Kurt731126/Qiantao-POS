/**
 * migration.ts — localStorage → IndexedDB 資料遷移模組
 *
 * 偵測 localStorage 中是否有舊資料（key: qiantao-pos-storage），
 * 若有則自動複製到 IndexedDB，完成後標記避免重複遷移。
 *
 * 此模組會在 Zustand store 初始化前執行。
 */
import { createStore, get, set } from 'idb-keyval';

const STORAGE_KEY = 'qiantao-pos-storage';
const MIGRATION_FLAG = 'qiantao-pos-migrated-to-idb';

// 使用與 posDatabase 相同的 store
const qiantaoStore = createStore('QiantaoPOS', 'app-state');

/**
 * 執行 localStorage → IndexedDB 的資料遷移
 * - 僅在 IndexedDB 中尚無資料且 localStorage 有舊資料時執行
 * - 遷移完成後在 localStorage 設定標記，避免重複遷移
 * - 不刪除 localStorage 中的舊資料（保留作為最後備份）
 */
export async function migrateFromLocalStorage(): Promise<void> {
  try {
    // 檢查是否已遷移過
    const alreadyMigrated = localStorage.getItem(MIGRATION_FLAG);
    if (alreadyMigrated === 'true') {
      return;
    }

    // 檢查 localStorage 是否有舊資料
    const oldData = localStorage.getItem(STORAGE_KEY);
    if (!oldData) {
      // 沒有舊資料，不需要遷移
      return;
    }

    // 檢查 IndexedDB 是否已有資料（避免覆蓋）
    const existingData = await get<string>(STORAGE_KEY, qiantaoStore);
    if (existingData) {
      // IndexedDB 已有資料，標記遷移完成
      localStorage.setItem(MIGRATION_FLAG, 'true');
      return;
    }

    // 執行遷移：複製到 IndexedDB
    await set(STORAGE_KEY, oldData, qiantaoStore);

    // 標記遷移完成
    localStorage.setItem(MIGRATION_FLAG, 'true');

    console.info(
      '[Migration] localStorage → IndexedDB 遷移完成！',
      `資料大小：${(oldData.length / 1024).toFixed(1)} KB`
    );
  } catch (err) {
    console.error('[Migration] 遷移失敗，系統將繼續使用 localStorage 中的資料:', err);
    // 遷移失敗不阻斷應用啟動 — Zustand persist adapter 會自動 fallback
  }
}
