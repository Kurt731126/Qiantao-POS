import React, { useState } from 'react';
import { useAppStore } from '../../store/useStore';
import type { SettlementRecord } from '../../store/useStore';
import {
    DollarSign, Coffee, ShoppingBag, CreditCard, Smartphone, Banknote,
    ChevronDown, ChevronUp, Wallet, TrendingUp, Users, Calculator,
    Edit3, Check, AlertTriangle, Archive, BarChart3
} from 'lucide-react';
import { RevenueHistoryModal } from './RevenueHistoryModal';

const paymentInfo: Record<string, { label: string; color: string; bg: string; icon: React.ReactNode }> = {
    cash: {
        label: '現金',
        color: '#4a7c59',
        bg: 'rgba(74, 124, 89, 0.12)',
        icon: <Banknote size={16} />
    },
    card: {
        label: '信用卡',
        color: '#3a6fa8',
        bg: 'rgba(58, 111, 168, 0.12)',
        icon: <CreditCard size={16} />
    },
    mobile: {
        label: '行動支付',
        color: '#7a5fa8',
        bg: 'rgba(122, 95, 168, 0.12)',
        icon: <Smartphone size={16} />
    }
};

const SettlementRow: React.FC<{ record: SettlementRecord }> = ({ record }) => {
    const [expanded, setExpanded] = useState(false);
    const pm = paymentInfo[record.paymentMethod] || paymentInfo.cash;

    return (
        <div
            style={{
                background: 'rgba(255,255,255,0.7)',
                borderRadius: 14,
                border: '1px solid rgba(0,0,0,0.08)',
                boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
                overflow: 'hidden',
                transition: 'all 0.2s'
            }}
        >
            <div
                onClick={() => record.items && record.items.length > 0 && setExpanded(!expanded)}
                style={{
                    display: 'flex', alignItems: 'center', gap: 12, padding: '14px 16px',
                    cursor: record.items && record.items.length > 0 ? 'pointer' : 'default'
                }}
            >
                {/* 類型圖示 */}
                <div style={{
                    width: 40, height: 40, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center',
                    background: record.type === 'dine-in' ? 'rgba(74, 124, 89, 0.15)' : 'rgba(58, 111, 168, 0.15)',
                    color: record.type === 'dine-in' ? '#4a7c59' : '#3a6fa8',
                    flexShrink: 0
                }}>
                    {record.type === 'dine-in' ? <Coffee size={20} /> : <ShoppingBag size={20} />}
                </div>

                {/* 主要資訊 */}
                <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 3 }}>
                        <span style={{ fontWeight: 700, fontSize: 16, color: '#2d2d2d' }}>{record.customerName}</span>
                        {record.tableInfo && (
                            <span style={{ fontSize: 12, color: '#888', background: 'rgba(0,0,0,0.06)', padding: '2px 8px', borderRadius: 6 }}>
                                {record.tableInfo}
                            </span>
                        )}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: '#888' }}>
                        <span>{record.time}</span>
                        <span>·</span>
                        <span style={{
                            display: 'flex', alignItems: 'center', gap: 4,
                            color: pm.color, background: pm.bg,
                            padding: '2px 8px', borderRadius: 6, fontWeight: 600
                        }}>
                            {pm.icon} {pm.label}
                        </span>
                        {record.items && record.items.length > 0 && (
                            <span>{record.items.reduce((s, i) => s + i.quantity, 0)} 項</span>
                        )}
                    </div>
                </div>

                {/* 金額 */}
                <div style={{ textAlign: 'right', flexShrink: 0 }}>
                    <div style={{ fontSize: 22, fontWeight: 900, color: '#2d4a3a' }}>
                        NT$ {record.amount.toLocaleString()}
                    </div>
                </div>

                {/* 展開箭頭 */}
                {record.items && record.items.length > 0 && (
                    <div style={{ color: '#aaa', flexShrink: 0 }}>
                        {expanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                    </div>
                )}
            </div>

            {/* 展開明細 */}
            {expanded && record.items && (
                <div style={{ padding: '0 16px 14px', borderTop: '1px solid rgba(0,0,0,0.06)' }}>
                    <div style={{ paddingTop: 10, display: 'flex', flexDirection: 'column' as const, gap: 4 }}>
                        {record.items.map((item, idx) => (
                            <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, color: '#555' }}>
                                <span>{item.name} × {item.quantity}</span>
                                <span style={{ fontWeight: 600 }}>NT$ {(item.price * item.quantity).toLocaleString()}</span>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};

export const SettlementPanel: React.FC = () => {
    const { settlements, cashDrawer, setCashDrawer, performDailySettlement } = useAppStore();
    const [floatInput, setFloatInput] = useState(cashDrawer.openingFloat === 0 ? '' : String(cashDrawer.openingFloat));
    const [isEditingFloat, setIsEditingFloat] = useState(false);
    const [showSettlementConfirm, setShowSettlementConfirm] = useState(false);
    const [showHistoryModal, setShowHistoryModal] = useState(false);

    // 今日統計
    const today = new Date().toISOString().split('T')[0];
    const todaySettlements = settlements.filter(s => s.date === today);
    const totalRevenue = todaySettlements.reduce((sum, s) => sum + s.amount, 0);
    const dineInCount = todaySettlements.filter(s => s.type === 'dine-in').length;
    const takeawayCount = todaySettlements.filter(s => s.type === 'takeaway').length;
    const cashRevenue = todaySettlements.filter(s => s.paymentMethod === 'cash').reduce((sum, s) => sum + s.amount, 0);
    const cardRevenue = todaySettlements.filter(s => s.paymentMethod === 'card').reduce((sum, s) => sum + s.amount, 0);
    const mobileRevenue = todaySettlements.filter(s => s.paymentMethod === 'mobile').reduce((sum, s) => sum + s.amount, 0);
    const cashTotal = cashDrawer.openingFloat + cashRevenue;

    const handleSaveFloat = () => {
        const val = parseInt(floatInput) || 0;
        setCashDrawer(val);
        setIsEditingFloat(false);
    };

    // KPI 卡片
    const kpis = [
        { label: '今日總營收', value: `NT$ ${totalRevenue.toLocaleString()}`, color: '#4a7c59', bg: 'rgba(74,124,89,0.1)', icon: <TrendingUp size={20} /> },
        { label: '總客單數', value: `${dineInCount + takeawayCount} 單`, color: '#3a6fa8', bg: 'rgba(58,111,168,0.1)', icon: <Users size={20} /> },
        { label: '現金收入', value: `NT$ ${cashRevenue.toLocaleString()}`, color: '#7a5fa8', bg: 'rgba(122,95,168,0.1)', icon: <Banknote size={20} /> },
        { label: '現金總額', value: `NT$ ${cashTotal.toLocaleString()}`, color: '#c47c2b', bg: 'rgba(196,124,43,0.1)', icon: <Wallet size={20} /> },
    ];

    return (
        <div className="floor-plan-container glass-panel flex-col flex-1 h-full" style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>

            {/* 頂部標題 */}
            <div style={{ padding: '16px 24px', borderBottom: '1px solid var(--border-glass)', backgroundColor: 'rgba(255,255,255,0.4)', flexShrink: 0 }}>
                <h2 style={{ fontSize: 22, fontWeight: 700, margin: 0, display: 'flex', alignItems: 'center', gap: 8, color: 'var(--text-primary)' }}>
                    <DollarSign size={24} color="var(--accent-primary)" /> 當日營業結算
                </h2>
                <p style={{ fontSize: 13, color: 'var(--text-secondary)', margin: '4px 0 0' }}>
                    {new Date().toLocaleDateString('zh-TW', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' })}
                </p>
            </div>

            {/* KPI 列 */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10, padding: '14px 20px', flexShrink: 0 }}>
                {kpis.map(kpi => (
                    <div key={kpi.label} style={{
                        background: kpi.bg, borderRadius: 14, padding: '14px 16px',
                        border: `1px solid ${kpi.color}22`, display: 'flex', flexDirection: 'column' as const, gap: 6
                    }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: kpi.color }}>
                            {kpi.icon}
                            <span style={{ fontSize: 12, fontWeight: 600 }}>{kpi.label}</span>
                        </div>
                        <div style={{ fontSize: 19, fontWeight: 900, color: kpi.color }}>{kpi.value}</div>
                    </div>
                ))}
            </div>

            {/* 主體兩欄 */}
            <div style={{ flex: 1, display: 'grid', gridTemplateColumns: '300px 1fr', gap: 16, padding: '0 20px 20px', overflow: 'hidden', minHeight: 0 }}>

                {/* 左欄：現金抽屜管理 */}
                <div style={{ display: 'flex', flexDirection: 'column' as const, gap: 12, overflowY: 'auto' }}>
                    {/* 備用金設定 */}
                    <div style={{ background: 'rgba(255,255,255,0.75)', borderRadius: 16, padding: 18, border: '1px solid rgba(0,0,0,0.08)', boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
                            <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: '#2d2d2d', display: 'flex', alignItems: 'center', gap: 6 }}>
                                <Calculator size={17} color="#c47c2b" /> 現金抽屜管理
                            </h3>
                        </div>

                        <div style={{ marginBottom: 12 }}>
                            <label style={{ fontSize: 12, color: '#888', display: 'block', marginBottom: 6 }}>今日備用金（開門前設定）</label>
                            {isEditingFloat ? (
                                <div style={{ display: 'flex', gap: 8 }}>
                                    <input
                                        type="number"
                                        value={floatInput}
                                        onChange={e => setFloatInput(e.target.value)}
                                        onKeyDown={e => e.key === 'Enter' && handleSaveFloat()}
                                        autoFocus
                                        placeholder="輸入備用金金額"
                                        style={{ flex: 1, padding: '10px 12px', borderRadius: 10, border: '1.5px solid #c47c2b', fontSize: 15, fontWeight: 600, outline: 'none', background: 'white' }}
                                    />
                                    <button onClick={handleSaveFloat} style={{ width: 40, background: '#4a7c59', color: 'white', border: 'none', borderRadius: 10, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                        <Check size={18} />
                                    </button>
                                </div>
                            ) : (
                                <div
                                    onClick={() => setIsEditingFloat(true)}
                                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 14px', borderRadius: 10, background: 'rgba(196,124,43,0.08)', border: '1.5px dashed rgba(196,124,43,0.4)', cursor: 'pointer' }}
                                >
                                    <span style={{ fontSize: 20, fontWeight: 800, color: '#c47c2b' }}>NT$ {cashDrawer.openingFloat.toLocaleString()}</span>
                                    <Edit3 size={16} color="#c47c2b" />
                                </div>
                            )}
                            {cashDrawer.floatSetAt && <p style={{ fontSize: 11, color: '#aaa', margin: '4px 0 0' }}>設定時間：{cashDrawer.floatSetAt}</p>}
                        </div>

                        {/* 現金收支明細 */}
                        <div style={{ borderTop: '1px solid rgba(0,0,0,0.07)', paddingTop: 12, display: 'flex', flexDirection: 'column' as const, gap: 8 }}>
                            {[
                                { label: '備用金', value: cashDrawer.openingFloat, color: '#c47c2b' },
                                { label: '+ 現金收入', value: cashRevenue, color: '#4a7c59' },
                            ].map(row => (
                                <div key={row.label} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14 }}>
                                    <span style={{ color: '#888' }}>{row.label}</span>
                                    <span style={{ fontWeight: 700, color: row.color }}>NT$ {row.value.toLocaleString()}</span>
                                </div>
                            ))}
                            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 14px', background: 'rgba(74,124,89,0.1)', borderRadius: 10, marginTop: 4 }}>
                                <span style={{ fontWeight: 700, fontSize: 14, color: '#2d4a3a' }}>= 現金總額</span>
                                <span style={{ fontWeight: 900, fontSize: 22, color: '#2d4a3a' }}>NT$ {cashTotal.toLocaleString()}</span>
                            </div>
                        </div>
                    </div>

                    {/* 付款方式分明細 */}
                    <div style={{ background: 'rgba(255,255,255,0.75)', borderRadius: 16, padding: 18, border: '1px solid rgba(0,0,0,0.08)', boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }}>
                        <h3 style={{ margin: '0 0 12px', fontSize: 15, fontWeight: 700, color: '#2d2d2d' }}>付款方式統計</h3>
                        {[
                            { key: 'cash', label: '現金', value: cashRevenue },
                            { key: 'card', label: '信用卡', value: cardRevenue },
                            { key: 'mobile', label: '行動支付', value: mobileRevenue },
                        ].map(item => {
                            const pm = paymentInfo[item.key];
                            return (
                                <div key={item.key} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 12px', borderRadius: 10, background: pm.bg, marginBottom: 8 }}>
                                    <span style={{ display: 'flex', alignItems: 'center', gap: 6, color: pm.color, fontWeight: 600, fontSize: 14 }}>
                                        {pm.icon} {pm.label}
                                    </span>
                                    <span style={{ fontWeight: 800, color: pm.color, fontSize: 16 }}>NT$ {item.value.toLocaleString()}</span>
                                </div>
                            );
                        })}

                        {/* 內用/外帶拆分 */}
                        <div style={{ borderTop: '1px solid rgba(0,0,0,0.07)', paddingTop: 12, marginTop: 4 }}>
                            <div style={{ display: 'flex', gap: 8 }}>
                                <div style={{ flex: 1, background: 'rgba(74,124,89,0.1)', borderRadius: 10, padding: '10px 12px', textAlign: 'center' as const }}>
                                    <Coffee size={18} color="#4a7c59" style={{ margin: '0 auto 4px' }} />
                                    <div style={{ fontSize: 11, color: '#888' }}>內用</div>
                                    <div style={{ fontWeight: 800, fontSize: 18, color: '#4a7c59' }}>{dineInCount} 單</div>
                                </div>
                                <div style={{ flex: 1, background: 'rgba(58,111,168,0.1)', borderRadius: 10, padding: '10px 12px', textAlign: 'center' as const }}>
                                    <ShoppingBag size={18} color="#3a6fa8" style={{ margin: '0 auto 4px' }} />
                                    <div style={{ fontSize: 11, color: '#888' }}>外帶</div>
                                    <div style={{ fontWeight: 800, fontSize: 18, color: '#3a6fa8' }}>{takeawayCount} 單</div>
                                </div>
                            </div>
                        </div>
                    </div>


                    {/* 日結按鈕 */}
                    <div style={{ background: 'rgba(255,255,255,0.75)', borderRadius: 16, padding: 18, border: '1px solid rgba(0,0,0,0.08)', boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }}>
                        <button
                            onClick={() => setShowSettlementConfirm(true)}
                            style={{
                                width: '100%', padding: '14px 0', fontSize: 17, fontWeight: 800,
                                background: 'linear-gradient(135deg, #c47c2b, #d4963a)', color: 'white',
                                border: 'none', borderRadius: 12, cursor: 'pointer',
                                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                                boxShadow: '0 4px 15px rgba(196,124,43,0.3)',
                                transition: 'all 0.2s'
                            }}
                        >
                            <Archive size={20} /> 執行日結
                        </button>
                        <p style={{ fontSize: 11, color: '#aaa', margin: '8px 0 0', textAlign: 'center' as const }}>
                            日結後將歸檔今日記錄並重置所有資料
                        </p>
                    </div>

                    {/* 歷史報表按鈕 */}
                    <button
                        onClick={() => setShowHistoryModal(true)}
                        style={{
                            width: '100%', padding: '13px 0', fontSize: 15, fontWeight: 700,
                            background: 'rgba(255,255,255,0.75)', color: '#3a6fa8',
                            border: '1.5px solid rgba(58,111,168,0.25)', borderRadius: 12, cursor: 'pointer',
                            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                            boxShadow: '0 2px 8px rgba(58,111,168,0.1)',
                            transition: 'all 0.2s',
                        }}
                        onMouseEnter={e => { e.currentTarget.style.background = 'rgba(58,111,168,0.08)'; e.currentTarget.style.borderColor = 'rgba(58,111,168,0.4)'; }}
                        onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.75)'; e.currentTarget.style.borderColor = 'rgba(58,111,168,0.25)'; }}
                    >
                        <BarChart3 size={18} /> 📊 查看歷史報表
                    </button>
                </div>

                {/* 右欄：消費明細列表 */}
                <div style={{ display: 'flex', flexDirection: 'column' as const, gap: 8, overflowY: 'auto' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4, flexShrink: 0 }}>
                        <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: '#2d2d2d' }}>
                            今日消費明細 <span style={{ fontSize: 13, fontWeight: 500, color: '#888' }}>（點擊可展開查看菜品）</span>
                        </h3>
                        <span style={{ fontSize: 12, color: '#aaa' }}>{todaySettlements.length} 筆</span>
                    </div>

                    {todaySettlements.length === 0 ? (
                        <div style={{ flex: 1, display: 'flex', flexDirection: 'column' as const, alignItems: 'center', justifyContent: 'center', color: '#bbb', gap: 12 }}>
                            <DollarSign size={48} style={{ opacity: 0.3 }} />
                            <p style={{ margin: 0, fontSize: 15 }}>今日尚無結帳紀錄</p>
                            <p style={{ margin: 0, fontSize: 13 }}>完成第一筆結帳後，明細將顯示在此</p>
                        </div>
                    ) : (
                        todaySettlements.map(record => (
                            <SettlementRow key={record.id} record={record} />
                        ))
                    )}
                </div>
            </div>

            {/* 日結確認 Modal */}
            {showSettlementConfirm && (
                <div style={{ position: 'fixed', inset: 0, zIndex: 99999, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(4px)' }}>
                    <div style={{ background: '#f5f0eb', color: '#3d3d3d', borderRadius: 20, boxShadow: '0 25px 50px rgba(0,0,0,0.25)', width: '90vw', maxWidth: 460, padding: '28px 32px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
                            <div style={{ width: 44, height: 44, borderRadius: 12, background: 'rgba(196,124,43,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                <AlertTriangle size={24} color="#c47c2b" />
                            </div>
                            <h3 style={{ margin: 0, fontSize: 22, fontWeight: 800, color: '#2d2d2d' }}>確認執行日結？</h3>
                        </div>

                        <div style={{ background: 'rgba(196,124,43,0.08)', borderRadius: 12, padding: '14px 18px', marginBottom: 16, border: '1px solid rgba(196,124,43,0.2)' }}>
                            <p style={{ margin: '0 0 8px', fontSize: 14, fontWeight: 600, color: '#c47c2b' }}>日結後將執行以下動作：</p>
                            <ul style={{ margin: 0, paddingLeft: 20, fontSize: 14, color: '#555', lineHeight: 1.8 }}>
                                <li>今日 <strong>{todaySettlements.length}</strong> 筆結帳記錄歸檔（NT$ {totalRevenue.toLocaleString()}）</li>
                                <li>清空所有候位 / 訂位名單</li>
                                <li>清空所有桌位上的顧客</li>
                                <li>清空所有外帶訂單</li>
                                <li>重置現金抽屜與流水號</li>
                            </ul>
                        </div>

                        <p style={{ margin: '0 0 20px', fontSize: 13, color: '#999' }}>
                            ⚠️ 此操作不可撤回，歸檔資料將保存在歷史記錄中
                        </p>

                        <div style={{ display: 'flex', gap: 10 }}>
                            <button
                                onClick={() => setShowSettlementConfirm(false)}
                                style={{ flex: 1, padding: '14px 0', fontSize: 16, fontWeight: 700, background: '#b8ad9f', color: 'white', border: 'none', borderRadius: 12, cursor: 'pointer' }}
                            >
                                取消
                            </button>
                            <button
                                onClick={() => { performDailySettlement(); setShowSettlementConfirm(false); }}
                                style={{ flex: 1, padding: '14px 0', fontSize: 16, fontWeight: 700, background: 'linear-gradient(135deg, #c47c2b, #d4963a)', color: 'white', border: 'none', borderRadius: 12, cursor: 'pointer', boxShadow: '0 4px 15px rgba(196,124,43,0.3)' }}
                            >
                                確認日結
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* 歷史報表 Modal */}
            {showHistoryModal && (
                <RevenueHistoryModal onClose={() => setShowHistoryModal(false)} />
            )}
        </div>
    );
};
