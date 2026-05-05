import React, { useState, useRef, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useAppStore } from '../../store/useStore';
import type { TableItem, CartItem, PaymentMethod, WaiterCustomer, PrintType } from '../../store/useStore';
import { Settings, Plus, Save, X, ShoppingCart, ShoppingBag, ChevronRight, Minus, Search, PenTool, Banknote, CreditCard, Smartphone, Users, Phone, Baby, FileText } from 'lucide-react';

/* ═════════════════════════════════════════════════════════════
   內用點餐 Modal — 與外帶點餐系統完全一致的 UI
   ═════════════════════════════════════════════════════════════ */

interface DineInOrderingModalProps {
    tableId: string;
    tableName: string;
    customerId: string;
    customerName: string;
    customerSeqNo: string;
    initialCart: CartItem[];
    initialOrderStatus?: 'un_ordered' | 'ordered' | 'paid';
    onClose: () => void;
}

export const DineInOrderingModal = ({ tableId, tableName, customerId, customerName, customerSeqNo, initialCart, initialOrderStatus, onClose }: DineInOrderingModalProps) => {
    const { menuCategories, updateCustomerOrders, menuFontSizeLevel, checkoutCustomer, tables, waitlist, savedCustomers, addSavedCustomer, updateSavedCustomer, printerSettings } = useAppStore();
    const isPaid = initialOrderStatus === 'paid';
    const isOrdered = initialOrderStatus === 'ordered';
    const [activeTab, setActiveTab] = useState<'order' | 'customer'>('order');
    const [showCheckoutModal, setShowCheckoutModal] = useState(false);
    const [receivedAmountStr, setReceivedAmountStr] = useState<string>('0');
    const [waitingForNew, setWaitingForNew] = useState(false);

    // 取得顧客完整資料
    const getCustomerFull = (): WaiterCustomer | undefined => {
        if (tableId === 'waitlist') {
            return waitlist.find(c => c.id === customerId);
        }
        for (const t of tables) {
            const found = t.customers.find(c => c.id === customerId);
            if (found) return found;
        }
        return undefined;
    };
    const customerFull = getCustomerFull();
    const [editableName, setEditableName] = useState(customerFull?.name || customerName);
    const [editablePhone, setEditablePhone] = useState(customerFull?.phone || '');
    const [editableNotes, setEditableNotes] = useState(customerFull?.notes || '');
    const [editableAdults, setEditableAdults] = useState(customerFull?.peopleCount.adults ?? 2);
    const [editableChildren, setEditableChildren] = useState(customerFull?.peopleCount.children ?? 0);
    const [editableHighchairs, setEditableHighchairs] = useState(customerFull?.peopleCount.highchairs ?? 0);
    const [selectedSavedCustomerId, setSelectedSavedCustomerId] = useState<string | null>(null);

    // 將 CartItem[] 轉成本地 cart 格式 {name, quantity, price, notes?}
    type LocalCartItem = { name: string; quantity: number; price: number; notes?: string };
    const convertToLocal = (items: CartItem[]): LocalCartItem[] =>
        items.map(i => ({
            name: i.baseName || i.name,
            quantity: i.quantity,
            price: i.price,
            notes: Array.isArray(i.notes) ? i.notes.join(', ') : undefined,
        }));

    const [cart, setCart] = useState<LocalCartItem[]>(convertToLocal(initialCart));
    const [activeCategoryId, setActiveCategoryId] = useState<string>(menuCategories[0]?.id || '');
    const [activeSubCatId, setActiveSubCatId] = useState<string>('');
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedNotes, setSelectedNotes] = useState<{ id: string; name: string; price: number }[]>([]);
    const [customNote, setCustomNote] = useState('');
    const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<PaymentMethod>('cash');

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

    const cleanDishName = (name: string) => name.replace(/\s*\(\$\d+\)\s*$/, '').trim();

    // 確認加入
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

    // 招待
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

    // 儲存到 store（轉回 CartItem 格式）
    const saveToStore = () => {
        const cartItems: CartItem[] = cart.map((item, idx) => ({
            id: `meal_${Date.now()}_${idx}`,
            name: item.notes ? `${item.name}` : item.name,
            baseName: item.name,
            price: item.price,
            description: '',
            notes: item.notes ? item.notes.split(', ') : [],
            quantity: item.quantity,
        }));
        updateCustomerOrders(tableId, customerId, cartItems);
    };

    // 出單 / 重複出單
    const handleSave = () => {
        saveToStore();
        // 只有未出單狀態才改為 ordered（已出單保持綠色，已結帳保持藍色）
        if (initialOrderStatus === 'un_ordered' || !initialOrderStatus) {
            const state = useAppStore.getState();
            if (tableId === 'waitlist') {
                // 候位區顧客
                state.updateCustomerInWaitlist(customerId, { orderStatus: 'ordered' });
            } else {
                const table = state.tables.find(t => t.id === tableId);
                if (table) {
                    const updatedCustomers = table.customers.map(c =>
                        c.id === customerId ? { ...c, orderStatus: 'ordered' as const } : c
                    );
                    state.updateTable(tableId, { customers: updatedCustomers });
                }
            }
        }
        // ─── 列印廚房單 / 飲料單 ───
        if (printerSettings.enabled) {
            (async () => {
                try {
                    const { printKitchenOrder } = await import('../../services/printer');
                    const now = new Date();
                    const dateStr = now.toLocaleDateString('zh-TW');
                    const timeStr = now.toLocaleTimeString('zh-TW', { hour: '2-digit', minute: '2-digit', hour12: false });

                    // 建立菜品名稱 → printType 對照表
                    const dishPrintTypeMap = new Map<string, PrintType>();
                    menuCategories.forEach(cat => {
                        const pt: PrintType = cat.printType || 'kitchen';
                        cat.subCategories.forEach(sub => {
                            const cleanName = sub.name.replace(/\s*\(\$\d+\)\s*$/, '').trim();
                            dishPrintTypeMap.set(cleanName, pt);
                        });
                    });

                    // 拆分
                    const kitchenItems = cart.filter(i => (dishPrintTypeMap.get(i.name) || 'kitchen') === 'kitchen');
                    const drinkItems = cart.filter(i => (dishPrintTypeMap.get(i.name) || 'kitchen') === 'drink');

                    if (kitchenItems.length > 0) {
                        await printKitchenOrder(printerSettings.ip, {
                            title: '廚 房 單',
                            date: dateStr, time: timeStr,
                            seqNo: customerSeqNo,
                            tableInfo: tableName,
                            items: kitchenItems.map(i => ({ name: i.name, quantity: i.quantity, price: i.price, notes: i.notes })),
                        });
                    }
                    if (drinkItems.length > 0) {
                        await printKitchenOrder(printerSettings.ip, {
                            title: '飲料冰品單',
                            date: dateStr, time: timeStr,
                            seqNo: customerSeqNo,
                            tableInfo: tableName,
                            items: drinkItems.map(i => ({ name: i.name, quantity: i.quantity, price: i.price, notes: i.notes })),
                        });
                    }
                } catch (err) { console.warn('[Printer] 列印失敗:', err); }
            })();
        }
        onClose();
    };

    // 結帳 — 開啟結帳確認畫面
    const handleOpenCheckout = () => {
        saveToStore();
        setShowCheckoutModal(true);
    };

    // 完成結帳
    const handleFinalCheckout = () => {
        const received = selectedPaymentMethod === 'cash' ? Number(receivedAmountStr || '0') : totalAmount;
        if (selectedPaymentMethod === 'cash' && received < totalAmount) { alert('實收金額不足！'); return; }
        const items = cart.map(i => ({ name: i.name, quantity: i.quantity, price: i.price }));
        checkoutCustomer(customerId, totalAmount, selectedPaymentMethod, items, tableName);
        // ─── 自動列印收據 ───
        if (printerSettings.enabled && printerSettings.autoPrint) {
            (async () => {
                try {
                    const { printReceipt } = await import('../../services/printer');
                    const now = new Date();
                    await printReceipt(printerSettings.ip, {
                        date: now.toLocaleDateString('zh-TW'),
                        time: now.toLocaleTimeString('zh-TW', { hour: '2-digit', minute: '2-digit', hour12: false }),
                        seqNo: customerSeqNo,
                        tableInfo: tableName,
                        customerName: editableName || customerName,
                        items: items.map(i => ({ ...i, notes: undefined })),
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

    // X 按鈕關閉：草稿模式儲存（僅存購物車，不改 orderStatus）
    const handleCloseDraft = () => {
        // 已結帳時不需要存草稿，直接關閉
        if (!isPaid) {
            saveToStore();
        }
        onClose();
    };

    const displayMode = '內用';
    const nameKeyword = editableName.trim().toLowerCase();
    const phoneKeyword = editablePhone.trim();
    const filteredSavedCustomers = savedCustomers.filter(c => {
        const nameMatch = nameKeyword ? c.name.toLowerCase().includes(nameKeyword) : true;
        const phoneMatch = phoneKeyword ? c.phone.includes(phoneKeyword) : true;
        return nameMatch && phoneMatch;
    });

    const saveCustomerInfo = () => {
        if (isPaid) return;
        const state = useAppStore.getState();
        const normalizedName = editableName.trim() || '現場客';
        const normalizedPhone = editablePhone.trim();
        const normalizedNotes = editableNotes.trim();
        const updates = {
            name: normalizedName,
            phone: normalizedPhone,
            notes: normalizedNotes,
            peopleCount: {
                adults: Math.max(1, editableAdults),
                children: Math.max(0, editableChildren),
                highchairs: Math.max(0, editableHighchairs),
            },
        };
        if (tableId === 'waitlist') {
            state.updateCustomerInWaitlist(customerId, updates);
            return;
        }
        const targetTable = state.tables.find(t => t.id === tableId);
        if (!targetTable) return;
        const updatedCustomers = targetTable.customers.map(c =>
            c.id === customerId ? { ...c, ...updates } : c
        );
        state.updateTable(tableId, { customers: updatedCustomers });

        // 同步寫入顧客資料庫（右側欄位）
        const matchedCustomer = selectedSavedCustomerId
            ? savedCustomers.find(c => c.id === selectedSavedCustomerId)
            : savedCustomers.find(c =>
                (normalizedPhone && c.phone === normalizedPhone) ||
                (!normalizedPhone && c.name === normalizedName)
            );

        if (matchedCustomer) {
            updateSavedCustomer(matchedCustomer.id, {
                name: normalizedName,
                phone: normalizedPhone,
                notes: normalizedNotes,
            });
            setSelectedSavedCustomerId(matchedCustomer.id);
        } else {
            addSavedCustomer({
                name: normalizedName,
                phone: normalizedPhone,
                notes: normalizedNotes,
            });
        }
    };

    return createPortal(
        <div style={{ position: 'fixed', inset: 0, zIndex: 99999, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.3)', backdropFilter: 'blur(4px)' }}>
            <div className={`glass-panel menu-scale-${menuFontSizeLevel}`} style={{ overflow: 'hidden', width: '100vw', height: 'var(--app-height)', display: 'flex', flexDirection: 'column' as const, borderRadius: 0, boxShadow: '0 25px 50px rgba(0,0,0,0.3)' }}>

                {/* Header */}
                <div className="panel-header" style={{ padding: '10px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0, borderBottom: '1px solid var(--border-glass)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <h2 className="text-xl font-bold flex items-center gap-3" style={{ margin: 0 }}>
                            點餐系統
                            <span style={{ fontSize: 13, fontWeight: 600, background: 'var(--accent-primary)', color: '#222', padding: '3px 12px', borderRadius: 12 }}>
                                {displayMode} — {tableName} — {(editableName || customerName)} (#{customerSeqNo})
                            </span>
                        </h2>
                        <div style={{ display: 'flex', gap: 8, marginLeft: 8 }}>
                            <button
                                onClick={() => setActiveTab('customer')}
                                style={{
                                    padding: '9px 0', width: 135, textAlign: 'center', borderRadius: 10,
                                    border: activeTab === 'customer' ? '2px solid var(--accent-primary)' : '2px solid rgba(0,0,0,0.12)',
                                    cursor: 'pointer', fontSize: 21, fontWeight: 700, transition: 'all 0.2s',
                                    background: activeTab === 'customer' ? 'var(--accent-primary)' : 'rgba(255,255,255,0.5)',
                                    color: activeTab === 'customer' ? '#222' : 'var(--text-secondary)',
                                }}
                            >
                                顧客資訊
                            </button>
                            <button
                                onClick={() => setActiveTab('order')}
                                style={{
                                    padding: '9px 0', width: 135, textAlign: 'center', borderRadius: 10,
                                    border: activeTab === 'order' ? '2px solid var(--accent-primary)' : '2px solid rgba(0,0,0,0.12)',
                                    cursor: 'pointer', fontSize: 21, fontWeight: 700, transition: 'all 0.2s',
                                    background: activeTab === 'order' ? 'var(--accent-primary)' : 'rgba(255,255,255,0.5)',
                                    color: activeTab === 'order' ? '#222' : 'var(--text-secondary)',
                                }}
                            >
                                點餐
                            </button>
                        </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        {activeTab === 'order' && (
                            <div style={{ position: 'relative' as const }}>
                                <Search size={14} style={{ position: 'absolute' as const, left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
                                <input value={searchQuery} onChange={e => setSearchQuery(e.target.value)} placeholder="搜尋..." className="input-base" style={{ paddingLeft: 32, width: 180 }} />
                            </div>
                        )}
                        <button onClick={handleCloseDraft} style={{ background: 'none', border: 'none', cursor: 'pointer', marginLeft: 4 }}><X size={22} color="var(--text-secondary)" /></button>
                    </div>
                </div>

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
                                模式: <span className="text-white font-bold mx-1">{displayMode}</span> | 桌號: <span className="text-white font-bold ml-1">{tableName}</span>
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
                                            <button onClick={() => updateQty(idx, -1)} className="text-secondary hover:text-white p-1" disabled={isPaid} style={isPaid ? { opacity: 0.3, cursor: 'not-allowed' } : {}}><Minus size={18} /></button>
                                            <span className="text-base font-bold w-6 text-center">{item.quantity}</span>
                                            <button onClick={() => updateQty(idx, 1)} className="text-secondary hover:text-white p-1" disabled={isPaid} style={isPaid ? { opacity: 0.3, cursor: 'not-allowed' } : {}}><Plus size={18} /></button>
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
                                <button onClick={handleSave} className="btn border border-glass bg-white/10 hover:bg-white/20 text-text-primary flex-1 py-4 text-2xl font-bold">{(isPaid || isOrdered) ? <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', lineHeight: 1.2 }}><span>重複</span><span>出單</span></span> : '出 單'}</button>
                                <button onClick={handleOpenCheckout} className={`btn flex-1 py-4 text-2xl font-bold ${isPaid ? '' : 'btn-primary shadow-lg'}`} disabled={cart.length === 0 || isPaid} style={isPaid ? { background: 'rgba(107,158,194,0.3)', color: 'var(--accent-info)', cursor: 'not-allowed', opacity: 0.7 } : {}}>{isPaid ? '已結帳' : '結 帳'}</button>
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
                                    <button onClick={handleConfirmAdd} disabled={isPaid}
                                        style={{ flex: 1, padding: '16px 24px', fontWeight: 800, borderRadius: 14, fontSize: 18, border: '2px solid var(--accent-primary)', cursor: isPaid ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, background: 'var(--accent-primary)', color: '#1a1a1a', boxShadow: '0 4px 16px rgba(194,153,88,0.25)', transition: 'all 0.2s', opacity: isPaid ? 0.4 : 1 }}>
                                        <ShoppingCart size={20} />
                                        確認加入
                                    </button>
                                    <button onClick={handleComplimentaryAdd} disabled={isPaid}
                                        style={{ padding: '16px 28px', fontWeight: 800, borderRadius: 14, fontSize: 18, border: '2px solid var(--accent-success, #7eb89a)', cursor: isPaid ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, background: 'var(--accent-success, #7eb89a)', color: 'white', boxShadow: '0 4px 16px rgba(126,184,154,0.25)', transition: 'all 0.2s', opacity: isPaid ? 0.4 : 1 }}>
                                        <ShoppingBag size={20} />
                                        招待
                                    </button>
                                </div>

                                {/* 備註選項 */}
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
                <div style={{ flex: 1, display: 'flex', minHeight: 0, overflow: 'hidden' }}>
                    <div style={{ flex: 1, minWidth: 0, padding: '28px 30px', overflowY: 'auto' as const, borderRight: '1px solid var(--border-glass)' }}>
                        <div style={{ maxWidth: 860, margin: '0 auto', background: 'rgba(255,255,255,0.5)', border: '1px solid var(--border-glass)', borderRadius: 16, padding: 24 }}>
                            <h3 style={{ margin: '0 0 18px', fontSize: 28, fontWeight: 900, color: 'var(--text-primary)' }}>顧客資訊</h3>
                            {customerFull && (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                    <Users size={22} color="var(--accent-primary)" />
                                    <span style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-secondary)' }}>單號 #{customerFull.seqNo || customerSeqNo}</span>
                                    {isPaid && (
                                        <span style={{ marginLeft: 'auto', fontSize: 13, fontWeight: 700, padding: '2px 8px', borderRadius: 6, background: 'var(--accent-info)', color: 'white' }}>
                                            已結帳，僅可查看
                                        </span>
                                    )}
                                </div>

                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                                    <div>
                                        <label style={{ display: 'block', fontSize: 13, fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 4 }}>顧客姓名</label>
                                        <input
                                            className="input-base"
                                            value={editableName}
                                            onChange={e => {
                                                setEditableName(e.target.value);
                                                setSelectedSavedCustomerId(null);
                                            }}
                                            disabled={isPaid}
                                            placeholder="顧客姓名"
                                            style={{ width: '100%', boxSizing: 'border-box' as const }}
                                        />
                                    </div>
                                    <div>
                                        <label style={{ display: 'block', fontSize: 13, fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 4 }}>聯絡手機</label>
                                        <input
                                            className="input-base"
                                            value={editablePhone}
                                            onChange={e => {
                                                setEditablePhone(e.target.value);
                                                setSelectedSavedCustomerId(null);
                                            }}
                                            disabled={isPaid}
                                            placeholder="手機號碼"
                                            style={{ width: '100%', boxSizing: 'border-box' as const }}
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label style={{ display: 'block', fontSize: 13, fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 4 }}>備註</label>
                                    <textarea
                                        className="input-base"
                                        value={editableNotes}
                                        onChange={e => {
                                            setEditableNotes(e.target.value);
                                            setSelectedSavedCustomerId(null);
                                        }}
                                        disabled={isPaid}
                                        placeholder="過敏、特殊需求等備註"
                                        rows={3}
                                        style={{ width: '100%', boxSizing: 'border-box' as const, resize: 'vertical' as const }}
                                    />
                                </div>

                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                                    <div style={{ background: 'rgba(255,255,255,0.65)', border: '1px solid var(--border-glass)', borderRadius: 10, padding: '10px 12px' }}>
                                        <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 8 }}>大人</div>
                                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12 }}>
                                            <button type="button" disabled={isPaid} onClick={() => setEditableAdults(prev => Math.max(1, prev - 1))} className="btn btn-ghost" style={{ width: 34, height: 34, borderRadius: '50%', background: 'white', border: '1px solid var(--border-glass)' }}>-</button>
                                            <span style={{ fontSize: 24, fontWeight: 800, minWidth: 28, textAlign: 'center' }}>{editableAdults}</span>
                                            <button type="button" disabled={isPaid} onClick={() => setEditableAdults(prev => prev + 1)} className="btn btn-ghost" style={{ width: 34, height: 34, borderRadius: '50%', background: 'white', border: '1px solid var(--border-glass)' }}>+</button>
                                        </div>
                                    </div>
                                    <div style={{ background: 'rgba(255,255,255,0.65)', border: '1px solid var(--border-glass)', borderRadius: 10, padding: '10px 12px' }}>
                                        <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 8 }}>小孩</div>
                                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12 }}>
                                            <button type="button" disabled={isPaid} onClick={() => setEditableChildren(prev => Math.max(0, prev - 1))} className="btn btn-ghost" style={{ width: 34, height: 34, borderRadius: '50%', background: 'white', border: '1px solid var(--border-glass)' }}>-</button>
                                            <span style={{ fontSize: 24, fontWeight: 800, minWidth: 28, textAlign: 'center' }}>{editableChildren}</span>
                                            <button type="button" disabled={isPaid} onClick={() => setEditableChildren(prev => prev + 1)} className="btn btn-ghost" style={{ width: 34, height: 34, borderRadius: '50%', background: 'white', border: '1px solid var(--border-glass)' }}>+</button>
                                        </div>
                                    </div>
                                </div>

                                <div style={{ background: 'rgba(255,255,255,0.65)', border: '1px solid var(--border-glass)', borderRadius: 10, padding: '10px 12px' }}>
                                    <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                                        <Baby size={16} color="var(--accent-warning)" /> 兒童座椅需求
                                    </div>
                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12 }}>
                                        <button type="button" disabled={isPaid} onClick={() => setEditableHighchairs(prev => Math.max(0, prev - 1))} className="btn btn-ghost" style={{ width: 34, height: 34, borderRadius: '50%', background: 'white', border: '1px solid var(--border-glass)' }}>-</button>
                                        <span style={{ fontSize: 24, fontWeight: 800, minWidth: 28, textAlign: 'center' }}>{editableHighchairs}</span>
                                        <button type="button" disabled={isPaid} onClick={() => setEditableHighchairs(prev => prev + 1)} className="btn btn-ghost" style={{ width: 34, height: 34, borderRadius: '50%', background: 'white', border: '1px solid var(--border-glass)' }}>+</button>
                                    </div>
                                </div>

                                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 4 }}>
                                    <button
                                        type="button"
                                        onClick={() => setActiveTab('order')}
                                        className="btn"
                                        style={{ border: '1px solid var(--border-glass)', background: 'rgba(255,255,255,0.6)' }}
                                    >
                                        返回點餐
                                    </button>
                                    <button
                                        type="button"
                                        onClick={saveCustomerInfo}
                                        className="btn btn-primary"
                                        disabled={isPaid}
                                        style={{ opacity: isPaid ? 0.5 : 1, cursor: isPaid ? 'not-allowed' : 'pointer' }}
                                    >
                                        儲存顧客資訊
                                    </button>
                                </div>
                            </div>
                            )}
                        </div>
                    </div>

                    <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', background: 'rgba(255,255,255,0.15)', overflow: 'hidden' }}>
                        <div style={{ padding: '16px 18px', borderBottom: '1px solid var(--border-glass)', display: 'flex', alignItems: 'center', gap: 8 }}>
                            <Users size={18} color="var(--accent-primary)" />
                            <span style={{ fontSize: 16, fontWeight: 800, color: 'var(--text-primary)' }}>顧客資料庫</span>
                            <span style={{ fontSize: 12, color: 'var(--text-secondary)', marginLeft: 'auto' }}>{filteredSavedCustomers.length} 位</span>
                        </div>
                        <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border-glass)' }}>
                            <div style={{ position: 'relative' as const }}>
                                <Search size={16} style={{ position: 'absolute' as const, left: 11, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
                                <input
                                    className="input-base"
                                    value={[editableName.trim(), editablePhone.trim()].filter(Boolean).join(' / ')}
                                    readOnly
                                    placeholder="左側輸入姓名或電話會即時篩選"
                                    style={{ width: '100%', boxSizing: 'border-box' as const, paddingLeft: 34 }}
                                />
                            </div>
                        </div>
                        <div style={{ flex: 1, overflowY: 'auto' as const, padding: '8px 12px' }}>
                            {savedCustomers.length === 0 ? (
                                <div style={{ textAlign: 'center', padding: '48px 20px', color: 'var(--text-secondary)' }}>
                                    <Users size={40} style={{ opacity: 0.3, marginBottom: 10 }} />
                                    <div style={{ fontSize: 14, fontWeight: 700 }}>尚無儲存的顧客</div>
                                </div>
                            ) : filteredSavedCustomers.length === 0 ? (
                                <div style={{ textAlign: 'center', padding: '48px 20px', color: 'var(--text-secondary)' }}>
                                    <Search size={32} style={{ opacity: 0.3, marginBottom: 8 }} />
                                    <div style={{ fontSize: 14 }}>找不到符合的顧客</div>
                                </div>
                            ) : (
                                filteredSavedCustomers.map(c => (
                                    <div
                                        key={c.id}
                                        onClick={() => {
                                            if (isPaid) return;
                                            setSelectedSavedCustomerId(c.id);
                                            setEditableName(c.name);
                                            setEditablePhone(c.phone);
                                            setEditableNotes(c.notes || '');
                                        }}
                                        style={{
                                            padding: '10px 12px',
                                            marginBottom: 6,
                                            borderRadius: 10,
                                            cursor: isPaid ? 'default' : 'pointer',
                                            background: selectedSavedCustomerId === c.id ? 'rgba(194,153,88,0.2)' : 'rgba(255,255,255,0.6)',
                                            border: selectedSavedCustomerId === c.id ? '2px solid var(--accent-primary)' : '1px solid rgba(0,0,0,0.08)',
                                            opacity: isPaid ? 0.85 : 1,
                                        }}
                                    >
                                        <div style={{ fontSize: 16, fontWeight: 800, color: 'var(--text-primary)' }}>{c.name}</div>
                                        {c.phone && (
                                            <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 13, color: 'var(--text-secondary)', marginTop: 2 }}>
                                                <Phone size={12} /> {c.phone}
                                            </div>
                                        )}
                                        {c.notes && (
                                            <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 13, color: 'var(--text-secondary)', marginTop: 2 }}>
                                                <FileText size={12} /> {c.notes}
                                            </div>
                                        )}
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>
                )}

                {/* 結帳確認 Modal */}
                {showCheckoutModal && (
                    <div style={{ position: 'fixed', inset: 0, zIndex: 999999, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(4px)' }}>
                        <div style={{ background: '#f5f0eb', color: '#3d3d3d', borderRadius: 24, boxShadow: '0 25px 50px rgba(0,0,0,0.25)', overflow: 'hidden', width: '95vw', maxWidth: 960, maxHeight: '95vh', display: 'flex', flexDirection: 'row' as const }}>
                            {/* 左側：點餐明細 */}
                            <div style={{ flex: 1, display: 'flex', flexDirection: 'column' as const, borderRight: '1px solid #e0d8d0', minWidth: 0 }}>
                                <div style={{ padding: '20px 24px 16px', background: '#ede8e3' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                                        <Users size={20} color="#8a8178" />
                                        <span style={{ fontSize: 22, fontWeight: 900 }}>{customerName}</span>
                                        <span style={{ fontSize: 12, fontWeight: 700, background: '#7a9e8e', color: 'white', padding: '2px 8px', borderRadius: 6 }}>內用</span>
                                        <span style={{ fontSize: 12, fontWeight: 700, background: '#6b9ec2', color: 'white', padding: '2px 8px', borderRadius: 6 }}>#{customerSeqNo}</span>
                                    </div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 14, color: '#8a8178' }}>桌號：{tableName}</div>
                                </div>
                                <div style={{ flex: 1, overflowY: 'auto' as const, padding: '16px 24px' }}>
                                    <div style={{ fontSize: 14, fontWeight: 700, color: '#8a8178', marginBottom: 12 }}>點餐明細</div>
                                    {cart.map((item, idx) => (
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
                                    ))}
                                    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 16px', marginTop: 8, background: '#ede8e3', borderRadius: 12, fontWeight: 900, fontSize: 20 }}>
                                        <span>合計</span><span>${totalAmount}</span>
                                    </div>
                                </div>
                            </div>
                            {/* 右側：收銀 */}
                            <div style={{ width: 360, display: 'flex', flexDirection: 'column' as const, background: '#f5f0eb' }}>
                                <div style={{ display: 'flex', justifyContent: 'flex-end', padding: '12px 16px 0' }}>
                                    <button onClick={() => setShowCheckoutModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={24} color="#8a8178" /></button>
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
                                {/* 付款方式 */}
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 6, padding: '8px 14px', background: '#f0ebe6' }}>
                                    {([['cash', <Banknote size={14} />, '現金'], ['card', <CreditCard size={14} />, '信用卡'], ['mobile', <Smartphone size={14} />, '行動支付']] as [PaymentMethod, React.ReactNode, string][]).map(([method, icon, label]) => (
                                        <button key={method} onClick={() => setSelectedPaymentMethod(method)} style={{ padding: '10px 0', fontSize: 13, fontWeight: 700, background: selectedPaymentMethod === method ? '#7a9e8e' : '#c9bfb2', color: selectedPaymentMethod === method ? 'white' : '#4a4440', borderRadius: 10, border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4, transition: 'all 0.2s' }}>{icon}{label}</button>
                                    ))}
                                </div>
                                {/* 快捷面額 */}
                                {selectedPaymentMethod === 'cash' && (
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 6, padding: '8px 14px', background: '#f0ebe6' }}>
                                    {[{ label: '剛好', val: totalAmount.toString() }, { label: '$100', val: '100' }, { label: '$500', val: '500' }, { label: '$1000', val: '1000' }].map(btn => (
                                        <button key={btn.label} onClick={() => { setReceivedAmountStr(btn.val); setWaitingForNew(true); }} style={{ padding: '10px 0', fontSize: 14, fontWeight: 700, background: '#c9bfb2', color: '#4a4440', borderRadius: 10, border: 'none', cursor: 'pointer' }}>{btn.label}</button>
                                    ))}
                                </div>
                                )}
                                {/* 數字鍵盤 */}
                                {selectedPaymentMethod === 'cash' && (
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 6, padding: '8px 14px', flex: 1, background: '#f5f0eb', minHeight: 0 }}>
                                    {['7','8','9','4','5','6','1','2','3'].map(n => (
                                        <button key={n} onClick={() => { if (waitingForNew) { setReceivedAmountStr(n); setWaitingForNew(false); } else { setReceivedAmountStr(prev => prev === '0' ? n : prev + n); } }}
                                            style={{ padding: '14px 0', fontSize: 24, fontWeight: 700, background: 'white', color: '#3d3d3d', borderRadius: 10, border: '1px solid #e0d8d0', cursor: 'pointer' }}>{n}</button>
                                    ))}
                                    <button onClick={() => { if (waitingForNew) { setReceivedAmountStr('00'); setWaitingForNew(false); } else { setReceivedAmountStr(prev => prev === '0' ? '0' : prev + '00'); } }} style={{ padding: '14px 0', fontSize: 24, fontWeight: 700, background: 'white', color: '#3d3d3d', borderRadius: 10, border: '1px solid #e0d8d0', cursor: 'pointer' }}>00</button>
                                    <button onClick={() => { if (waitingForNew) { setReceivedAmountStr('0'); setWaitingForNew(false); } else { setReceivedAmountStr(prev => prev === '0' ? '0' : prev + '0'); } }} style={{ padding: '14px 0', fontSize: 24, fontWeight: 700, background: 'white', color: '#3d3d3d', borderRadius: 10, border: '1px solid #e0d8d0', cursor: 'pointer' }}>0</button>
                                    <button onClick={() => setReceivedAmountStr(prev => prev.length > 1 ? prev.slice(0, -1) : '0')} style={{ padding: '14px 0', fontSize: 20, fontWeight: 700, background: '#d4ccc3', color: '#5a524a', borderRadius: 10, border: 'none', cursor: 'pointer' }}>⌫</button>
                                </div>
                                )}
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, padding: '8px 14px 12px', background: '#ede8e3' }}>
                                    <button onClick={() => { setReceivedAmountStr('0'); setWaitingForNew(false); }} style={{ padding: '12px 0', fontSize: 15, fontWeight: 700, background: '#d4a9a9', color: 'white', borderRadius: 10, border: 'none', cursor: 'pointer' }}>清除</button>
                                    <button onClick={() => setShowCheckoutModal(false)} style={{ padding: '12px 0', fontSize: 15, fontWeight: 700, background: '#b8ad9f', color: 'white', borderRadius: 10, border: 'none', cursor: 'pointer' }}>取消</button>
                                    <button onClick={handleFinalCheckout} disabled={selectedPaymentMethod === 'cash' && Number(receivedAmountStr || '0') < totalAmount}
                                        style={{ gridColumn: 'span 2', padding: '16px 0', fontSize: 20, fontWeight: 900, borderRadius: 10, border: 'none', cursor: (selectedPaymentMethod !== 'cash' || Number(receivedAmountStr || '0') >= totalAmount) ? 'pointer' : 'not-allowed', background: (selectedPaymentMethod !== 'cash' || Number(receivedAmountStr || '0') >= totalAmount) ? '#a8c5b8' : '#d4ccc3', color: (selectedPaymentMethod !== 'cash' || Number(receivedAmountStr || '0') >= totalAmount) ? '#2d4a3a' : '#a09788', boxShadow: (selectedPaymentMethod !== 'cash' || Number(receivedAmountStr || '0') >= totalAmount) ? '0 4px 15px rgba(168,197,184,0.4)' : 'none' }}>完成結帳</button>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>,
        document.body
    );
};

