import React, { useState, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useAppStore } from '../../store/useStore';
import type { TakeawayOrder, PaymentMethod, PrintType } from '../../store/useStore';
import { Clock, ShoppingBag, X, Phone, User, Trash2, Plus, Minus, ShoppingCart, ChevronRight, Search, PenTool, Banknote, CreditCard, Smartphone, Edit3, UserPlus, BookOpen, FileText, ChevronUp, ChevronDown } from 'lucide-react';

/* ═══════════════════════════════════════════════════
   Helper: 訂單狀態顏色
   ═══════════════════════════════════════════════════ */
const getStatusColor = (orderStatus: TakeawayOrder['orderStatus']) => {
    switch (orderStatus) {
        case 'paid': return 'var(--accent-info, #6b9ec2)';
        case 'ordered': return 'var(--accent-success, #7eb89a)';
        default: return 'var(--accent-danger, #c47b7b)';
    }
};

/* ═══════════════════════════════════════════════════
   可取餐訂單 Modal — 左右雙欄佈局（左：資訊 / 右：結帳）
   ═══════════════════════════════════════════════════ */
const ReadyOrderModal = ({ order, onClose }: { order: TakeawayOrder; onClose: () => void }) => {
    const { completeTakeawayOrder } = useAppStore();
    const [receivedAmountStr, setReceivedAmountStr] = useState<string>('0');
    const [waitingForNew, setWaitingForNew] = useState(false);
    const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<PaymentMethod>('cash');
    const totalAmount = (order.items && order.items.length > 0) ? order.items.reduce((s, i) => s + i.price * i.quantity, 0) : (order.amount || 0);

    const handleCheckout = () => {
        const received = selectedPaymentMethod === 'cash' ? Number(receivedAmountStr || '0') : totalAmount;
        if (selectedPaymentMethod === 'cash' && received < totalAmount) { alert('實收金額不足！'); return; }
        completeTakeawayOrder(order.id, totalAmount, selectedPaymentMethod);
        // ─── 自動列印收據 ───
        const { printerSettings } = useAppStore.getState();
        if (printerSettings.enabled && printerSettings.autoPrint && order.items && order.items.length > 0) {
            (async () => {
                try {
                    const { printReceipt } = await import('../../services/printer');
                    const now = new Date();
                    await printReceipt(printerSettings.ip, {
                        date: now.toLocaleDateString('zh-TW'),
                        time: now.toLocaleTimeString('zh-TW', { hour: '2-digit', minute: '2-digit', hour12: false }),
                        seqNo: order.seqNo,
                        tableInfo: '外帶',
                        customerName: order.customerName,
                        items: order.items!.map(i => ({ name: i.name, quantity: i.quantity, price: i.price, notes: i.notes })),
                        totalAmount,
                        paymentMethod: selectedPaymentMethod,
                        receivedAmount: selectedPaymentMethod === 'cash' ? received : undefined,
                        changeAmount: selectedPaymentMethod === 'cash' ? Math.max(0, received - totalAmount) : undefined,
                    });
                } catch (err) { console.warn('[Printer] 收據列印失敗:', err); }
            })();
        }
        onClose();
    };

    const numBtn = (num: string) => (
        <button key={num} onClick={() => { if (waitingForNew) { setReceivedAmountStr(num); setWaitingForNew(false); } else { setReceivedAmountStr(prev => prev === '0' ? num : prev + num); } }}
            style={{ padding: '14px 0', fontSize: 24, fontWeight: 700, background: 'white', color: '#3d3d3d', borderRadius: 10, border: '1px solid #e0d8d0', cursor: 'pointer' }}>{num}</button>
    );

    return createPortal(
        <div style={{ position: 'fixed', inset: 0, zIndex: 99999, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(4px)' }}>
            <div style={{ background: '#f5f0eb', color: '#3d3d3d', borderRadius: 24, boxShadow: '0 25px 50px rgba(0,0,0,0.25)', overflow: 'hidden', width: '95vw', maxWidth: 960, maxHeight: '95vh', display: 'flex', flexDirection: 'row' as const }}>
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column' as const, borderRight: '1px solid #e0d8d0', minWidth: 0 }}>
                    <div style={{ padding: '20px 24px 16px', background: '#ede8e3' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                            <User size={20} color="#8a8178" />
                            <span style={{ fontSize: 22, fontWeight: 900 }}>{order.customerName}</span>
                            <span style={{ fontSize: 12, fontWeight: 700, background: '#d4a96a', color: 'white', padding: '2px 8px', borderRadius: 6 }}>可取餐</span>
                            <span style={{ fontSize: 12, fontWeight: 700, background: getStatusColor(order.orderStatus), color: 'white', padding: '2px 8px', borderRadius: 6 }}>#{order.seqNo}</span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 14, color: '#8a8178' }}><Phone size={14} /> {order.phone}</div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 14, color: '#8a8178', marginTop: 4 }}><Clock size={14} /> 預計取餐：{order.time}</div>
                    </div>
                    <div style={{ flex: 1, overflowY: 'auto' as const, padding: '16px 24px' }}>
                        <div style={{ fontSize: 14, fontWeight: 700, color: '#8a8178', marginBottom: 12 }}>點餐明細</div>
                        {order.items && order.items.length > 0 ? order.items.map((item, idx) => (
                            <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 16px', marginBottom: 8, background: 'white', borderRadius: 12, border: '1px solid #e0d8d0' }}>
                                <div>
                                    <div style={{ fontWeight: 700, fontSize: 16 }}>{item.name}</div>
                                    {item.notes && <div style={{ fontSize: 12, color: '#a09788', marginTop: 2 }}>備註：{item.notes}</div>}
                                </div>
                                <div style={{ textAlign: 'right' as const }}>
                                    <div style={{ fontWeight: 700 }}>${item.price * item.quantity}</div>
                                    <div style={{ fontSize: 12, color: '#a09788' }}>x{item.quantity}</div>
                                </div>
                            </div>
                        )) : <div style={{ textAlign: 'center' as const, padding: 24, color: '#a09788' }}>共 {order.itemCount} 項餐點</div>}
                        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 16px', marginTop: 8, background: '#ede8e3', borderRadius: 12, fontWeight: 900, fontSize: 20 }}>
                            <span>合計</span><span>${totalAmount}</span>
                        </div>
                    </div>
                </div>
                <div style={{ width: 360, display: 'flex', flexDirection: 'column' as const, background: '#f5f0eb' }}>
                    <div style={{ display: 'flex', justifyContent: 'flex-end', padding: '12px 16px 0' }}>
                        <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={24} color="#8a8178" /></button>
                    </div>
                    <div style={{ padding: '8px 20px 12px', background: '#ede8e3' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}><span style={{ color: '#8a8178' }}>應收金額</span><span style={{ fontWeight: 900, fontSize: 20 }}>${totalAmount}</span></div>
                        <div style={{ background: 'white', borderRadius: 12, padding: '8px 16px', border: '2px solid #c9bfb2', marginBottom: 6 }}>
                            <div style={{ fontSize: 11, color: '#a09788' }}>實收金額</div>
                            <div style={{ fontSize: 36, fontWeight: 900, textAlign: 'right' as const }}>${receivedAmountStr}</div>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', borderRadius: 10, padding: '8px 16px', background: Number(receivedAmountStr || '0') >= totalAmount ? '#a8c5b8' : '#d4a9a9', color: Number(receivedAmountStr || '0') >= totalAmount ? '#2d4a3a' : '#5a2d2d' }}>
                            <span style={{ fontWeight: 700 }}>找零</span>
                            <span style={{ fontWeight: 900, fontSize: 22 }}>${Math.max(0, Number(receivedAmountStr || '0') - totalAmount)}</span>
                        </div>
                    </div>
                    {/* 付款方式選擇 */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 6, padding: '8px 14px', background: '#f0ebe6' }}>
                        {([['cash', <Banknote size={14} />, '現金'], ['card', <CreditCard size={14} />, '信用卡'], ['mobile', <Smartphone size={14} />, '行動支付']] as [PaymentMethod, React.ReactNode, string][]).map(([method, icon, label]) => (
                            <button key={method} onClick={() => setSelectedPaymentMethod(method)} style={{ padding: '10px 0', fontSize: 13, fontWeight: 700, background: selectedPaymentMethod === method ? '#7a9e8e' : '#c9bfb2', color: selectedPaymentMethod === method ? 'white' : '#4a4440', borderRadius: 10, border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4, transition: 'all 0.2s' }}>{icon}{label}</button>
                        ))}
                    </div>
                    {/* 快捷面額（只在現金時顯示） */}
                    {selectedPaymentMethod === 'cash' && (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 6, padding: '8px 14px', background: '#f0ebe6' }}>
                        {[{ label: '剛好', val: totalAmount.toString() }, { label: '$100', val: '100' }, { label: '$500', val: '500' }, { label: '$1000', val: '1000' }].map(btn => (
                            <button key={btn.label} onClick={() => { setReceivedAmountStr(btn.val); setWaitingForNew(true); }} style={{ padding: '10px 0', fontSize: 14, fontWeight: 700, background: '#c9bfb2', color: '#4a4440', borderRadius: 10, border: 'none', cursor: 'pointer' }}>{btn.label}</button>
                        ))}
                    </div>
                    )}
                    {/* 數字鍵盤（非現金時隱藏） */}
                    {selectedPaymentMethod === 'cash' && (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 6, padding: '8px 14px', flex: 1, background: '#f5f0eb', minHeight: 0 }}>
                        {['7', '8', '9', '4', '5', '6', '1', '2', '3'].map(n => numBtn(n))}
                        <button onClick={() => { if (waitingForNew) { setReceivedAmountStr('00'); setWaitingForNew(false); } else { setReceivedAmountStr(prev => prev === '0' ? '0' : prev + '00'); } }} style={{ padding: '14px 0', fontSize: 24, fontWeight: 700, background: 'white', color: '#3d3d3d', borderRadius: 10, border: '1px solid #e0d8d0', cursor: 'pointer' }}>00</button>
                        <button onClick={() => { if (waitingForNew) { setReceivedAmountStr('0'); setWaitingForNew(false); } else { setReceivedAmountStr(prev => prev === '0' ? '0' : prev + '0'); } }} style={{ padding: '14px 0', fontSize: 24, fontWeight: 700, background: 'white', color: '#3d3d3d', borderRadius: 10, border: '1px solid #e0d8d0', cursor: 'pointer' }}>0</button>
                        <button onClick={() => setReceivedAmountStr(prev => prev.length > 1 ? prev.slice(0, -1) : '0')} style={{ padding: '14px 0', fontSize: 20, fontWeight: 700, background: '#d4ccc3', color: '#5a524a', borderRadius: 10, border: 'none', cursor: 'pointer' }}>⌫</button>
                    </div>
                    )}
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, padding: '8px 14px 12px', background: '#ede8e3' }}>
                        <button onClick={() => { setReceivedAmountStr('0'); setWaitingForNew(false); }} style={{ padding: '12px 0', fontSize: 15, fontWeight: 700, background: '#d4a9a9', color: 'white', borderRadius: 10, border: 'none', cursor: 'pointer' }}>清除</button>
                        <button onClick={onClose} style={{ padding: '12px 0', fontSize: 15, fontWeight: 700, background: '#b8ad9f', color: 'white', borderRadius: 10, border: 'none', cursor: 'pointer' }}>取消</button>
                        <button onClick={handleCheckout} disabled={selectedPaymentMethod === 'cash' && Number(receivedAmountStr || '0') < totalAmount}
                            style={{ gridColumn: 'span 2', padding: '16px 0', fontSize: 20, fontWeight: 900, borderRadius: 10, border: 'none', cursor: (selectedPaymentMethod !== 'cash' || Number(receivedAmountStr || '0') >= totalAmount) ? 'pointer' : 'not-allowed', background: (selectedPaymentMethod !== 'cash' || Number(receivedAmountStr || '0') >= totalAmount) ? '#a8c5b8' : '#d4ccc3', color: (selectedPaymentMethod !== 'cash' || Number(receivedAmountStr || '0') >= totalAmount) ? '#2d4a3a' : '#a09788', boxShadow: (selectedPaymentMethod !== 'cash' || Number(receivedAmountStr || '0') >= totalAmount) ? '0 4px 15px rgba(168,197,184,0.4)' : 'none' }}>完成結帳</button>
                    </div>
                </div>
            </div>
        </div>,
        document.body
    );
};

