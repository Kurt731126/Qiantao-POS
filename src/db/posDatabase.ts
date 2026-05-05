/**
 * posDatabase.ts — 自訂 Zustand persist storage adapter（基於 idb-keyval）
 *
 * 讓 Zustand 的 persist 中介軟體使用 IndexedDB 取代 localStorage，
 * 大幅提升容量上限（從 ~5MB → ~數百MB）與 PWA 模式下的資料穩定性。
 *
 * 資料庫名稱：QiantaoPOS
 * Store 名稱：app-state
 */
import { createStore, get, set, del } from 'idb-keyval';
import type { StateStorage } from 'zustand/middleware';

// 建立自訂的 IndexedDB store（資料庫名稱：QiantaoPOS，資料表名稱：app-state）
const qiantaoStore = createStore('QiantaoPOS', 'app-state');

/**
 * Zustand 用的 IndexedDB storage adapter
 * 完全相容 StateStorage 介面（getItem / setItem / removeItem）
 * 所有操作都是非同步的，Zustand persist 會自動處理 Promise
 */
export const indexedDBStorage: StateStorage = {
  getItem: async (name: string): Promise<string | null> => {
    try {
      const value = await get<string>(name, qiantaoStore);
      return value ?? null;
    } catch (err) {
      console.warn('[IndexedDB] getItem 失敗，嘗試 localStorage fallback:', err);
      // Fallback: 如果 IndexedDB 無法使用，嘗試 localStorage
      return localStorage.getItem(name);
    }
  },

  setItem: async (name: string, value: string): Promise<void> => {
    try {
      await set(name, value, qiantaoStore);
    } catch (err) {
      console.warn('[IndexedDB] setItem 失敗，嘗試 localStorage fallback:', err);
      localStorage.setItem(name, value);
    }
  },

  removeItem: async (name: string): Promise<void> => {
    try {
      await del(name, qiantaoStore);
    } catch (err) {
      console.warn('[IndexedDB] removeItem 失敗:', err);
      localStorage.removeItem(name);
    }
  },
};