/* ═════════════════════════════════════════════════════════════
   TableBlock — 桌位元件
   ═════════════════════════════════════════════════════════════ */

const TableBlock = ({
    table,
    isEditMode,
    onUpdate,
    onRemove,
    onOpenOrder,
}: {
    table: TableItem;
    isEditMode: boolean;
    onUpdate: (id: string, updates: Partial<TableItem>) => void;
    onRemove: (id: string) => void;
    onOpenOrder: (tableId: string, customerId: string) => void;
}) => {
    const [isRenaming, setIsRenaming] = useState(false);
    const [nameInput, setNameInput] = useState(table.name);

    const handleDragStart = (e: React.MouseEvent | React.TouchEvent) => {
        if (!isEditMode) return;
        e.stopPropagation();
        const startX = 'clientX' in e ? e.clientX : e.touches[0].clientX;
        const startY = 'clientY' in e ? e.clientY : e.touches[0].clientY;
        const origX = table.x;
        const origY = table.y;

        const handleMove = (moveEvent: MouseEvent | TouchEvent) => {
            const currentX = 'clientX' in moveEvent ? moveEvent.clientX : moveEvent.touches[0].clientX;
            const currentY = 'clientY' in moveEvent ? moveEvent.clientY : moveEvent.touches[0].clientY;
            const dx = currentX - startX;
            const dy = currentY - startY;
            onUpdate(table.id, { x: origX + dx, y: origY + dy });
        };

        const handleEnd = () => {
            window.removeEventListener('mousemove', handleMove);
            window.removeEventListener('mouseup', handleEnd);
            window.removeEventListener('touchmove', handleMove);
            window.removeEventListener('touchend', handleEnd);
        };

        window.addEventListener('mousemove', handleMove);
        window.addEventListener('mouseup', handleEnd);
        window.addEventListener('touchmove', handleMove);
        window.addEventListener('touchend', handleEnd);
    };

    const handleResizeStart = (e: React.MouseEvent | React.TouchEvent) => {
        if (!isEditMode) return;
        e.stopPropagation();
        const startX = 'clientX' in e ? e.clientX : e.touches[0].clientX;
        const startY = 'clientY' in e ? e.clientY : e.touches[0].clientY;
        const origW = table.width;
        const origH = table.height;

        const handleMove = (moveEvent: MouseEvent | TouchEvent) => {
            const currentX = 'clientX' in moveEvent ? moveEvent.clientX : moveEvent.touches[0].clientX;
            const currentY = 'clientY' in moveEvent ? moveEvent.clientY : moveEvent.touches[0].clientY;
            const dw = currentX - startX;
            const dh = currentY - startY;
            const newW = Math.max(60, origW + dw);
            const newH = Math.max(60, origH + dh);
            if (table.shape === 'circle') {
                const size = Math.max(newW, newH);
                onUpdate(table.id, { width: size, height: size });
            } else {
                onUpdate(table.id, { width: newW, height: newH });
            }
        };

        const handleEnd = () => {
            window.removeEventListener('mousemove', handleMove);
            window.removeEventListener('mouseup', handleEnd);
            window.removeEventListener('touchmove', handleMove);
            window.removeEventListener('touchend', handleEnd);
        };

        window.addEventListener('mousemove', handleMove);
        window.addEventListener('mouseup', handleEnd);
        window.addEventListener('touchmove', handleMove);
        window.addEventListener('touchend', handleEnd);
    };

    const handleRenameSubmit = () => {
        onUpdate(table.id, { name: nameInput });
        setIsRenaming(false);
    };

    const isOccupied = table.customers.length > 0;

    const createWalkInCustomer = () => {
        const seqNo = useAppStore.getState().generateSeqNo();
        const newCustomer = {
            id: `walkin-${Date.now()}`,
            name: `現場客`,
            phone: '',
            peopleCount: { adults: 2, children: 0, highchairs: 0 },
            notes: '',
            orders: [],
            seqNo,
            time: new Date().toLocaleTimeString('zh-TW', { hour: '2-digit', minute: '2-digit' }),
        };
        useAppStore.getState().updateTable(table.id, { customers: [...table.customers, newCustomer] });
        onOpenOrder(table.id, newCustomer.id);
    };

    const handleDragOver = (e: React.DragEvent) => {
        if (isEditMode) return;
        e.preventDefault(); // Necessary to allow dropping
    };

    const handleDrop = (e: React.DragEvent) => {
        if (isEditMode) return;
        e.preventDefault();
        const customerId = e.dataTransfer.getData('text/plain');
        if (customerId) {
            useAppStore.getState().assignCustomerToTable(customerId, table.id);
        }
    };

    return (
        <div
            onClick={() => {
                if (!isEditMode) {
                    createWalkInCustomer();
                }
            }}
            onDoubleClick={(e) => {
                if (isEditMode && !isRenaming) {
                    e.stopPropagation();
                    setIsRenaming(true);
                }
            }}
            onMouseDown={handleDragStart}
            onTouchStart={handleDragStart}
            onDragOver={handleDragOver}
            onDrop={handleDrop}
            style={{
                position: 'absolute',
                left: table.x,
                top: table.y,
                width: table.width,
                height: table.height,
                backgroundColor: isOccupied ? 'var(--table-occupied)' : 'var(--table-empty)',
                boxShadow: 'var(--shadow-md)',
                borderRadius: table.shape === 'circle' ? '50%' : '8px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: isEditMode ? 'move' : 'pointer',
                border: isEditMode ? '2px dashed var(--accent-warning)' : '1px solid var(--border-glass)',
                overflow: isEditMode && table.shape === 'circle' ? 'visible' : 'hidden',
                userSelect: 'none',
                zIndex: isEditMode ? 10 : 1,
                transition: 'box-shadow 0.2s, transform 0.15s',
            }}
            className="hover:shadow-lg active:scale-[0.98]"
        >
            {/* Edit mode: Remove and Rename */}
            {isEditMode && (
                <div style={{ position: 'absolute', top: table.shape === 'circle' ? -12 : 4, right: table.shape === 'circle' ? -12 : 4, display: 'flex', gap: 4, zIndex: 20 }}>
                    <button onClick={(e) => { e.stopPropagation(); onRemove(table.id); }}
                        style={{
                            background: 'var(--accent-danger)', color: 'white', border: 'none',
                            borderRadius: '50%', width: 22, height: 22, display: 'flex',
                            alignItems: 'center', justifyContent: 'center', cursor: 'pointer', fontSize: '14px', fontWeight: 'bold', boxShadow: 'var(--shadow-sm)'
                        }}>
                        <X size={14} />
                    </button>
                </div>
            )}

            {/* Table Name / Rename Input — 永遠顯示在左上角 */}
            {isRenaming ? (
                <input value={nameInput} onChange={(e) => setNameInput(e.target.value)}
                    onBlur={handleRenameSubmit} onKeyDown={(e) => { if (e.key === 'Enter') handleRenameSubmit(); }}
                    onClick={(e) => e.stopPropagation()}
                    autoFocus
                    style={{
                        position: 'absolute', top: 8, left: '50%', transform: 'translateX(-50%)',
                        width: '70%', textAlign: 'center', fontSize: '14px', fontWeight: 'bold',
                        background: 'white', border: '2px solid var(--accent-primary)', borderRadius: '4px',
                        color: '#333', padding: '2px 4px', zIndex: 15
                    }}
                />
            ) : (
                <span style={{
                    position: 'absolute',
                    top: 8,
                    left: '50%',
                    transform: 'translateX(-50%)',
                    fontSize: '13px',
                    fontWeight: 800,
                    color: '#333',
                    background: 'rgba(255,255,255,0.82)',
                    border: '1px solid rgba(0,0,0,0.08)',
                    borderRadius: 6,
                    padding: '2px 8px',
                    pointerEvents: 'none',
                    zIndex: 5,
                    lineHeight: 1,
                    maxWidth: '80%',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                }}>
                    {table.name}
                </span>
            )}

            {/* Occupancy Info */}
            {!isEditMode && isOccupied && (
                <div style={{ position: 'absolute', inset: 0, margin: '4px', display: 'flex', alignContent: 'center', justifyContent: 'center', flexWrap: 'wrap', gap: '4px', overflow: 'hidden', padding: '4px', paddingTop: '28px' }}>
                    {table.customers.map((c) => {
                        const styleColor = c.orderStatus === 'paid' ? 'var(--accent-info)' : c.orderStatus === 'ordered' ? 'var(--accent-success)' : 'var(--accent-danger)';
                        return (
                            <div
                                key={c.id}
                                draggable
                                onDragStart={(e) => {
                                    e.stopPropagation();
                                    e.dataTransfer.setData('text/plain', c.id);
                                }}
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onOpenOrder(table.id, c.id);
                                }}
                                style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', backgroundColor: 'white', boxShadow: 'var(--shadow-md)', border: '1px solid var(--border-glass)', borderRadius: '6px', overflow: 'hidden', cursor: 'grab' }}
                                title={`${c.name} (點擊進入點餐)`}
                            >
                                <div style={{ backgroundColor: styleColor, color: 'white', fontSize: '14px', fontWeight: 'bold', padding: '2px 8px', width: '100%', textAlign: 'center' }}>
                                    #{c.seqNo || '000'}
                                </div>
                                <div style={{ color: styleColor, fontSize: '16px', fontWeight: 'bold', padding: '6px 12px', textAlign: 'center', lineHeight: 1.2, maxWidth: '80px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                    {c.name.substring(0, 3)}
                                </div>
                            </div>
                        )
                    })}
                </div>
            )}

            {/* Resize Handle */}
            {isEditMode && (
                <div
                    onMouseDown={handleResizeStart}
                    onTouchStart={handleResizeStart}
                    style={{
                        position: 'absolute',
                        bottom: table.shape === 'circle' ? -12 : 0,
                        right: table.shape === 'circle' ? -12 : 0,
                        width: table.shape === 'circle' ? '22px' : '24px',
                        height: table.shape === 'circle' ? '22px' : '24px',
                        cursor: 'se-resize',
                        backgroundColor: 'rgba(148, 168, 154, 0.5)',
                        border: table.shape === 'circle' ? '1px solid rgba(0,0,0,0.12)' : 'none',
                        borderRadius: table.shape === 'circle' ? '50%' : undefined,
                        borderTopLeftRadius: table.shape === 'circle' ? undefined : '100%',
                        borderBottomRightRadius: table.shape === 'circle' ? undefined : '8px',
                        zIndex: 10
                    }}
                />
            )}
        </div>
    );
};

