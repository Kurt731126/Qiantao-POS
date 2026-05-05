import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { useAppStore } from './store/useStore';
import type { TabType } from './store/useStore';
import { Utensils, LayoutGrid, ShoppingBag, DollarSign, LogOut, AlertTriangle, Settings } from 'lucide-react';
import { LeftPanel } from './components/LeftPanel';
import { FloorPlan } from './components/MiddlePanel/FloorPlan';
import { TakeawayList } from './components/MiddlePanel/TakeawayList';
import { MenuDesign } from './components/MiddlePanel/MenuDesign';
import { SettlementPanel } from './components/MiddlePanel/SettlementPanel';
import { SettingsPanel } from './components/MiddlePanel/SettingsPanel';
import { ReservationForm } from './components/MiddlePanel/ReservationForm';
import { LockScreen } from './components/LockScreen';
import './index.css';
import './App.css';

/* ─── 自製確認 Modal ───────────────────────────────────── */
interface ConfirmModalProps {
  message: string;
  subMessage?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

const ConfirmModal = ({ message, subMessage, onConfirm, onCancel }: ConfirmModalProps) =>
  createPortal(
    <div style={{
      position: 'fixed', inset: 0, zIndex: 999999,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'rgba(0,0,0,0.45)', backdropFilter: 'blur(6px)'
    }}>
      <div style={{
        background: 'var(--bg-glass, #fff)', borderRadius: 16, padding: '32px 36px',
        maxWidth: 400, width: '90%', boxShadow: '0 20px 60px rgba(0,0,0,0.35)',
        border: '1px solid var(--border-glass, rgba(0,0,0,0.1))',
        display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16
      }}>
        <div style={{ width: 52, height: 52, borderRadius: '50%', background: 'rgba(220,60,60,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <AlertTriangle size={28} color="var(--accent-danger, #dc3c3c)" />
        </div>
        <p style={{ fontSize: 17, fontWeight: 700, textAlign: 'center', margin: 0, color: 'var(--text-primary, #222)' }}>{message}</p>
        {subMessage && <p style={{ fontSize: 13, color: 'var(--text-secondary, #666)', textAlign: 'center', margin: 0 }}>{subMessage}</p>}
        <div style={{ display: 'flex', gap: 12, width: '100%', marginTop: 8 }}>
          <button onClick={onCancel} style={{
            flex: 1, padding: '11px 0', borderRadius: 10, border: '1.5px solid var(--border-glass, #ddd)',
            background: 'transparent', fontSize: 15, fontWeight: 600, cursor: 'pointer',
            color: 'var(--text-secondary, #666)'
          }}>取消</button>
          <button onClick={onConfirm} style={{
            flex: 1, padding: '11px 0', borderRadius: 10, border: 'none',
            background: 'var(--accent-danger, #dc3c3c)', fontSize: 15, fontWeight: 700,
            cursor: 'pointer', color: '#fff', boxShadow: '0 4px 14px rgba(220,60,60,0.3)'
          }}>確定刪除</button>
        </div>
      </div>
    </div>,
    document.body
  );

/* ─── App ───────────────────────────────────────────────── */
function App() {
  const { currentTab, setTab, isReservationFormOpen, isUnlocked } = useAppStore();
  const [isExitDragOver, setIsExitDragOver] = useState(false);

  // 自製確認 Modal 狀態
  const [confirmModal, setConfirmModal] = useState<{
    message: string;
    subMessage?: string;
    onConfirm: () => void;
  } | null>(null);

  const handleTabChange = (tab: TabType) => {
    setTab(tab);
  };

  const showConfirm = (message: string, subMessage: string, onConfirm: () => void) => {
    setConfirmModal({ message, subMessage, onConfirm });
  };

  const handleExitDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsExitDragOver(false);
    const customerId = e.dataTransfer.getData('text/plain');
    if (!customerId) return;

    const state = useAppStore.getState();

    // 先從桌位中找
    let foundCust = null;
    for (const t of state.tables) {
      const c = t.customers.find(c => c.id === customerId);
      if (c) { foundCust = c; break; }
    }

    if (foundCust) {
      if (foundCust.orderStatus === 'paid') {
        // 已結帳，直接離場
        state.removeCustomer(customerId);
      } else if (foundCust.orderStatus === 'un_ordered' || !foundCust.orderStatus) {
        // 未出單：詢問是否刪除訂單
        showConfirm(
          '確定要刪除此訂單嗎？',
          '桌位上有尚未出單的訂單，刪除後將無法復原。',
          () => { useAppStore.getState().removeCustomer(customerId); setConfirmModal(null); }
        );
      } else {
        // 已出單但未結帳
        showConfirm(
          '確定要強制離場嗎？',
          '此顧客訂單已出單但尚未結帳。',
          () => { useAppStore.getState().removeCustomer(customerId); setConfirmModal(null); }
        );
      }
    } else {
      // 從候位清單中找
      const wCust = state.waitlist.find(c => c.id === customerId);
      if (wCust) {
        showConfirm(
          '確定要刪除此候位顧客嗎？',
          '刪除後將無法復原。',
          () => { useAppStore.getState().removeCustomer(customerId); setConfirmModal(null); }
        );
      }
    }
  };

  return (
    <>
      {/* 密碼鎖畫面 */}
      {!isUnlocked && <LockScreen />}

    <div className="app-container flex">
      {/* Left Column: Reservation & Waitlist */}
      {currentTab !== 'menu' && currentTab !== 'order' && currentTab !== 'settings' && (
        <LeftPanel />
      )}

      {/* Middle Column: Floor Plan, Menu Design, or Takeaway List */}
      <main className="main-content flex-1 flex-col relative">
        {isReservationFormOpen ? (
          <ReservationForm />
        ) : (
          <>
            {currentTab === 'dine-in' && (
              <FloorPlan />
            )}

            {(currentTab === 'menu' || currentTab === 'order') && (
              <MenuDesign />
            )}

            {currentTab === 'takeaway' && (
              <TakeawayList />
            )}

            {currentTab === 'settlement' && (
              <SettlementPanel />
            )}

            {currentTab === 'settings' && (
              <SettingsPanel />
            )}
          </>
        )}
      </main>

      {/* Right Column: Global Navigation Tabs */}
      <nav className="right-panel flex flex-col glass-panel items-center border-l border-glass shrink-0 w-24 pt-6 pb-4 bg-white/40 justify-between h-full">
        <div className="tabs-container flex flex-col gap-6 w-full flex-1">
          <button
            className={`tab-btn flex flex-col items-center gap-1 p-2 w-full transition-colors ${currentTab === 'dine-in' ? 'text-accent-primary' : 'text-secondary hover:text-text-primary'}`}
            onClick={() => handleTabChange('dine-in')}
          >
            <div className={`icon-wrapper p-3 rounded-xl transition-all ${currentTab === 'dine-in' ? 'bg-accent-primary/20 shadow-sm' : 'hover:bg-black/5'}`}>
              <LayoutGrid size={24} />
            </div>
            <span className="text-[11px] font-bold">內用</span>
          </button>

          <button
            className={`tab-btn flex flex-col items-center gap-1 p-2 w-full transition-colors ${currentTab === 'takeaway' ? 'text-accent-primary' : 'text-secondary hover:text-text-primary'}`}
            onClick={() => handleTabChange('takeaway')}
          >
            <div className={`icon-wrapper p-3 rounded-xl transition-all ${currentTab === 'takeaway' ? 'bg-accent-primary/20 shadow-sm' : 'hover:bg-black/5'}`}>
              <ShoppingBag size={24} />
            </div>
            <span className="text-[11px] font-bold">外帶</span>
          </button>

          <button
            className={`tab-btn flex flex-col items-center gap-1 p-2 w-full transition-colors ${currentTab === 'settlement' ? 'text-accent-warning' : 'text-secondary hover:text-text-primary'}`}
            onClick={() => handleTabChange('settlement')}
          >
            <div className={`icon-wrapper p-3 rounded-xl transition-all ${currentTab === 'settlement' ? 'bg-accent-warning/20 shadow-sm text-accent-warning' : 'hover:bg-black/5'}`}>
              <DollarSign size={24} />
            </div>
            <span className="text-[11px] font-bold">結算</span>
          </button>

          <button
            className={`tab-btn flex flex-col items-center gap-1 p-2 w-full transition-colors ${currentTab === 'menu' ? 'text-accent-secondary' : 'text-secondary hover:text-text-primary'}`}
            onClick={() => handleTabChange('menu')}
          >
            <div className={`icon-wrapper p-3 rounded-xl transition-all ${currentTab === 'menu' ? 'bg-accent-secondary/20 shadow-sm text-accent-secondary' : 'hover:bg-black/5'}`}>
              <Utensils size={24} />
            </div>
            <span className="text-[11px] font-bold text-center">菜單<br />設計</span>
          </button>

          <button
            className={`tab-btn flex flex-col items-center gap-1 p-2 w-full transition-colors ${currentTab === 'settings' ? 'text-accent-primary' : 'text-secondary hover:text-text-primary'}`}
            onClick={() => handleTabChange('settings')}
            id="nav-settings-btn"
          >
            <div className={`icon-wrapper p-3 rounded-xl transition-all ${currentTab === 'settings' ? 'bg-accent-primary/20 shadow-sm' : 'hover:bg-black/5'}`}>
              <Settings size={24} />
            </div>
            <span className="text-[11px] font-bold text-center">設定</span>
          </button>
        </div>

        <div
          className="w-full px-2 mt-auto pb-2"
          onDragOver={(e) => { e.preventDefault(); setIsExitDragOver(true); }}
          onDragLeave={() => setIsExitDragOver(false)}
          onDrop={handleExitDrop}
        >
          <button
            className={`tab-btn flex flex-col items-center gap-1 p-2 w-full transition-colors ${isExitDragOver ? 'text-accent-danger' : 'text-secondary hover:text-accent-danger'}`}
          >
            <div className={`icon-wrapper p-3 rounded-xl transition-all ${isExitDragOver ? 'bg-accent-danger/20 shadow-sm text-accent-danger' : 'hover:bg-black/5'}`}>
              <LogOut size={24} />
            </div>
            <span className="text-[11px] font-bold text-center">出場</span>
          </button>
        </div>
      </nav>

      {/* 自製確認 Modal */}
      {confirmModal && (
        <ConfirmModal
          message={confirmModal.message}
          subMessage={confirmModal.subMessage}
          onConfirm={confirmModal.onConfirm}
          onCancel={() => setConfirmModal(null)}
        />
      )}
    </div>
    </>
  );
}

export default App;
