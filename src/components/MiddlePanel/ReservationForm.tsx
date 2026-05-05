/* eslint-disable react-hooks/set-state-in-effect */
import React, { useState, useEffect } from 'react';
import { useAppStore } from '../../store/useStore';
import { DineInOrderingModal } from './FloorPlan';
import { Users, Phone, FileText, Search, CalendarDays, Baby, UserPlus, MenuSquare, Edit2, X } from 'lucide-react';

// Mock Members Data (shared logic)
const mockMembers = [
    { phone: '0912345678', name: '王先生', notes: '常客，喜歡靠窗座位、喝熱茶' },
    { phone: '0987654321', name: '林小姐', notes: '對蝦子過敏，需要嬰兒餐具' },
    { phone: '0955111222', name: '陳太太', notes: '每週五固定來訪，全素' },
];

export const ReservationForm: React.FC = () => {
    const {
        waitlist,
        addCustomerToWaitlist,
        updateCustomerInWaitlist,
        isReservationFormOpen,
        editingReservationId,
        closeReservationForm
    } = useAppStore();

    // Form State
    const [phone, setPhone] = useState('');
    const [name, setName] = useState('');
    const [notes, setNotes] = useState('');
    const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
    const [time, setTime] = useState('18:00');
    const [adults, setAdults] = useState(2);
    const [children, setChildren] = useState(0);
    const [highchairs, setHighchairs] = useState(0);

    // 新版點餐 Modal 狀態
    const [orderingModal, setOrderingModal] = useState<{ customerId: string; customerName: string; customerSeqNo: string; initialCart: any[]; } | null>(null);

    // Initialize form when opened or editing ID changes
    useEffect(() => {
        if (isReservationFormOpen) {
            if (editingReservationId) {
                const customer = waitlist.find(c => c.id === editingReservationId);
                if (customer) {
                    setPhone(customer.phone);
                    setName(customer.name);
                    setNotes(customer.notes || '');
                    setDate(customer.date || new Date().toISOString().split('T')[0]);
                    setTime(customer.time || '18:00');
                    setAdults(customer.peopleCount.adults);
                    setChildren(customer.peopleCount.children);
                    setHighchairs(customer.peopleCount.highchairs);
                }
            } else {
                setPhone('');
                setName('');
                setNotes('');
                setDate(new Date().toISOString().split('T')[0]);
                setTime('18:00');
                setAdults(2);
                setChildren(0);
                setHighchairs(0);
            }
        }
    }, [isReservationFormOpen, editingReservationId, waitlist]);

    const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const val = e.target.value;
        setPhone(val);

        if (val.length >= 4 && !editingReservationId) { // Auto search after 4 digits
            const member = mockMembers.find(m => m.phone.includes(val));
            if (member && val === member.phone) {
                setName(member.name);
                setNotes(member.notes);
            }
        }
    };

    const buildPayload = () => ({
        name: name || '未命名',
        phone,
        date,
        time,
        peopleCount: { adults, children, highchairs },
        notes
    });

    const handleAddWaitlist = (e: React.FormEvent) => {
        e.preventDefault();

        const payload = buildPayload();

        if (editingReservationId) {
            updateCustomerInWaitlist(editingReservationId, payload);
        } else {
            addCustomerToWaitlist(payload);
        }

        closeReservationForm();
    };

    const isToday = () => {
        const today = new Date().toISOString().split('T')[0];
        return date === today;
    };

    return (
        <div className="floor-plan-container glass-panel flex-col flex-1 h-full" style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
            <div className="flex items-center justify-between" style={{ padding: '16px 24px', borderBottom: '1px solid var(--border-glass)', backgroundColor: 'rgba(255, 255, 255, 0.4)', flexShrink: 0 }}>
                <h3 className="font-bold flex items-center gap-2" style={{ fontSize: '24px', color: 'var(--text-primary)', margin: 0 }}>
                    {editingReservationId ? <Edit2 size={24} color="var(--accent-primary)" /> : <UserPlus size={24} color="var(--accent-primary)" />}
                    {editingReservationId ? '編輯候位單' : '新增訂位 / 候位'}
                </h3>
                <button
                    onClick={closeReservationForm}
                    className="btn btn-ghost text-secondary"
                    style={{ padding: '8px', cursor: 'pointer', transition: 'transform 0.2s', border: 'none' }}
                    onMouseOver={(e) => (e.currentTarget.style.transform = 'rotate(90deg)')}
                    onMouseOut={(e) => (e.currentTarget.style.transform = 'rotate(0deg)')}
                    type="button"
                >
                    <X size={24} />
                </button>
            </div>

            <div className="flex-1" style={{ overflowY: 'auto', padding: '20px 24px' }}>
                <form onSubmit={handleAddWaitlist} style={{ display: 'flex', flexDirection: 'column', height: '100%', maxWidth: '1024px', margin: '0 auto' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: '24px', flex: 1, minHeight: 0 }}>

                    {/* 左欄：時間、人數、顧客資訊（濃縮） */}
                    <div className="flex flex-col gap-4" style={{ overflowY: 'auto' }}>

                        {/* 時間與日期 */}
                        <div>
                            <h4 className="font-bold flex items-center gap-2 text-text-primary" style={{ margin: 0, paddingBottom: '8px', borderBottom: '1px solid var(--border-glass)', marginBottom: '12px' }}>
                                <CalendarDays size={18} color="var(--accent-primary)" /> 時間與日期
                            </h4>
                            <div className="flex gap-3">
                                <div className="flex-1">
                                    <label className="text-sm font-bold text-secondary" style={{ display: 'block', marginBottom: '6px' }}>日期</label>
                                    <input type="date" className="input-base" style={{ width: '100%' }} value={date} onChange={e => setDate(e.target.value)} required />
                                </div>
                                <div className="flex-1">
                                    <label className="text-sm font-bold text-secondary" style={{ display: 'block', marginBottom: '6px' }}>時間</label>
                                    <input type="time" className="input-base" style={{ width: '100%' }} value={time} onChange={e => setTime(e.target.value)} required />
                                </div>
                            </div>
                        </div>

                        {/* 人數配置 */}
                        <div>
                            <h4 className="font-bold flex items-center gap-2 text-text-primary" style={{ margin: 0, paddingBottom: '8px', borderBottom: '1px solid var(--border-glass)', marginBottom: '12px' }}>
                                <Users size={18} color="var(--accent-primary)" /> 人數配置
                            </h4>
                            <div className="flex gap-2 mb-3">
                                <div className="flex-1 min-w-0 flex-col items-center justify-center" style={{ backgroundColor: 'rgba(245, 243, 239, 0.6)', padding: '12px 8px', borderRadius: '12px', border: '1px solid var(--border-glass)' }}>
                                    <span className="text-sm font-bold text-secondary" style={{ display: 'block', textAlign: 'center', marginBottom: '10px' }}>大人</span>
                                    <div className="flex items-center justify-center gap-2">
                                        <button type="button" className="btn btn-ghost" style={{ minWidth: '36px', height: '36px', padding: '0 4px', backgroundColor: 'white', borderRadius: '50%', border: '1px solid var(--border-glass)', fontSize: '20px', flexShrink: 0 }} onClick={() => setAdults(Math.max(1, adults - 1))}>-</button>
                                        <span className="font-bold text-center" style={{ fontSize: '22px', minWidth: '24px', flexShrink: 0 }}>{adults}</span>
                                        <button type="button" className="btn btn-ghost" style={{ minWidth: '36px', height: '36px', padding: '0 4px', backgroundColor: 'white', borderRadius: '50%', border: '1px solid var(--border-glass)', fontSize: '20px', flexShrink: 0 }} onClick={() => setAdults(adults + 1)}>+</button>
                                    </div>
                                </div>
                                <div className="flex-1 min-w-0 flex-col items-center justify-center" style={{ backgroundColor: 'rgba(245, 243, 239, 0.6)', padding: '12px 8px', borderRadius: '12px', border: '1px solid var(--border-glass)' }}>
                                    <span className="text-sm font-bold text-secondary" style={{ display: 'block', textAlign: 'center', marginBottom: '10px' }}>小孩</span>
                                    <div className="flex items-center justify-center gap-2">
                                        <button type="button" className="btn btn-ghost" style={{ minWidth: '36px', height: '36px', padding: '0 4px', backgroundColor: 'white', borderRadius: '50%', border: '1px solid var(--border-glass)', fontSize: '20px', flexShrink: 0 }} onClick={() => setChildren(Math.max(0, children - 1))}>-</button>
                                        <span className="font-bold text-center" style={{ fontSize: '22px', minWidth: '24px', flexShrink: 0 }}>{children}</span>
                                        <button type="button" className="btn btn-ghost" style={{ minWidth: '36px', height: '36px', padding: '0 4px', backgroundColor: 'white', borderRadius: '50%', border: '1px solid var(--border-glass)', fontSize: '20px', flexShrink: 0 }} onClick={() => setChildren(children + 1)}>+</button>
                                    </div>
                                </div>
                            </div>

                            <div className="flex items-center justify-between" style={{ backgroundColor: 'rgba(245, 243, 239, 0.6)', padding: '12px', borderRadius: '12px', border: '1px solid var(--border-glass)', gap: '8px', flexWrap: 'wrap' }}>
                                <label className="font-bold flex items-center gap-2 text-secondary" style={{ margin: 0, flexShrink: 0 }}><Baby size={20} color="var(--accent-warning)" /> 兒童座椅需求</label>
                                <div className="flex items-center gap-2" style={{ flexShrink: 0 }}>
                                    <button type="button" className="btn btn-ghost" style={{ minWidth: '36px', height: '36px', padding: '0 4px', backgroundColor: 'white', borderRadius: '50%', border: '1px solid var(--border-glass)', fontSize: '20px' }} onClick={() => setHighchairs(Math.max(0, highchairs - 1))}>-</button>
                                    <span className="font-bold text-center" style={{ fontSize: '20px', minWidth: '24px' }}>{highchairs}</span>
                                    <button type="button" className="btn btn-ghost" style={{ minWidth: '36px', height: '36px', padding: '0 4px', backgroundColor: 'white', borderRadius: '50%', border: '1px solid var(--border-glass)', fontSize: '20px' }} onClick={() => setHighchairs(highchairs + 1)}>+</button>
                                </div>
                            </div>
                        </div>

                        {/* 顧客資訊（濃縮版） */}
                        <div>
                            <h4 className="font-bold flex items-center gap-2 text-text-primary" style={{ margin: 0, paddingBottom: '8px', borderBottom: '1px solid var(--border-glass)', marginBottom: '12px' }}>
                                <FileText size={18} color="var(--accent-primary)" /> 顧客資訊
                            </h4>
                            <div className="flex gap-3 mb-3">
                                <div className="flex-1">
                                    <label className="text-xs font-bold flex items-center gap-1 text-secondary" style={{ marginBottom: '4px' }}><Phone size={14} /> 聯絡人手機</label>
                                    <div style={{ position: 'relative' }}>
                                        <div style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', display: 'flex', alignItems: 'center' }}>
                                            <Search size={14} color="var(--text-secondary)" />
                                        </div>
                                        <input
                                            type="tel"
                                            className="input-base"
                                            style={{ paddingLeft: '34px', paddingBottom: '10px', paddingTop: '10px', fontSize: '15px', width: '100%', outline: 'none', backgroundColor: 'rgba(255,255,255,0.8)' }}
                                            placeholder="手機號碼"
                                            value={phone}
                                            onChange={handlePhoneChange}
                                        />
                                    </div>
                                </div>
                                <div className="flex-1">
                                    <label className="text-xs font-bold flex items-center gap-1 text-secondary" style={{ marginBottom: '4px' }}><UserPlus size={14} /> 顧客姓名</label>
                                    <input
                                        type="text"
                                        className="input-base"
                                        style={{ paddingBottom: '10px', paddingTop: '10px', fontSize: '15px', width: '100%', outline: 'none', backgroundColor: 'rgba(255,255,255,0.8)' }}
                                        placeholder="姓名"
                                        value={name}
                                        onChange={e => setName(e.target.value)}
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="text-xs font-bold flex items-center gap-1 text-secondary" style={{ marginBottom: '4px' }}><FileText size={14} /> 消費習慣與備註</label>
                                <textarea
                                    className="input-base"
                                    style={{ paddingBottom: '8px', paddingTop: '8px', fontSize: '14px', width: '100%', resize: 'none', outline: 'none', backgroundColor: 'rgba(255,255,255,0.8)', minHeight: '60px', maxHeight: '100px' }}
                                    placeholder="備註（例如：過敏、特殊安排...）"
                                    value={notes}
                                    onChange={e => setNotes(e.target.value)}
                                />
                            </div>
                        </div>
                    </div>

                    {/* 右欄：已點餐點清單 */}
                    <div className="flex flex-col" style={{ gap: '0', border: '1px solid var(--border-glass)', borderRadius: '12px', overflow: 'hidden', backgroundColor: 'rgba(255,255,255,0.3)' }}>
                        <h4 className="font-bold flex items-center gap-2 text-text-primary" style={{ margin: 0, padding: '12px 16px', borderBottom: '1px solid var(--border-glass)', backgroundColor: 'rgba(255,255,255,0.5)' }}>
                            <MenuSquare size={18} color="var(--accent-primary)" /> 已點餐點
                            {(() => {
                                const customer = editingReservationId ? waitlist.find(c => c.id === editingReservationId) : null;
                                const orders = customer?.orders || [];
                                const totalItems = orders.reduce((s: number, i: any) => s + i.quantity, 0);
                                return totalItems > 0 ? (
                                    <span style={{ fontSize: 13, fontWeight: 700, background: 'var(--accent-primary)', color: '#222', padding: '2px 10px', borderRadius: 12, marginLeft: 'auto' }}>
                                        {totalItems} 項
                                    </span>
                                ) : null;
                            })()}
                        </h4>
                        <div style={{ flex: 1, overflowY: 'auto', padding: '12px 16px' }}>
                            {(() => {
                                const customer = editingReservationId ? waitlist.find(c => c.id === editingReservationId) : null;
                                const orders = customer?.orders || [];
                                if (orders.length === 0) {
                                    return (
                                        <div className="flex flex-col items-center justify-center text-secondary" style={{ padding: '48px 0', opacity: 0.5 }}>
                                            <MenuSquare size={48} style={{ marginBottom: 12 }} />
                                            <p style={{ fontSize: 15, margin: 0 }}>尚未點餐</p>
                                            <p style={{ fontSize: 13, margin: '4px 0 0' }}>點擊下方「預約餐點」開始點餐</p>
                                        </div>
                                    );
                                }
                                const totalAmount = orders.reduce((s: number, i: any) => s + i.price * i.quantity, 0);
                                return (
                                    <div className="flex flex-col gap-2">
                                        {orders.map((item: any, idx: number) => (
                                            <div key={item.id || idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', padding: '10px 12px', backgroundColor: 'rgba(255,255,255,0.6)', borderRadius: 10, border: '1px solid var(--border-glass)', gap: 8 }}>
                                                <div style={{ flex: 1, minWidth: 0 }}>
                                                    <div className="font-bold" style={{ fontSize: 15, lineHeight: 1.3 }}>{item.baseName || item.name}</div>
                                                    {item.notes && item.notes.length > 0 && (
                                                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 4 }}>
                                                            {(Array.isArray(item.notes) ? item.notes : [item.notes]).map((note: string, nIdx: number) => (
                                                                <span key={nIdx} style={{ fontSize: 12, padding: '1px 8px', borderRadius: 6, backgroundColor: 'rgba(0,0,0,0.06)', border: '1px solid var(--border-glass)', color: 'var(--text-secondary)' }}>
                                                                    {note}
                                                                </span>
                                                            ))}
                                                        </div>
                                                    )}
                                                </div>
                                                <div style={{ textAlign: 'right', flexShrink: 0 }}>
                                                    <div className="font-bold" style={{ fontSize: 15, color: 'var(--accent-primary)' }}>${item.price * item.quantity}</div>
                                                    <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>x{item.quantity}</div>
                                                </div>
                                            </div>
                                        ))}
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 12px', borderTop: '2px solid var(--border-glass)', marginTop: 4, fontWeight: 700 }}>
                                            <span style={{ fontSize: 15, color: 'var(--text-secondary)' }}>合計</span>
                                            <span style={{ fontSize: 20, color: 'var(--accent-primary)' }}>${totalAmount}</span>
                                        </div>
                                    </div>
                                );
                            })()}
                        </div>
                    </div>

                    </div>

                    {/* 底部按鈕 */}
                    <div className="flex gap-3 pt-3 mt-4" style={{ borderTop: '1px solid var(--border-glass)', flexShrink: 0 }}>
                        <button
                            type="button"
                            className="btn btn-secondary flex-1 flex items-center justify-center gap-2"
                            style={{ padding: '14px', border: '1px solid var(--border-glass)', boxShadow: 'var(--shadow-sm)', whiteSpace: 'nowrap', fontSize: '16px' }}
                            onClick={() => {
                                if (editingReservationId) {
                                    // 編輯模式：先儲存變更，再打開新版點餐 Modal
                                    updateCustomerInWaitlist(editingReservationId, buildPayload());
                                    const customer = useAppStore.getState().waitlist.find(c => c.id === editingReservationId);
                                    if (customer) {
                                        setOrderingModal({
                                            customerId: customer.id,
                                            customerName: customer.name,
                                            customerSeqNo: customer.seqNo || '---',
                                            initialCart: customer.orders || [],
                                        });
                                    }
                                } else {
                                    // 新增模式：先自動儲存，再打開新版點餐 Modal
                                    const payload = buildPayload();
                                    addCustomerToWaitlist(payload);
                                    const newWaitlist = useAppStore.getState().waitlist;
                                    const newCustomer = newWaitlist[newWaitlist.length - 1];
                                    if (newCustomer) {
                                        setOrderingModal({
                                            customerId: newCustomer.id,
                                            customerName: newCustomer.name,
                                            customerSeqNo: newCustomer.seqNo || '---',
                                            initialCart: newCustomer.orders || [],
                                        });
                                    }
                                }
                            }}
                            title={!isToday() ? "只能於當日預約時點餐" : ""}
                            disabled={!isToday()}
                        >
                            <MenuSquare size={20} /> 預約餐點
                        </button>
                        <button type="submit" className="btn btn-primary flex-1" style={{ padding: '14px', boxShadow: 'var(--shadow-md)', fontSize: '16px', fontWeight: 'bold' }}>
                            {editingReservationId ? '儲存變更' : '確認新增'}
                        </button>
                    </div>
                </form>
            </div>

            {/* 新版點餐 Modal */}
            {orderingModal && (
                <DineInOrderingModal
                    tableId="waitlist"
                    tableName="候位區"
                    customerId={orderingModal.customerId}
                    customerName={orderingModal.customerName}
                    customerSeqNo={orderingModal.customerSeqNo}
                    initialCart={orderingModal.initialCart}
                    onClose={() => setOrderingModal(null)}
                />
            )}
        </div>
    );
};
