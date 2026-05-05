import React, { useState, useRef } from 'react';
import { useAppStore } from '../../store/useStore';
import { usePWA } from '../../hooks/usePWA';
import {
  Lock, Printer, FolderDown, Palette, Info,
  Eye, EyeOff, Check, X, Download, RefreshCw,
  Upload, Trash2, AlertTriangle, FileText,
} from 'lucide-react';

/* ═══════════════════════════════════════════════════
   設定頁面 — SettingsPanel
   ═══════════════════════════════════════════════════ */

const APP_VERSION = '1.0.0';

export function SettingsPanel() {
  return (
    <div style={styles.container}>
      <h2 style={styles.pageTitle}>⚙️ 系統設定</h2>
      <div style={styles.sectionsGrid}>
        <PasswordSection />
        <PrinterSection />
        <DataSection />
        <DisplaySection />
        <AboutSection />
      </div>
    </div>
  );
}

/* ─── 🔒 密碼管理 ────────────────────────────────── */
function PasswordSection() {
  const setAppPassword = useAppStore((s) => s.setAppPassword);
  const [oldPw, setOldPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [showOld, setShowOld] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);

  const handleSubmit = () => {
    if (newPw.length !== 4 || !/^\d{4}$/.test(newPw)) {
      setMsg({ text: '新密碼必須為 4 位數字', ok: false });
      return;
    }
    if (newPw !== confirmPw) {
      setMsg({ text: '兩次輸入的新密碼不一致', ok: false });
      return;
    }
    const ok = setAppPassword(oldPw, newPw);
    if (ok) {
      setMsg({ text: '密碼修改成功！', ok: true });
      setOldPw(''); setNewPw(''); setConfirmPw('');
    } else {
      setMsg({ text: '舊密碼不正確', ok: false });
    }
  };

  return (
    <SectionCard icon={<Lock size={18} />} title="密碼管理" accent="#c29958">
      <div style={styles.fieldGroup}>
        <label style={styles.label}>舊密碼</label>
        <div style={styles.inputRow}>
          <input
            style={styles.input}
            type={showOld ? 'text' : 'password'}
            value={oldPw}
            onChange={(e) => setOldPw(e.target.value)}
            maxLength={4}
            placeholder="輸入舊密碼"
            id="settings-old-password"
          />
          <button style={styles.iconBtn} onClick={() => setShowOld(!showOld)}>
            {showOld ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>
      </div>
      <div style={styles.fieldGroup}>
        <label style={styles.label}>新密碼（4 位數字）</label>
        <div style={styles.inputRow}>
          <input
            style={styles.input}
            type={showNew ? 'text' : 'password'}
            value={newPw}
            onChange={(e) => setNewPw(e.target.value)}
            maxLength={4}
            placeholder="輸入新密碼"
            id="settings-new-password"
          />
          <button style={styles.iconBtn} onClick={() => setShowNew(!showNew)}>
            {showNew ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>
      </div>
      <div style={styles.fieldGroup}>
        <label style={styles.label}>確認新密碼</label>
        <input
          style={styles.input}
          type="password"
          value={confirmPw}
          onChange={(e) => setConfirmPw(e.target.value)}
          maxLength={4}
          placeholder="再次輸入新密碼"
          id="settings-confirm-password"
        />
      </div>
      {msg && (
        <div style={{
          ...styles.msg,
          color: msg.ok ? '#4ade80' : '#f87171',
          background: msg.ok ? 'rgba(74,222,128,0.08)' : 'rgba(248,113,113,0.08)',
        }}>
          {msg.ok ? <Check size={14} /> : <X size={14} />}
          {msg.text}
        </div>
      )}
      <button style={styles.primaryBtn} onClick={handleSubmit} id="settings-change-password-btn">
        確認修改密碼
      </button>
    </SectionCard>
  );
}

/* ─── 🖨️ 出單機設定（階段四完整實作） ────────────── */
function PrinterSection() {
  const printerSettings = useAppStore((s) => s.printerSettings);
  const setPrinterSettings = useAppStore((s) => s.setPrinterSettings);
  const [testMsg, setTestMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const [testing, setTesting] = useState(false);

  const handleTestConnection = async () => {
    setTesting(true);
    setTestMsg(null);
    try {
      const { testConnection } = await import('../../services/printer');
      const ok = await testConnection(printerSettings.ip);
      setTestMsg(ok ? { text: '✅ 連線成功！', ok: true } : { text: '❌ 連線失敗，請確認 IP 和網路', ok: false });
    } catch {
      setTestMsg({ text: '❌ 連線失敗', ok: false });
    }
    setTesting(false);
  };

  const handleTestPrint = async () => {
    setTesting(true);
    setTestMsg(null);
    try {
      const { printTestPage } = await import('../../services/printer');
      const ok = await printTestPage(printerSettings.ip);
      setTestMsg(ok ? { text: '✅ 測試頁已送出！', ok: true } : { text: '❌ 列印失敗', ok: false });
    } catch {
      setTestMsg({ text: '❌ 列印失敗', ok: false });
    }
    setTesting(false);
  };

  return (
    <SectionCard icon={<Printer size={18} />} title="出單機設定" accent="#818cf8">
      {/* IP 位址 */}
      <div style={styles.fieldGroup}>
        <label style={styles.label}>出單機 IP 位址</label>
        <input
          style={styles.input}
          value={printerSettings.ip}
          onChange={(e) => setPrinterSettings({ ip: e.target.value })}
          placeholder="例：192.168.50.225"
          id="settings-printer-ip"
        />
      </div>

      {/* 啟用/停用 */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0' }}>
        <span style={{ fontSize: 13, fontWeight: 600, color: 'rgba(255,255,255,0.6)' }}>啟用出單機列印</span>
        <button
          onClick={() => setPrinterSettings({ enabled: !printerSettings.enabled })}
          style={{
            width: 52, height: 28, borderRadius: 14, border: 'none', cursor: 'pointer',
            background: printerSettings.enabled ? '#818cf8' : 'rgba(255,255,255,0.15)',
            position: 'relative', transition: 'background 0.2s',
          }}
          id="settings-printer-enabled"
        >
          <div style={{
            width: 22, height: 22, borderRadius: 11, background: '#fff',
            position: 'absolute', top: 3,
            left: printerSettings.enabled ? 27 : 3,
            transition: 'left 0.2s',
          }} />
        </button>
      </div>

      {/* 自動出單 */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0' }}>
        <span style={{ fontSize: 13, fontWeight: 600, color: 'rgba(255,255,255,0.6)' }}>結帳後自動列印收據</span>
        <button
          onClick={() => setPrinterSettings({ autoPrint: !printerSettings.autoPrint })}
          style={{
            width: 52, height: 28, borderRadius: 14, border: 'none', cursor: 'pointer',
            background: printerSettings.autoPrint ? '#818cf8' : 'rgba(255,255,255,0.15)',
            position: 'relative', transition: 'background 0.2s',
          }}
          id="settings-printer-autoprint"
        >
          <div style={{
            width: 22, height: 22, borderRadius: 11, background: '#fff',
            position: 'absolute', top: 3,
            left: printerSettings.autoPrint ? 27 : 3,
            transition: 'left 0.2s',
          }} />
        </button>
      </div>

      {/* 測試按鈕 */}
      <div style={{ display: 'flex', gap: 8 }}>
        <button style={{ ...styles.actionBtn, flex: 1, background: 'linear-gradient(135deg, #818cf8, #6366f1)' }}
          onClick={handleTestConnection} disabled={testing} id="settings-test-connection">
          {testing ? '測試中...' : '測試連線'}
        </button>
        <button style={{ ...styles.actionBtn, flex: 1, background: 'linear-gradient(135deg, #a78bfa, #7c3aed)' }}
          onClick={handleTestPrint} disabled={testing} id="settings-test-print">
          {testing ? '列印中...' : '列印測試頁'}
        </button>
      </div>

      {/* 訊息 */}
      {testMsg && (
        <div style={{
          ...styles.msg,
          color: testMsg.ok ? '#4ade80' : '#f87171',
          background: testMsg.ok ? 'rgba(74,222,128,0.08)' : 'rgba(248,113,113,0.08)',
        }}>
          {testMsg.ok ? <Check size={14} /> : <X size={14} />}
          {testMsg.text}
        </div>
      )}
    </SectionCard>
  );
}

/* ─── 📁 資料管理（階段三完整實作） ──────────────── */
function DataSection() {
  const exportAllData = useAppStore((s) => s.exportAllData);
  const importAllData = useAppStore((s) => s.importAllData);
  const clearAllData = useAppStore((s) => s.clearAllData);
  const settlementHistory = useAppStore((s) => s.settlementHistory);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const [importPreview, setImportPreview] = useState<{
    data: Record<string, unknown>;
    summary: string;
  } | null>(null);
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  /* ── 匯出全部資料（JSON） ── */
  const handleExport = () => {
    try {
      const allData = exportAllData();
      const blob = new Blob([JSON.stringify(allData, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
      a.href = url;
      a.download = `作伙來POS_備份_${dateStr}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setMsg({ text: '✅ 資料匯出成功！', ok: true });
    } catch {
      setMsg({ text: '❌ 匯出失敗', ok: false });
    }
  };

  /* ── 選擇匯入檔案 → 預覽 ── */
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(ev.target?.result as string);
        if (!parsed.data) {
          setMsg({ text: '❌ 無效的備份檔案格式', ok: false });
          return;
        }
        const d = parsed.data as Record<string, unknown>;
        const lines: string[] = [];
        if (Array.isArray(d.tables)) lines.push(`桌位：${d.tables.length} 張`);
        if (Array.isArray(d.waitlist)) lines.push(`候位：${d.waitlist.length} 筆`);
        if (Array.isArray(d.menuCategories)) lines.push(`菜單分類：${d.menuCategories.length} 個`);
        if (Array.isArray(d.settlements)) lines.push(`當日結算：${d.settlements.length} 筆`);
        if (Array.isArray(d.settlementHistory)) lines.push(`歷史結算：${d.settlementHistory.length} 天`);
        if (Array.isArray(d.savedCustomers)) lines.push(`常客：${d.savedCustomers.length} 位`);
        setImportPreview({ data: parsed, summary: lines.join('、') });
        setMsg(null);
      } catch {
        setMsg({ text: '❌ 檔案解析失敗，請確認為有效 JSON', ok: false });
      }
    };
    reader.readAsText(file);
    // 重置 input 讓同一檔案可再次選擇
    e.target.value = '';
  };

  /* ── 確認匯入 ── */
  const handleConfirmImport = () => {
    if (!importPreview) return;
    try {
      importAllData(importPreview.data);
      setImportPreview(null);
      setMsg({ text: '✅ 資料匯入成功！頁面將自動重新載入...', ok: true });
      setTimeout(() => window.location.reload(), 1500);
    } catch {
      setMsg({ text: '❌ 匯入失敗', ok: false });
    }
  };

  /* ── 匯出結算歷史（CSV） ── */
  const handleExportCSV = () => {
    if (settlementHistory.length === 0) {
      setMsg({ text: '目前沒有結算歷史可匯出', ok: false });
      return;
    }
    try {
      // BOM 讓 Excel 正確辨識 UTF-8
      const BOM = '\uFEFF';
      const header = '日期,總營收,現金,刷卡,行動支付,內用筆數,外帶筆數,備用金\n';
      const rows = settlementHistory.map((h) =>
        `${h.date},${h.totalRevenue},${h.cashRevenue},${h.cardRevenue},${h.mobileRevenue},${h.dineInCount},${h.takeawayCount},${h.openingFloat}`
      ).join('\n');
      const blob = new Blob([BOM + header + rows], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `作伙來POS_結算歷史.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setMsg({ text: `✅ 已匯出 ${settlementHistory.length} 天結算歷史`, ok: true });
    } catch {
      setMsg({ text: '❌ CSV 匯出失敗', ok: false });
    }
  };

  /* ── 清除所有資料 ── */
  const handleClear = () => {
    clearAllData();
    setShowClearConfirm(false);
    setMsg({ text: '✅ 所有資料已清除，系統已重置', ok: true });
  };

  return (
    <SectionCard icon={<FolderDown size={18} />} title="資料管理" accent="#34d399">
      {/* 隱藏的 file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".json"
        onChange={handleFileSelect}
        style={{ display: 'none' }}
        id="settings-import-file-input"
      />

      {/* 匯出 JSON */}
      <button style={{ ...styles.actionBtn, background: 'linear-gradient(135deg, #34d399, #059669)' }} onClick={handleExport} id="settings-export-json">
        <Download size={16} />
        匯出備份（JSON）
      </button>

      {/* 匯入 JSON */}
      <button style={{ ...styles.actionBtn, background: 'linear-gradient(135deg, #60a5fa, #3b82f6)' }} onClick={() => fileInputRef.current?.click()} id="settings-import-json">
        <Upload size={16} />
        匯入還原（JSON）
      </button>

      {/* 匯入預覽 */}
      {importPreview && (
        <div style={styles.previewBox}>
          <div style={styles.previewHeader}>
            <AlertTriangle size={16} color="#fbbf24" />
            <span style={{ fontWeight: 700, color: '#fbbf24' }}>即將覆蓋現有資料</span>
          </div>
          <p style={styles.previewSummary}>{importPreview.summary}</p>
          <div style={{ display: 'flex', gap: 8 }}>
            <button style={{ ...styles.actionBtn, flex: 1, background: 'linear-gradient(135deg, #f59e0b, #d97706)' }} onClick={handleConfirmImport} id="settings-confirm-import">
              <Check size={16} />
              確認匯入
            </button>
            <button style={{ ...styles.actionBtn, flex: 1, background: 'rgba(255,255,255,0.08)' }} onClick={() => setImportPreview(null)} id="settings-cancel-import">
              <X size={16} />
              取消
            </button>
          </div>
        </div>
      )}

      {/* 匯出 CSV */}
      <button style={{ ...styles.actionBtn, background: 'linear-gradient(135deg, #a78bfa, #7c3aed)' }} onClick={handleExportCSV} id="settings-export-csv">
        <FileText size={16} />
        匯出結算歷史（CSV）
      </button>

      {/* 清除所有資料 */}
      {!showClearConfirm ? (
        <button style={{ ...styles.actionBtn, background: 'rgba(239,68,68,0.15)', color: '#f87171', border: '1px solid rgba(239,68,68,0.25)' }} onClick={() => setShowClearConfirm(true)} id="settings-clear-data">
          <Trash2 size={16} />
          清除所有資料
        </button>
      ) : (
        <div style={styles.previewBox}>
          <div style={styles.previewHeader}>
            <AlertTriangle size={16} color="#f87171" />
            <span style={{ fontWeight: 700, color: '#f87171' }}>確定要清除所有資料嗎？此操作無法復原！</span>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button style={{ ...styles.actionBtn, flex: 1, background: 'linear-gradient(135deg, #ef4444, #dc2626)' }} onClick={handleClear} id="settings-confirm-clear">
              <Trash2 size={16} />
              確定清除
            </button>
            <button style={{ ...styles.actionBtn, flex: 1, background: 'rgba(255,255,255,0.08)' }} onClick={() => setShowClearConfirm(false)} id="settings-cancel-clear">
              <X size={16} />
              取消
            </button>
          </div>
        </div>
      )}

      {/* 訊息 */}
      {msg && (
        <div style={{
          ...styles.msg,
          color: msg.ok ? '#4ade80' : '#f87171',
          background: msg.ok ? 'rgba(74,222,128,0.08)' : 'rgba(248,113,113,0.08)',
        }}>
          {msg.ok ? <Check size={14} /> : <X size={14} />}
          {msg.text}
        </div>
      )}
    </SectionCard>
  );
}

/* ─── 🎨 顯示設定 ────────────────────────────────── */
function DisplaySection() {
  const menuCol1Width = useAppStore((s) => s.menuCol1Width);
  const menuCol2Width = useAppStore((s) => s.menuCol2Width);
  const menuFontSizeLevel = useAppStore((s) => s.menuFontSizeLevel);
  const setMenuCol1Width = useAppStore((s) => s.setMenuCol1Width);
  const setMenuCol2Width = useAppStore((s) => s.setMenuCol2Width);
  const setMenuFontSizeLevel = useAppStore((s) => s.setMenuFontSizeLevel);

  const fontLabels = ['最大', '大', '中', '小', '最小'];

  return (
    <SectionCard icon={<Palette size={18} />} title="顯示設定" accent="#fb923c">
      <div style={styles.fieldGroup}>
        <label style={styles.label}>菜單分類欄寬度：{menuCol1Width}px</label>
        <input
          type="range"
          min={150}
          max={400}
          value={menuCol1Width}
          onChange={(e) => setMenuCol1Width(Number(e.target.value))}
          style={styles.slider}
          id="settings-col1-width"
        />
      </div>
      <div style={styles.fieldGroup}>
        <label style={styles.label}>菜單品項欄寬度：{menuCol2Width}px</label>
        <input
          type="range"
          min={150}
          max={400}
          value={menuCol2Width}
          onChange={(e) => setMenuCol2Width(Number(e.target.value))}
          style={styles.slider}
          id="settings-col2-width"
        />
      </div>
      <div style={styles.fieldGroup}>
        <label style={styles.label}>字體大小：{fontLabels[menuFontSizeLevel - 1]}</label>
        <div style={styles.fontBtnRow}>
          {[1, 2, 3, 4, 5].map((lv) => (
            <button
              key={lv}
              style={{
                ...styles.fontBtn,
                ...(menuFontSizeLevel === lv ? styles.fontBtnActive : {}),
              }}
              onClick={() => setMenuFontSizeLevel(lv)}
              id={`settings-font-size-${lv}`}
            >
              {fontLabels[lv - 1]}
            </button>
          ))}
        </div>
      </div>
    </SectionCard>
  );
}

/* ─── ℹ️ 關於系統 ────────────────────────────────── */
function AboutSection() {
  const { isPWA, canInstall, installApp, needsUpdate, refreshApp } = usePWA();

  return (
    <SectionCard icon={<Info size={18} />} title="關於系統" accent="#94a3b8">
      <div style={styles.aboutGrid}>
        <AboutRow label="系統名稱" value="作伙來 POS" />
        <AboutRow label="版本" value={`v${APP_VERSION}`} />
        <AboutRow label="執行模式" value={isPWA ? '✅ PWA 獨立模式' : '🌐 瀏覽器模式'} />
        <AboutRow label="框架" value="React 19 + Vite + Zustand" />
      </div>

      {/* PWA 安裝提示 */}
      {canInstall && (
        <button
          style={{ ...styles.primaryBtn, marginTop: 12, background: 'linear-gradient(135deg, #6366f1, #818cf8)' }}
          onClick={installApp}
          id="settings-install-pwa"
        >
          <Download size={16} />
          安裝為獨立 App
        </button>
      )}

      {/* Service Worker 更新提示 */}
      {needsUpdate && (
        <button
          style={{ ...styles.primaryBtn, marginTop: 8, background: 'linear-gradient(135deg, #f59e0b, #fbbf24)' }}
          onClick={refreshApp}
          id="settings-update-app"
        >
          <RefreshCw size={16} />
          有新版本，點擊更新
        </button>
      )}
    </SectionCard>
  );
}

/* ─── 共用子元件 ─────────────────────────────────── */

function SectionCard({ icon, title, accent, children }: {
  icon: React.ReactNode;
  title: string;
  accent: string;
  children: React.ReactNode;
}) {
  return (
    <div style={styles.card}>
      <div style={styles.cardHeader}>
        <div style={{ ...styles.cardIcon, background: `${accent}20`, color: accent }}>
          {icon}
        </div>
        <h3 style={styles.cardTitle}>{title}</h3>
      </div>
      <div style={styles.cardBody}>{children}</div>
    </div>
  );
}

function AboutRow({ label, value }: { label: string; value: string }) {
  return (
    <div style={styles.aboutRow}>
      <span style={styles.aboutLabel}>{label}</span>
      <span style={styles.aboutValue}>{value}</span>
    </div>
  );
}

/* ═══════════════════════════════════════════════════
   行內樣式
   ═══════════════════════════════════════════════════ */
const styles: Record<string, React.CSSProperties> = {
  container: {
    height: '100%',
    overflow: 'auto',
    padding: '24px 28px',
    display: 'flex',
    flexDirection: 'column',
    gap: 20,
  },
  pageTitle: {
    margin: 0,
    fontSize: 22,
    fontWeight: 800,
    color: 'var(--text-primary, #f1f5f9)',
    letterSpacing: 1,
  },
  sectionsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
    gap: 16,
    flex: 1,
  },
  card: {
    borderRadius: 16,
    background: 'rgba(255,255,255,0.04)',
    border: '1px solid rgba(255,255,255,0.08)',
    backdropFilter: 'blur(12px)',
    overflow: 'hidden',
  },
  cardHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    padding: '14px 18px',
    borderBottom: '1px solid rgba(255,255,255,0.06)',
  },
  cardIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: {
    margin: 0,
    fontSize: 15,
    fontWeight: 700,
    color: 'var(--text-primary, #f1f5f9)',
  },
  cardBody: {
    padding: '14px 18px',
    display: 'flex',
    flexDirection: 'column',
    gap: 12,
  },
  fieldGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: 6,
  },
  label: {
    fontSize: 12,
    fontWeight: 600,
    color: 'rgba(255,255,255,0.5)',
    letterSpacing: 0.5,
  },
  inputRow: {
    display: 'flex',
    gap: 6,
    alignItems: 'center',
  },
  input: {
    flex: 1,
    padding: '10px 14px',
    borderRadius: 10,
    border: '1px solid rgba(255,255,255,0.1)',
    background: 'rgba(255,255,255,0.06)',
    color: '#f1f5f9',
    fontSize: 14,
    outline: 'none',
    transition: 'border-color 0.2s',
    letterSpacing: 4,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    border: '1px solid rgba(255,255,255,0.1)',
    background: 'rgba(255,255,255,0.04)',
    color: 'rgba(255,255,255,0.5)',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtn: {
    padding: '10px 0',
    borderRadius: 10,
    border: 'none',
    background: 'linear-gradient(135deg, #c29958, #a07840)',
    color: '#fff',
    fontSize: 14,
    fontWeight: 700,
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    transition: 'transform 0.15s, box-shadow 0.15s',
    boxShadow: '0 4px 14px rgba(0,0,0,0.2)',
  },
  msg: {
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    fontSize: 13,
    fontWeight: 600,
    padding: '8px 12px',
    borderRadius: 8,
  },
  placeholder: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 8,
    padding: '24px 0',
  },
  placeholderText: {
    margin: 0,
    fontSize: 13,
    color: 'rgba(255,255,255,0.35)',
    fontWeight: 600,
  },
  placeholderSub: {
    margin: 0,
    fontSize: 11,
    color: 'rgba(255,255,255,0.2)',
  },
  slider: {
    width: '100%',
    accentColor: '#c29958',
    cursor: 'pointer',
  },
  fontBtnRow: {
    display: 'flex',
    gap: 6,
  },
  fontBtn: {
    flex: 1,
    padding: '8px 0',
    borderRadius: 8,
    border: '1px solid rgba(255,255,255,0.1)',
    background: 'rgba(255,255,255,0.04)',
    color: 'rgba(255,255,255,0.5)',
    fontSize: 12,
    fontWeight: 600,
    cursor: 'pointer',
    transition: 'all 0.2s',
  },
  fontBtnActive: {
    background: 'rgba(194,153,88,0.2)',
    borderColor: 'rgba(194,153,88,0.4)',
    color: '#c29958',
  },
  aboutGrid: {
    display: 'flex',
    flexDirection: 'column',
    gap: 8,
  },
  aboutRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '6px 0',
    borderBottom: '1px solid rgba(255,255,255,0.04)',
  },
  aboutLabel: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.45)',
    fontWeight: 500,
  },
  aboutValue: {
    fontSize: 13,
    color: '#f1f5f9',
    fontWeight: 600,
  },
  actionBtn: {
    padding: '12px 0',
    borderRadius: 10,
    border: 'none',
    color: '#fff',
    fontSize: 14,
    fontWeight: 700,
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    transition: 'transform 0.15s, box-shadow 0.15s, opacity 0.15s',
    boxShadow: '0 4px 14px rgba(0,0,0,0.2)',
  },
  previewBox: {
    padding: '14px',
    borderRadius: 12,
    background: 'rgba(255,255,255,0.04)',
    border: '1px solid rgba(255,255,255,0.1)',
    display: 'flex',
    flexDirection: 'column' as const,
    gap: 10,
  },
  previewHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    fontSize: 13,
  },
  previewSummary: {
    margin: 0,
    fontSize: 12,
    color: 'rgba(255,255,255,0.6)',
    lineHeight: 1.6,
  },
};