/* ═══════════════════════════════════════════════════
   準備中訂單 Modal — 含刪除功能
   ═══════════════════════════════════════════════════ */
const PendingOrderModal = ({ order, onClose, onStartOrdering, onCheckout }: { order: TakeawayOrder; onClose: () => void; onStartOrdering: () => void; onCheckout: () => void }) => {
    const { deleteTakeawayOrder, updateTakeawayOrderStatus } = useAppStore();
    const totalAmount = (order.items && order.items.length > 0) ? order.items.reduce((s, i) => s + i.price * i.quantity, 0) : (order.amount || 0);

    const handleDelete = () => {
        if (window.confirm(`確定要刪除「${order.customerName}」的訂單嗎？`)) { deleteTakeawayOrder(order.id); onClose(); }
    };
    const handleConfirmOrder = () => { updateTakeawayOrderStatus(order.id, 'ordered'); onClose(); };

    return createPortal(
        <div style={{ position: 'fixed', inset: 0, zIndex: 99999, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(4px)' }}>
            <div style={{ background: '#f5f0eb', color: '#3d3d3d', borderRadius: 24, boxShadow: '0 25px 50px rgba(0,0,0,0.25)', overflow: 'hidden', width: '95vw', maxWidth: 520, maxHeight: '95vh', display: 'flex', flexDirection: 'column' as const }}>
                <div style={{ padding: '20px 24px 16px', background: '#ede8e3', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                            <div style={{ display: 'flex', flexDirection: 'column' as const, width: 42, borderRadius: 6, overflow: 'hidden', border: '1px solid #e0d8d0', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
                                <div style={{ height: 18, backgroundColor: getStatusColor(order.orderStatus) }} />
                                <div style={{ backgroundColor: 'white', color: getStatusColor(order.orderStatus), fontSize: 13, fontWeight: 700, textAlign: 'center' as const, padding: '2px 0' }}>{order.seqNo}</div>
                            </div>
                            <span style={{ fontSize: 22, fontWeight: 900 }}>{order.customerName}</span>
                            <span style={{ fontSize: 12, fontWeight: 700, background: getStatusColor(order.orderStatus), color: 'white', padding: '2px 8px', borderRadius: 6 }}>
                                {order.orderStatus === 'ordered' ? '已出單' : order.orderStatus === 'paid' ? '已結帳' : '未確認'}
                            </span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 14, color: '#8a8178' }}><Phone size={14} /> {order.phone}</div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 14, color: '#8a8178', marginTop: 4 }}><Clock size={14} /> 預計取餐：{order.time}</div>
                    </div>
                    <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4 }}><X size={24} color="#8a8178" /></button>
                </div>
                <div style={{ padding: '16px 24px', flex: 1, overflowY: 'auto' as const }}>
                    <div style={{ fontSize: 14, fontWeight: 700, color: '#8a8178', marginBottom: 12 }}>點餐明細</div>
                    {order.items && order.items.length > 0 ? order.items.map((item, idx) => (
                        <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 16px', marginBottom: 8, background: 'white', borderRadius: 12, border: '1px solid #e0d8d0' }}>
                            <div>
                                <div style={{ fontWeight: 700 }}>{item.name}</div>
                                {item.notes && <div style={{ fontSize: 12, color: '#a09788', marginTop: 2 }}>備註：{item.notes}</div>}
                            </div>
                            <div style={{ textAlign: 'right' as const }}>
                                <div style={{ fontWeight: 700 }}>${item.price * item.quantity}</div>
                                <div style={{ fontSize: 12, color: '#a09788' }}>x{item.quantity}</div>
                            </div>
                        </div>
                    )) : <div style={{ textAlign: 'center' as const, padding: 24, color: '#a09788', border: '2px dashed #e0d8d0', borderRadius: 12 }}>尚未加入餐點</div>}
                    {totalAmount > 0 && (
                        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 16px', marginTop: 8, background: '#ede8e3', borderRadius: 12, fontWeight: 900, fontSize: 20 }}>
                            <span>合計</span><span>${totalAmount}</span>
                        </div>
                    )}
                </div>
                <div style={{ display: 'flex', gap: 8, padding: '12px 24px 20px', background: '#ede8e3', flexWrap: 'wrap' as const }}>
                    <button onClick={handleDelete} style={{ flex: '1 1 40%', padding: '12px 0', fontSize: 15, fontWeight: 700, background: '#d4a9a9', color: 'white', borderRadius: 10, border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}><Trash2 size={16} /> 刪除訂單</button>
                    <button onClick={onStartOrdering} style={{ flex: '1 1 40%', padding: '12px 0', fontSize: 15, fontWeight: 700, background: 'var(--accent-primary, #d4a96a)', color: '#222', borderRadius: 10, border: 'none', cursor: 'pointer' }}>繼續點餐</button>
                    {order.orderStatus === 'un_ordered' && order.items && order.items.length > 0 && (
                        <button onClick={handleConfirmOrder} style={{ flex: '1 1 100%', padding: '14px 0', fontSize: 17, fontWeight: 900, background: 'var(--accent-success, #7eb89a)', color: 'white', borderRadius: 10, border: 'none', cursor: 'pointer' }}>✓ 出 單</button>
                    )}
                    {order.orderStatus !== 'paid' && order.items && order.items.length > 0 && (
                        <button onClick={onCheckout} style={{ flex: '1 1 100%', padding: '14px 0', fontSize: 17, fontWeight: 900, background: 'var(--accent-info, #6b9ec2)', color: 'white', borderRadius: 10, border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}><CreditCard size={20} /> 結 帳</button>
                    )}
                    <button onClick={onClose} style={{ flex: '1 1 100%', padding: '10px 0', fontSize: 14, fontWeight: 600, background: '#b8ad9f', color: 'white', borderRadius: 10, border: 'none', cursor: 'pointer' }}>關閉</button>
                </div>
            </div>
        </div>,
        document.body
    );
};

/* ═══════════════════════════════════════════════════
   點餐系統 Modal — 整合顧客資訊 + 點餐雙頁籤
   ═══════════════════════════════════════════════════ */
type TakeawayCartItem = { name: string; quantity: number; price: number; notes?: string };
type ModalTab = 'order' | 'customer';

interface OrderingModalProps {
    order: TakeawayOrder | null;   // null = 新增模式
    onClose: () => void;
    onCreatedNew?: (orderId: string) => void;
}

const OrderingModal = ({ order, onClose, onCreatedNew }: OrderingModalProps) => {
    const { menuCategories, updateTakeawayOrderItems, updateTakeawayOrderStatus, menuFontSizeLevel,
        addTakeawayOrder, savedCustomers, addSavedCustomer, updateSavedCustomer, deleteSavedCustomer } = useAppStore();

    const [activeTab, setActiveTab] = useState<ModalTab>('order');

    // 顧客資訊 state（新增模式或編輯既有）
    const [customerName, setCustomerName] = useState(order?.customerName || '');
    const [phone, setPhone] = useState(order?.phone || '');
    const [customerNotes, setCustomerNotes] = useState('');
    const [pickupTime, setPickupTime] = useState(order?.time || new Date().toLocaleTimeString('zh-TW', { hour: '2-digit', minute: '2-digit', hour12: false }));
    const [editingCustomerId, setEditingCustomerId] = useState<string | null>(null);

    // 點餐 state
    const [cart, setCart] = useState<TakeawayCartItem[]>(order?.items || []);
    const [activeCategoryId, setActiveCategoryId] = useState<string>(menuCategories[0]?.id || '');
    const [activeSubCatId, setActiveSubCatId] = useState<string>('');
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedNotes, setSelectedNotes] = useState<{ id: string; name: string; price: number }[]>([]);
    const [customNote, setCustomNote] = useState('');

    // 新增模式用：是否已建立訂單
    const [createdOrderId, setCreatedOrderId] = useState<string | null>(order?.id || null);

    const activeCategory = menuCategories.find(c => c.id === activeCategoryId);
    const activeSubCat = activeCategory?.subCategories?.find(sc => sc.id === activeSubCatId);
    const displayedItems = activeSubCat?.items || [];

    // 搜尋
    const allDishes = useMemo(() => {
        const dishes: { catName: string; name: string; price: number; subId: string; catId: string }[] = [];
        menuCategories.forEach(cat => {
            cat.subCategories.forEach(sub => {
                const priceMatch = sub.name.match(/\$(\d+)/);
                if (priceMatch) {
                    dishes.push({ catName: cat.name, name: sub.name, price: parseInt(priceMatch[1], 10), subId: sub.id, catId: cat.id });
                }
            });
        });
        return dishes;
    }, [menuCategories]);

    const filteredDishes = searchQuery.trim() ? allDishes.filter(d => d.name.includes(searchQuery.trim())) : null;

    // 清除菜品名稱的價格後綴，例如「招牌紅燒牛肉麵 ($220)」→「招牌紅燒牛肉麵」
    const cleanDishName = (name: string) => name.replace(/\s*\(\$\d+\)\s*$/, '').trim();

    // 確認加入 — 完全匹配內用系統
    const handleConfirmAdd = () => {
        if (!activeSubCat) return;
        const priceMatch = activeSubCat.name.match(/\$(\d+)/);
        const basePrice = priceMatch ? parseInt(priceMatch[1], 10) : 0;
        let finalPrice = basePrice;
        const noteNames: string[] = [];
        selectedNotes.forEach(note => {
            finalPrice += note.price;
            noteNames.push(note.name);
        });
        if (customNote.trim()) noteNames.push(customNote.trim());
        const notesStr = noteNames.length > 0 ? noteNames.join(', ') : undefined;
        const dishName = cleanDishName(activeSubCat.name);
        setCart(prev => {
            const existing = prev.find(i => i.name === dishName && i.price === finalPrice && (i.notes || '') === (notesStr || ''));
            if (existing) return prev.map(i => i === existing ? { ...i, quantity: i.quantity + 1 } : i);
            return [...prev, { name: dishName, quantity: 1, price: finalPrice, notes: notesStr }];
        });
        setSelectedNotes([]);
        setCustomNote('');
    };

    // 招待 — 價格為 $0
    const handleComplimentaryAdd = () => {
        if (!activeSubCat) return;
        const noteNames: string[] = ['招待'];
        selectedNotes.forEach(note => noteNames.push(note.name));
        if (customNote.trim()) noteNames.push(customNote.trim());
        const notesStr = noteNames.join(', ');
        const dishName = cleanDishName(activeSubCat.name);
        setCart(prev => {
            const existing = prev.find(i => i.name === dishName && i.price === 0 && (i.notes || '') === notesStr);
            if (existing) return prev.map(i => i === existing ? { ...i, quantity: i.quantity + 1 } : i);
            return [...prev, { name: dishName, quantity: 1, price: 0, notes: notesStr }];
        });
        setSelectedNotes([]);
        setCustomNote('');
    };

    const updateQty = (idx: number, delta: number) => {
        setCart(prev => prev.map((i, ix) => ix === idx ? { ...i, quantity: Math.max(0, i.quantity + delta) } : i).filter(i => i.quantity > 0));
    };

    const totalAmount = cart.reduce((s, i) => s + i.price * i.quantity, 0);
    const totalItems = cart.reduce((s, i) => s + i.quantity, 0);

    // 確保訂單存在（新增模式下首次儲存時建立）
    const ensureOrderExists = (): string | null => {
        if (createdOrderId) return createdOrderId;
        // 新增模式：建立訂單
        const name = customerName.trim() || '外帶客';
        addTakeawayOrder({
            customerName: name,
            phone: phone.trim() || '無',
            status: 'pending',
            orderStatus: 'un_ordered',
            itemCount: 0,
            time: pickupTime,
            amount: 0,
            items: [],
        });
        // 取得新建立的訂單 ID
        const latest = useAppStore.getState().takeawayOrders;
        const newOrder = latest[latest.length - 1];
        if (newOrder) {
            setCreatedOrderId(newOrder.id);
            setCustomerName(name);
            onCreatedNew?.(newOrder.id);
            return newOrder.id;
        }
        return null;
    };

    const handleSave = () => {
        const orderId = ensureOrderExists();
        if (!orderId) return;
        updateTakeawayOrderItems(orderId, cart, totalAmount, totalItems);
        // 同步顧客資訊
        const state = useAppStore.getState();
        const currentOrder = state.takeawayOrders.find(o => o.id === orderId);
        if (currentOrder && (currentOrder.customerName !== customerName.trim() || currentOrder.phone !== phone.trim() || currentOrder.time !== pickupTime)) {
            useAppStore.setState(s => ({
                takeawayOrders: s.takeawayOrders.map(o => o.id === orderId ? {
                    ...o,
                    customerName: customerName.trim() || '外帶客',
                    phone: phone.trim() || '無',
                    time: pickupTime,
                } : o)
            }));
        }
        onClose();
    };

    const handleConfirmOrder = () => {
        const orderId = ensureOrderExists();
        if (!orderId) return;
        updateTakeawayOrderItems(orderId, cart, totalAmount, totalItems);
        updateTakeawayOrderStatus(orderId, 'ordered');
        // 同步顧客資訊
        const latestState = useAppStore.getState();
        const thisOrder = latestState.takeawayOrders.find(o => o.id === orderId);
        useAppStore.setState(s => ({
            takeawayOrders: s.takeawayOrders.map(o => o.id === orderId ? {
                ...o,
                customerName: customerName.trim() || '外帶客',
                phone: phone.trim() || '無',
                time: pickupTime,
            } : o)
        }));
        // ─── 列印廚房單 / 飲料單 ───
        const { printerSettings } = latestState;
        if (printerSettings.enabled && cart.length > 0) {
            (async () => {
                try {
                    const { printKitchenOrder } = await import('../../services/printer');
                    const now = new Date();
                    const dateStr = now.toLocaleDateString('zh-TW');
                    const timeStr = now.toLocaleTimeString('zh-TW', { hour: '2-digit', minute: '2-digit', hour12: false });
                    const seqNo = thisOrder?.seqNo || displaySeqNo;

                    // 建立菜品名稱 → printType 對照表
                    const dishPrintTypeMap = new Map<string, PrintType>();
                    menuCategories.forEach(cat => {
                        const pt: PrintType = cat.printType || 'kitchen';
                        cat.subCategories.forEach(sub => {
                            const cleanName = sub.name.replace(/\s*\(\$\d+\)\s*$/, '').trim();
                            dishPrintTypeMap.set(cleanName, pt);
                        });
                    });

                    const kitchenItems = cart.filter(i => (dishPrintTypeMap.get(i.name) || 'kitchen') === 'kitchen');
                    const drinkItems = cart.filter(i => (dishPrintTypeMap.get(i.name) || 'kitchen') === 'drink');

                    if (kitchenItems.length > 0) {
                        await printKitchenOrder(printerSettings.ip, {
                            title: '廚 房 單',
                            date: dateStr, time: timeStr, seqNo, tableInfo: '外帶',
                            items: kitchenItems.map(i => ({ name: i.name, quantity: i.quantity, price: i.price, notes: i.notes })),
                        });
                    }
                    if (drinkItems.length > 0) {
                        await printKitchenOrder(printerSettings.ip, {
                            title: '飲料冰品單',
                            date: dateStr, time: timeStr, seqNo, tableInfo: '外帶',
                            items: drinkItems.map(i => ({ name: i.name, quantity: i.quantity, price: i.price, notes: i.notes })),
                        });
                    }
                } catch (err) { console.warn('[Printer] 列印失敗:', err); }
            })();
        }
        onClose();
    };

    // 取得當前訂單的顯示資訊
    const displayName = customerName.trim() || '外帶客';
    const currentOrder = createdOrderId ? useAppStore.getState().takeawayOrders.find(o => o.id === createdOrderId) : null;
    const displaySeqNo = currentOrder?.seqNo || (order?.seqNo) || '---';

    return createPortal(
        <div style={{ position: 'fixed', inset: 0, zIndex: 99999, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.3)', backdropFilter: 'blur(4px)' }}>
            <div className={`glass-panel menu-scale-${menuFontSizeLevel}`} style={{ overflow: 'hidden', width: '100vw', height: 'var(--app-height)', display: 'flex', flexDirection: 'column' as const, borderRadius: 0, boxShadow: '0 25px 50px rgba(0,0,0,0.3)' }}>

                {/* Header — 含頁籤 */}
                <div className="panel-header" style={{ padding: '10px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0, borderBottom: '1px solid var(--border-glass)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <h2 className="text-xl font-bold flex items-center gap-3" style={{ margin: 0 }}>
                            點餐系統
                            <span style={{ fontSize: 13, fontWeight: 600, background: 'var(--accent-primary)', color: '#222', padding: '3px 12px', borderRadius: 12 }}>
                                外帶 — {displayName} (#{displaySeqNo})
                            </span>
                        </h2>
                        {/* 頁籤按鈕 — 獨立顯示 */}
                        <div style={{ display: 'flex', gap: 8, marginLeft: 8 }}>
                            <button onClick={() => setActiveTab('customer')}
                                style={{
                                    padding: '9px 0', width: 135, textAlign: 'center' as const, borderRadius: 10, border: activeTab === 'customer' ? '2px solid var(--accent-primary)' : '2px solid rgba(0,0,0,0.12)', cursor: 'pointer', fontSize: 21, fontWeight: 700, transition: 'all 0.2s',
                                    background: activeTab === 'customer' ? 'var(--accent-primary)' : 'rgba(255,255,255,0.5)',
                                    color: activeTab === 'customer' ? '#222' : 'var(--text-secondary)',
                                    boxShadow: activeTab === 'customer' ? '0 2px 8px rgba(0,0,0,0.15)' : 'none',
                                }}>
                                顧客資訊
                            </button>
                            <button onClick={() => setActiveTab('order')}
                                style={{
                                    padding: '9px 0', width: 135, textAlign: 'center' as const, borderRadius: 10, border: activeTab === 'order' ? '2px solid var(--accent-primary)' : '2px solid rgba(0,0,0,0.12)', cursor: 'pointer', fontSize: 21, fontWeight: 700, transition: 'all 0.2s',
                                    background: activeTab === 'order' ? 'var(--accent-primary)' : 'rgba(255,255,255,0.5)',
                                    color: activeTab === 'order' ? '#222' : 'var(--text-secondary)',
                                    boxShadow: activeTab === 'order' ? '0 2px 8px rgba(0,0,0,0.15)' : 'none',
                                }}>
                                點餐
                            </button>
                        </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        {/* 搜尋 — 只在點餐頁籤顯示 */}
                        {activeTab === 'order' && (
                            <div style={{ position: 'relative' as const }}>
                                <Search size={14} style={{ position: 'absolute' as const, left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
                                <input value={searchQuery} onChange={e => setSearchQuery(e.target.value)} placeholder="搜尋..." className="input-base" style={{ paddingLeft: 32, width: 180 }} />
                            </div>
                        )}
                        <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', marginLeft: 4 }}><X size={22} color="var(--text-secondary)" /></button>
                    </div>
                </div>

                {/* 頁籤內容 */}
                {activeTab === 'order' ? (
                    <div style={{ display: 'flex', flex: 1, minHeight: 0, overflow: 'hidden' }}>

                        {/* 購物車 — 左側 */}
                        <div className="glass-panel" style={{ width: 260, display: 'flex', flexDirection: 'column' as const, borderRadius: 0, borderRight: '1px solid var(--border-glass)' }}>
                            <div className="panel-header px-4 pt-6 pb-4">
                                <h2 className="text-xl font-bold flex items-center justify-between">
                                    <span className="flex items-center gap-2"><ShoppingCart size={24} className="text-accent-primary" /> 點餐車</span>
                                    <span className="text-base bg-accent-primary text-black px-3 py-1 rounded-full">{totalItems}</span>
                                </h2>
                                <div className="mt-3 text-sm text-secondary bg-black/20 p-2.5 rounded">
                                    模式: <span className="text-white font-bold mx-1">外帶</span> | 顧客: <span className="text-white font-bold ml-1">{displayName}</span>
                                </div>
                            </div>
                            <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-2">
                                {cart.length === 0 ? (
                                    <div className="flex-1 flex flex-col items-center justify-center text-secondary opacity-50">
                                        <ShoppingCart size={64} className="mb-4" />
                                        <p className="text-base">購物車是空的</p>
                                    </div>
                                ) : cart.map((item, idx) => (
                                    <div key={idx} className="border p-3 rounded-md flex flex-col gap-1.5 bg-black/40 border-glass">
                                        <div className="flex justify-between items-center gap-2">
                                            <span className="font-bold text-base whitespace-nowrap overflow-hidden text-ellipsis">{item.name}</span>
                                            <span className="text-xl text-accent-primary font-bold whitespace-nowrap">${item.price * item.quantity}</span>
                                        </div>
                                        {item.notes && (
                                            <div className="text-sm text-secondary" style={{ lineHeight: 1.4 }}>{item.notes}</div>
                                        )}
                                        <div className="flex items-center justify-between">
                                            <span className="text-sm text-secondary">${item.price} / 份</span>
                                            <div className="flex items-center gap-4 bg-black/60 rounded p-1.5 border border-glass">
                                                <button onClick={() => updateQty(idx, -1)} className="text-secondary hover:text-white p-1"><Minus size={18} /></button>
                                                <span className="text-base font-bold w-6 text-center">{item.quantity}</span>
                                                <button onClick={() => updateQty(idx, 1)} className="text-secondary hover:text-white p-1"><Plus size={18} /></button>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                            <div className="p-4 bg-black/30 border-t border-glass">
                                <div className="flex justify-between items-center mb-4">
                                    <span className="text-secondary text-xl">總計金額</span>
                                    <span className="text-4xl font-bold text-accent-primary">${totalAmount}</span>
                                </div>
                                <div className="flex gap-3">
                                    <button onClick={handleSave} className="btn border border-glass bg-white/10 hover:bg-white/20 text-text-primary flex-1 py-4 text-2xl font-bold">出 單</button>
                                    <button onClick={handleConfirmOrder} className="btn btn-primary flex-1 py-4 text-2xl font-bold shadow-lg" disabled={cart.length === 0}>結 帳</button>
                                </div>
                            </div>
                        </div>

                        {/* 第一欄：分類 */}
                        <div className="menu-col-main" style={{ flex: 1, minWidth: 0 }}>
                            <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-2">
                                {menuCategories.map(cat => (
                                    <button key={cat.id}
                                        onClick={() => { setActiveCategoryId(cat.id); setActiveSubCatId(''); setSearchQuery(''); setSelectedNotes([]); setCustomNote(''); }}
                                        className={`menu-cat-btn ${activeCategoryId === cat.id ? 'active' : ''}`}>
                                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' as const, flex: 1 }}>{cat.name}</span>
                                        <ChevronRight size={28} className={activeCategoryId === cat.id ? 'opacity-100' : 'opacity-0'} style={{ flexShrink: 0 }} />
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* 第二欄：餐點 */}
                        <div className="menu-col-sub" style={{ flex: 1, minWidth: 0 }}>
                            <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-2">
                                {filteredDishes ? (
                                    filteredDishes.length > 0 ? filteredDishes.map(dish => {
                                        const m = dish.name.match(/^(.+?)\s*\(\$(\d+)\)\s*$/);
                                        return (
                                            <button key={dish.subId}
                                                onClick={() => { setActiveCategoryId(dish.catId); setActiveSubCatId(dish.subId); setSelectedNotes([]); setCustomNote(''); setSearchQuery(''); }}
                                                className={`menu-subcat-btn ${activeSubCatId === dish.subId ? 'active' : ''}`}>
                                                <span style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', gap: 8, overflow: 'hidden' }}>
                                                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' as const }}>{m ? m[1] : dish.name}</span>
                                                    {m && <span style={{ flexShrink: 0, fontWeight: 700, color: 'var(--text-secondary)' }}>${m[2]}</span>}
                                                </span>
                                            </button>
                                        );
                                    }) : <div className="text-secondary text-sm text-center py-8">無搜尋結果</div>
                                ) : (
                                    activeCategory?.subCategories?.map(sub => {
                                        const m = sub.name.match(/^(.+?)\s*\(\$(\d+)\)\s*$/);
                                        return (
                                            <button key={sub.id}
                                                onClick={() => { setActiveSubCatId(sub.id); setSelectedNotes([]); setCustomNote(''); }}
                                                className={`menu-subcat-btn ${activeSubCatId === sub.id ? 'active' : ''}`}>
                                                <span style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', gap: 8, overflow: 'hidden' }}>
                                                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' as const }}>{m ? m[1] : sub.name}</span>
                                                    {m && <span style={{ flexShrink: 0, fontWeight: 700, color: 'var(--text-secondary)' }}>${m[2]}</span>}
                                                </span>
                                            </button>
                                        );
                                    })
                                )}
                                {!activeCategory?.subCategories?.length && (
                                    <div className="text-secondary text-sm text-center py-8">無餐點</div>
                                )}
                            </div>
                        </div>

                        {/* 第三欄：備註選項 + 確認加入 */}
                        <div style={{ flex: 1, minWidth: 0, padding: 24, overflowY: 'auto' as const, position: 'relative' as const, background: 'rgba(255,255,255,0.1)' }}>
                            {activeSubCat ? (
                                <>
                                    {/* 確認加入 + 招待 按鈕 */}
                                    <div className="flex gap-3" style={{ marginBottom: 24 }}>
                                        <button onClick={handleConfirmAdd}
                                            style={{ flex: 1, padding: '16px 24px', fontWeight: 800, borderRadius: 14, fontSize: 18, border: '2px solid var(--accent-primary)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, background: 'var(--accent-primary)', color: '#1a1a1a', boxShadow: '0 4px 16px rgba(194,153,88,0.25)', transition: 'all 0.2s' }}>
                                            <ShoppingCart size={20} />
                                            確認加入
                                        </button>
                                        <button onClick={handleComplimentaryAdd}
                                            style={{ padding: '16px 28px', fontWeight: 800, borderRadius: 14, fontSize: 18, border: '2px solid var(--accent-success, #7eb89a)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, background: 'var(--accent-success, #7eb89a)', color: 'white', boxShadow: '0 4px 16px rgba(126,184,154,0.25)', transition: 'all 0.2s' }}>
                                            <ShoppingBag size={20} />
                                            招待
                                        </button>
                                    </div>

                                    {/* 備註選項 — 與按鈕拉大距離 */}
                                    <div className="flex flex-col gap-2">
                                        {displayedItems.map(item => {
                                            const isSelected = selectedNotes.some(n => n.id === item.id);
                                            return (
                                                <div key={item.id} className="relative group mb-2">
                                                    <div onClick={() => {
                                                        if (isSelected) setSelectedNotes(prev => prev.filter(n => n.id !== item.id));
                                                        else setSelectedNotes(prev => [...prev, item]);
                                                    }} role="button" tabIndex={0}
                                                        className={`menu-note-btn text-left ${isSelected ? 'active !bg-[var(--accent-primary)] !text-black shadow-md' : ''}`}>
                                                        <div className="flex items-center gap-3 overflow-hidden"><span className="truncate">{item.name}</span></div>
                                                        {item.price > 0 && <span className={`font-bold text-lg shrink-0 ${isSelected ? 'text-black' : 'text-accent-primary'}`}>+${item.price}</span>}
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                    <div className="mt-6 bg-black/10 p-4 rounded-xl border border-glass animate-fade-in shadow-inner">
                                        <h4 className="font-bold mb-3 flex items-center gap-2 text-text-primary"><PenTool size={18} /> 手動輸入專屬註記</h4>
                                        <input type="text" className="input-base flex-1 bg-white/40 w-full" placeholder="例如：少冰、不要香菜..."
                                            value={customNote} onChange={(e) => setCustomNote(e.target.value)}
                                            onKeyDown={(e) => { if (e.key === 'Enter') handleConfirmAdd(); }} />
                                    </div>
                                    {displayedItems.length === 0 && (
                                        <div className="flex flex-col items-center justify-center h-48 text-secondary border-2 border-dashed border-glass rounded-xl my-4 bg-black/5">
                                            <p className="text-lg">目前無註記事項或選項</p>
                                        </div>
                                    )}
                                </>
                            ) : (
                                <div className="flex flex-col items-center justify-center h-full text-secondary opacity-50">
                                    <h3 className="text-xl font-bold">請先選擇餐點</h3>
                                </div>
                            )}
                        </div>
                    </div>
                ) : (
                    /* ═════ 顧客資訊頁籤 — 左右分欄 ═════ */
                    <div style={{ flex: 1, display: 'flex', minHeight: 0, overflow: 'hidden' }}>

                        {/* ── 左欄：顧客表單 ── */}
                        <div style={{ flex: 1, display: 'flex', flexDirection: 'column' as const, padding: '28px 36px', overflowY: 'auto' as const, borderRight: '1px solid var(--border-glass)' }}>
                            <h3 style={{ fontSize: 22, fontWeight: 900, marginBottom: 24, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 10 }}>
                                <BookOpen size={24} /> 顧客聯絡資訊
                            </h3>

                            {/* 姓名 */}
                            <div style={{ marginBottom: 20 }}>
                                <label style={{ display: 'block', fontSize: 14, fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 6 }}>顧客姓名</label>
                                <input value={customerName} onChange={e => setCustomerName(e.target.value)} placeholder="例：王先生"
                                    className="input-base" style={{ width: '100%', padding: '14px 18px', fontSize: 20, borderRadius: 12, boxSizing: 'border-box' as const }} />
                            </div>

                            {/* 電話 */}
                            <div style={{ marginBottom: 20 }}>
                                <label style={{ display: 'block', fontSize: 14, fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 6 }}>聯絡電話</label>
                                <input value={phone} onChange={e => setPhone(e.target.value)} placeholder="例：0912345678"
                                    className="input-base" style={{ width: '100%', padding: '14px 18px', fontSize: 20, borderRadius: 12, boxSizing: 'border-box' as const }} />
                            </div>

                            {/* 備註 */}
                            <div style={{ marginBottom: 20 }}>
                                <label style={{ display: 'block', fontSize: 14, fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 6 }}>備註</label>
                                <textarea value={customerNotes} onChange={e => setCustomerNotes(e.target.value)} placeholder="例：對花生過敏、需要餐具..."
                                    className="input-base" rows={3} style={{ width: '100%', padding: '14px 18px', fontSize: 18, borderRadius: 12, boxSizing: 'border-box' as const, resize: 'vertical' as const, fontFamily: 'inherit' }} />
                            </div>

                            {/* 預計取餐時間 — 上下箭頭調整 */}
                            <div style={{ marginBottom: 20 }}>
                                <label style={{ display: 'block', fontSize: 14, fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 6 }}>預計取餐時間</label>
                                {(() => {
                                    const parseTime = (t: string) => {
                                        const m = t.match(/^(\d{1,2}):?(\d{2})$/);
                                        if (m) return { h: parseInt(m[1]), m: parseInt(m[2]) };
                                        const m2 = t.match(/^(\d{2})(\d{2})$/);
                                        if (m2) return { h: parseInt(m2[1]), m: parseInt(m2[2]) };
                                        return { h: new Date().getHours(), m: new Date().getMinutes() };
                                    };
                                    const pt = parseTime(pickupTime);
                                    const adjustTime = (field: 'h' | 'm', delta: number) => {
                                        let h = pt.h, min = pt.m;
                                        if (field === 'h') { h = (h + delta + 24) % 24; }
                                        else { min = min + delta; if (min >= 60) { min -= 60; h = (h + 1) % 24; } if (min < 0) { min += 60; h = (h - 1 + 24) % 24; } }
                                        setPickupTime(`${h.toString().padStart(2, '0')}:${min.toString().padStart(2, '0')}`);
                                    };
                                    return (
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                            {/* 小時 */}
                                            <div style={{ display: 'flex', flexDirection: 'column' as const, alignItems: 'center', gap: 4 }}>
                                                <button onClick={() => adjustTime('h', 1)} style={{ width: 56, height: 36, border: '1px solid var(--border-glass)', borderRadius: 8, background: 'rgba(255,255,255,0.6)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><ChevronUp size={22} /></button>
                                                <div style={{ width: 56, height: 56, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 32, fontWeight: 900, background: 'rgba(255,255,255,0.8)', borderRadius: 12, border: '2px solid var(--accent-primary)' }}>{pt.h.toString().padStart(2, '0')}</div>
                                                <button onClick={() => adjustTime('h', -1)} style={{ width: 56, height: 36, border: '1px solid var(--border-glass)', borderRadius: 8, background: 'rgba(255,255,255,0.6)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><ChevronDown size={22} /></button>
                                            </div>
                                            <span style={{ fontSize: 36, fontWeight: 900, color: 'var(--text-primary)' }}>:</span>
                                            {/* 分鐘 */}
                                            <div style={{ display: 'flex', flexDirection: 'column' as const, alignItems: 'center', gap: 4 }}>
                                                <button onClick={() => adjustTime('m', 10)} style={{ width: 56, height: 36, border: '1px solid var(--border-glass)', borderRadius: 8, background: 'rgba(255,255,255,0.6)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><ChevronUp size={22} /></button>
                                                <div style={{ width: 56, height: 56, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 32, fontWeight: 900, background: 'rgba(255,255,255,0.8)', borderRadius: 12, border: '2px solid var(--accent-primary)' }}>{pt.m.toString().padStart(2, '0')}</div>
                                                <button onClick={() => adjustTime('m', -10)} style={{ width: 56, height: 36, border: '1px solid var(--border-glass)', borderRadius: 8, background: 'rgba(255,255,255,0.6)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><ChevronDown size={22} /></button>
                                            </div>
                                            {/* 手動輸入 */}
                                            <div style={{ marginLeft: 16, flex: 1 }}>
                                                <input
                                                    value={pickupTime}
                                                    onChange={e => setPickupTime(e.target.value)}
                                                    placeholder="或直接輸入 如 1430"
                                                    className="input-base"
                                                    style={{ width: '100%', padding: '14px 18px', fontSize: 20, borderRadius: 12, boxSizing: 'border-box' as const }}
                                                />
                                                <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4 }}>可輸入 24 小時制（如 14:30 或 1430）</div>
                                            </div>
                                        </div>
                                    );
                                })()}
                            </div>

                            {/* 底部按鈕 */}
                            <div style={{ display: 'flex', gap: 12, marginTop: 'auto', paddingTop: 20 }}>
                                <button onClick={() => setActiveTab('order')}
                                    style={{ flex: 1, padding: '14px 0', fontSize: 18, fontWeight: 900, background: 'var(--accent-primary)', color: '#222', borderRadius: 12, border: 'none', cursor: 'pointer' }}>
                                    ← 返回點餐
                                </button>
                                <button onClick={() => {
                                    // 儲存顧客到資料庫
                                    const name = customerName.trim();
                                    if (!name) { alert('請輸入顧客姓名'); return; }
                                    if (editingCustomerId) {
                                        updateSavedCustomer(editingCustomerId, { name, phone: phone.trim(), notes: customerNotes.trim() });
                                        setEditingCustomerId(null);
                                    } else {
                                        addSavedCustomer({ name, phone: phone.trim(), notes: customerNotes.trim() });
                                    }
                                }}
                                    style={{ padding: '14px 24px', fontSize: 18, fontWeight: 900, background: '#6b9ec2', color: 'white', borderRadius: 12, border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}>
                                    <UserPlus size={18} /> {editingCustomerId ? '更新客戶' : '存入客戶'}
                                </button>
                                <button onClick={handleSave}
                                    style={{ flex: 1, padding: '14px 0', fontSize: 18, fontWeight: 900, background: 'var(--accent-success, #7eb89a)', color: 'white', borderRadius: 12, border: 'none', cursor: 'pointer' }}>
                                    ✓ 儲存資訊
                                </button>
                            </div>
                        </div>

                        {/* ── 右欄：顧客資料庫搜尋 ── */}
                        <div style={{ width: 420, display: 'flex', flexDirection: 'column' as const, background: 'rgba(255,255,255,0.15)', overflow: 'hidden' }}>
                            <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-glass)', display: 'flex', alignItems: 'center', gap: 8 }}>
                                <BookOpen size={20} color="var(--accent-primary)" />
                                <span style={{ fontSize: 16, fontWeight: 800, color: 'var(--text-primary)' }}>顧客資料庫</span>
                                <span style={{ fontSize: 12, color: 'var(--text-secondary)', marginLeft: 'auto' }}>{savedCustomers.length} 位</span>
                            </div>

                            {/* 搜尋框 */}
                            <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border-glass)' }}>
                                <div style={{ position: 'relative' as const }}>
                                    <Search size={16} style={{ position: 'absolute' as const, left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
                                    <input
                                        value={customerName}
                                        onChange={e => setCustomerName(e.target.value)}
                                        placeholder="輸入姓名搜尋..."
                                        className="input-base"
                                        style={{ width: '100%', paddingLeft: 36, padding: '10px 14px 10px 36px', fontSize: 16, borderRadius: 10, boxSizing: 'border-box' as const }}
                                    />
                                </div>
                            </div>

                            {/* 搜尋結果列表 */}
                            <div style={{ flex: 1, overflowY: 'auto' as const, padding: '8px 12px' }}>
                                {(() => {
                                    const query = customerName.trim().toLowerCase();
                                    const filtered = query
                                        ? savedCustomers.filter(c => c.name.toLowerCase().includes(query) || c.phone.includes(query))
                                        : savedCustomers;

                                    if (savedCustomers.length === 0) {
                                        return (
                                            <div style={{ textAlign: 'center' as const, padding: '48px 20px', color: 'var(--text-secondary)' }}>
                                                <UserPlus size={48} style={{ opacity: 0.3, marginBottom: 12 }} />
                                                <p style={{ fontSize: 15, fontWeight: 600 }}>尚無儲存的顧客</p>
                                                <p style={{ fontSize: 13, marginTop: 8, opacity: 0.7 }}>在左側輸入顧客資料後<br />點擊「存入客戶」即可保存</p>
                                            </div>
                                        );
                                    }

                                    if (query && filtered.length === 0) {
                                        return (
                                            <div style={{ textAlign: 'center' as const, padding: '48px 20px', color: 'var(--text-secondary)' }}>
                                                <Search size={32} style={{ opacity: 0.3, marginBottom: 8 }} />
                                                <p style={{ fontSize: 14 }}>找不到「{customerName}」的相關資料</p>
                                            </div>
                                        );
                                    }

                                    return filtered.map(c => (
                                        <div key={c.id}
                                            onClick={() => {
                                                setCustomerName(c.name);
                                                setPhone(c.phone);
                                                setCustomerNotes(c.notes || '');
                                                setEditingCustomerId(c.id);
                                            }}
                                            style={{
                                                padding: '12px 14px', marginBottom: 6, borderRadius: 12, cursor: 'pointer',
                                                background: editingCustomerId === c.id ? 'rgba(194,153,88,0.2)' : 'rgba(255,255,255,0.55)',
                                                border: editingCustomerId === c.id ? '2px solid var(--accent-primary)' : '1px solid rgba(0,0,0,0.06)',
                                                transition: 'all 0.15s',
                                            }}
                                        >
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                                                <span style={{ fontSize: 17, fontWeight: 800, color: 'var(--text-primary)' }}>{c.name}</span>
                                                <div style={{ display: 'flex', gap: 4 }}>
                                                    <button onClick={(e) => { e.stopPropagation(); setCustomerName(c.name); setPhone(c.phone); setCustomerNotes(c.notes || ''); setEditingCustomerId(c.id); }}
                                                        style={{ background: 'rgba(107,158,194,0.15)', border: 'none', borderRadius: 6, padding: '4px 8px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 3, fontSize: 12, fontWeight: 600, color: '#6b9ec2' }}>
                                                        <Edit3 size={12} /> 編輯
                                                    </button>
                                                    <button onClick={(e) => { e.stopPropagation(); if (confirm(`確定刪除「${c.name}」？`)) { deleteSavedCustomer(c.id); if (editingCustomerId === c.id) setEditingCustomerId(null); } }}
                                                        style={{ background: 'rgba(196,123,123,0.15)', border: 'none', borderRadius: 6, padding: '4px 8px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 3, fontSize: 12, fontWeight: 600, color: '#c47b7b' }}>
                                                        <Trash2 size={12} /> 刪除
                                                    </button>
                                                </div>
                                            </div>
                                            {c.phone && <div style={{ fontSize: 13, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 4 }}><Phone size={12} /> {c.phone}</div>}
                                            {c.notes && <div style={{ fontSize: 13, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 4, marginTop: 2 }}><FileText size={12} /> {c.notes}</div>}
                                        </div>
                                    ));
                                })()}
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>,
        document.body
    );
};

/* ═══════════════════════════════════════════════════
   訂單卡片 — 含序號色塊
   ═══════════════════════════════════════════════════ */
const TakeawayCard = ({ order, onOpenDetail }: { order: TakeawayOrder; onOpenDetail: (order: TakeawayOrder) => void }) => {
    const statusColor = getStatusColor(order.orderStatus);
    return (
        <div draggable onDragStart={(e) => { e.dataTransfer.setData('takeawayId', order.id); }}
            onClick={() => onOpenDetail(order)}
            className="glass-card flex items-stretch mb-3 cursor-pointer hover:scale-[1.02] transition-transform"
            style={{ backgroundColor: order.orderStatus === 'paid' ? 'rgba(107,158,194,0.15)' : 'rgba(255,255,255,0.6)', overflow: 'hidden', padding: 0, border: order.orderStatus === 'paid' ? '1.5px solid rgba(107,158,194,0.4)' : undefined }}>
            <div style={{ display: 'flex', flexDirection: 'column' as const, flexShrink: 0, width: 48, borderRight: '1px solid var(--border-glass)' }}>
                <div style={{ height: 22, backgroundColor: statusColor, flexShrink: 0 }} />
                <div style={{ flex: 1, backgroundColor: 'white', color: statusColor, fontSize: 15, fontWeight: 'bold', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{order.seqNo}</div>
            </div>
            <div style={{ flex: 1, padding: '10px 14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                    <h3 className="font-bold text-lg text-text-primary" style={{ margin: 0 }}>{order.customerName}</h3>
                    <p className="text-sm text-secondary flex items-center gap-2" style={{ margin: '4px 0 0' }}>
                        <Clock size={14} /> 預計取餐：{order.time} | 共 {order.itemCount} 項
                    </p>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column' as const, alignItems: 'flex-end', gap: 4 }}>
                    <span style={{ fontSize: 11, padding: '2px 8px', borderRadius: 4, fontWeight: 700, background: statusColor, color: 'white' }}>
                        {order.orderStatus === 'paid' ? '已結帳' : order.orderStatus === 'ordered' ? '已出單' : '未確認'}
                    </span>
                    {(order.amount || 0) > 0 && <span className="font-bold text-text-primary" style={{ fontSize: 14 }}>${order.amount}</span>}
                </div>
            </div>
        </div>
    );
};

/* ═══════════════════════════════════════════════════
   主元件
   ═══════════════════════════════════════════════════ */
export const TakeawayList: React.FC = () => {
    const { takeawayOrders, updateTakeawayStatus } = useAppStore();
    const [selectedOrder, setSelectedOrder] = useState<TakeawayOrder | null>(null);
    const [orderingOrderId, setOrderingOrderId] = useState<string | null>(null);
    const [isNewOrderOpen, setIsNewOrderOpen] = useState(false);

    const handleDrop = (e: React.DragEvent, status: 'pending' | 'ready') => {
        e.preventDefault();
        const id = e.dataTransfer.getData('takeawayId');
        if (id) updateTakeawayStatus(id, status);
    };
    const handleDragOver = (e: React.DragEvent) => { e.preventDefault(); };

    const pendingOrders = takeawayOrders.filter(o => o.status === 'pending');
    const readyOrders = takeawayOrders.filter(o => o.status === 'ready');

    const orderingOrder = orderingOrderId ? takeawayOrders.find(o => o.id === orderingOrderId) : null;

    const handleOpenDetail = (order: TakeawayOrder) => { setSelectedOrder(order); };
    const handleStartOrdering = () => {
        if (selectedOrder) { setOrderingOrderId(selectedOrder.id); setSelectedOrder(null); }
    };

    const [checkoutOrder, setCheckoutOrder] = useState<TakeawayOrder | null>(null);

    return (
        <div className="takeaway-container glass-panel flex-col flex-1 h-full">
            <div className="panel-header flex items-center justify-between shrink-0">
                <h2 className="text-xl font-bold flex items-center gap-2">
                    <ShoppingBag size={24} className="text-accent-primary" />
                    外帶訂單
                </h2>
                <button className="btn btn-primary text-sm" onClick={() => setIsNewOrderOpen(true)}>+ 新增外帶單</button>
            </div>
            <div className="flex-1 overflow-y-auto mt-4 pr-2 flex gap-6">
                <div className="flex-1 flex col flex-col bg-white/30 rounded-lg p-3 border border-glass" onDragOver={handleDragOver} onDrop={(e) => handleDrop(e, 'pending')}>
                    <div className="flex items-center justify-between mb-4 border-b border-glass pb-2">
                        <h3 className="font-bold text-secondary">準備中</h3>
                        <span className="bg-black/20 text-text-primary px-2 py-0.5 rounded-full text-xs font-bold">{pendingOrders.length}</span>
                    </div>
                    <div className="flex-1 overflow-y-auto pr-1">
                        {pendingOrders.map(order => <TakeawayCard key={order.id} order={order} onOpenDetail={handleOpenDetail} />)}
                        {pendingOrders.length === 0 && <div className="text-center py-8 text-secondary text-sm border border-dashed border-glass rounded bg-white/40">將訂單拖曳至此</div>}
                    </div>
                </div>
                <div className="flex-1 flex col flex-col bg-white/30 rounded-lg p-3 border border-glass" onDragOver={handleDragOver} onDrop={(e) => handleDrop(e, 'ready')}>
                    <div className="flex items-center justify-between mb-4 border-b border-glass pb-2">
                        <h3 className="font-bold text-accent-warning">可取餐 (等待客人)</h3>
                        <span className="bg-accent-warning text-black px-2 py-0.5 rounded-full text-xs font-bold">{readyOrders.length}</span>
                    </div>
                    <div className="flex-1 overflow-y-auto pr-1">
                        {readyOrders.map(order => <TakeawayCard key={order.id} order={order} onOpenDetail={handleOpenDetail} />)}
                        {readyOrders.length === 0 && <div className="text-center py-8 text-secondary text-sm border border-dashed border-glass rounded">無待取餐訂單</div>}
                    </div>
                </div>
            </div>

            {selectedOrder && selectedOrder.status === 'ready' && <ReadyOrderModal order={selectedOrder} onClose={() => setSelectedOrder(null)} />}
            {selectedOrder && selectedOrder.status === 'pending' && <PendingOrderModal order={selectedOrder} onClose={() => setSelectedOrder(null)} onStartOrdering={handleStartOrdering} onCheckout={() => { setCheckoutOrder(selectedOrder); setSelectedOrder(null); }} />}
            {checkoutOrder && <ReadyOrderModal order={checkoutOrder} onClose={() => setCheckoutOrder(null)} />}

            {/* 新增外帶單 — 直接開啟點餐系統（含頁籤） */}
            {isNewOrderOpen && (
                <OrderingModal
                    order={null}
                    onClose={() => setIsNewOrderOpen(false)}
                    onCreatedNew={(_id) => { /* 已建立，將自動顯示在準備中 */ }}
                />
            )}

            {/* 繼續點餐 — 開啟既有訂單 */}
            {orderingOrder && (
                <OrderingModal
                    order={orderingOrder}
                    onClose={() => setOrderingOrderId(null)}
                />
            )}
        </div>
    );
};