/* ═════════════════════════════════════════════════════════════
   FloorPlan — 座位圖主元件
   ═════════════════════════════════════════════════════════════ */

export const FloorPlan: React.FC = () => {
    const { tables, isEditMode, toggleEditMode, addTable, updateTable, deleteTable } = useAppStore();
    const canvasRef = useRef<HTMLDivElement>(null);

    // 內用點餐 Modal 狀態
    const [orderingModal, setOrderingModal] = useState<{ tableId: string; customerId: string } | null>(null);

    const handleAddTable = (shape: 'rect' | 'circle' = 'rect') => {
        addTable({
            name: `T${tables.length + 1}`,
            x: 100,
            y: 100,
            width: shape === 'circle' ? 120 : 100,
            height: shape === 'circle' ? 120 : 100,
            shape
        });
    };

    const handleOpenOrder = (tableId: string, customerId: string) => {
        setOrderingModal({ tableId, customerId });
    };

    // 取得 Modal 所需資料
    const modalTable = orderingModal ? tables.find(t => t.id === orderingModal.tableId) : null;
    const modalCustomer = modalTable?.customers.find(c => c.id === orderingModal?.customerId);

    return (
        <div className="floor-plan-container glass-panel flex-col flex-1 h-full">
            <div className="panel-header justify-between flex items-center shrink-0">
                <h2 className="text-xl font-bold flex items-center gap-2">
                    內用座位圖
                    {isEditMode && <span className="bg-accent-warning text-black text-xs px-2 py-0.5 rounded-full font-bold">編輯模式</span>}
                </h2>

                <div className="flex gap-2">
                    {isEditMode && (
                        <>
                            <button className="btn btn-primary" onClick={() => handleAddTable('rect')}>
                                <Plus size={16} className="mr-1" /> 新增方桌
                            </button>
                            <button className="btn btn-primary" onClick={() => handleAddTable('circle')}>
                                <Plus size={16} className="mr-1" /> 新增圓桌
                            </button>
                        </>
                    )}

                    <button
                        className={`btn ${isEditMode ? 'btn-primary' : 'btn-secondary'}`}
                        onClick={toggleEditMode}
                    >
                        {isEditMode ? (
                            <><Save size={16} className="mr-1" /> 儲存平面圖</>
                        ) : (
                            <><Settings size={16} className="mr-1" /> 編輯平面圖</>
                        )}
                    </button>
                </div>
            </div>

            {/* Canvas Area for Floor Plan */}
            <div
                ref={canvasRef}
                className={`canvas-area flex-1 w-full bg-[#111] overflow-hidden rounded relative mt-4 border ${isEditMode ? 'border-accent-warning border-dashed' : 'border-glass'}`}
                style={{ backgroundImage: 'radial-gradient(rgba(255,255,255,0.05) 1px, transparent 1px)', backgroundSize: '20px 20px' }}
            >
                {tables.map(table => (
                    <TableBlock
                        key={table.id}
                        table={table}
                        isEditMode={isEditMode}
                        onUpdate={updateTable}
                        onRemove={deleteTable}
                        onOpenOrder={handleOpenOrder}
                    />
                ))}

                {tables.length === 0 && (
                    <div className="text-secondary absolute inset-0 flex items-center justify-center flex-col gap-2">
                        <Settings size={32} className="opacity-50" />
                        <p>目前沒有任何座位，請進入編輯模式新增</p>
                    </div>
                )}
            </div>

            {/* 內用點餐 Modal */}
            {orderingModal && modalTable && modalCustomer && (
                <DineInOrderingModal
                    tableId={modalTable.id}
                    tableName={modalTable.name}
                    customerId={modalCustomer.id}
                    customerName={modalCustomer.name}
                    customerSeqNo={modalCustomer.seqNo || '---'}
                    initialCart={modalCustomer.orders || []}
                    initialOrderStatus={modalCustomer.orderStatus}
                    onClose={() => setOrderingModal(null)}
                />
            )}
        </div>
    );
};
