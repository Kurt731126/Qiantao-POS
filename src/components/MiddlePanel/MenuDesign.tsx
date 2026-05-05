import React, { useState, useMemo, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useAppStore } from '../../store/useStore';
import type { MenuItem, CartItem, MenuCategory, MenuSubCategory, PaymentMethod, PrintType } from '../../store/useStore';
import { Search, Plus, Minus, ShoppingCart, ArrowLeft, PenTool, Edit2, Trash2, ChevronRight, GripVertical, Copy } from 'lucide-react';
import {
    DndContext,
    closestCenter,
    KeyboardSensor,
    PointerSensor,
    useSensor,
    useSensors
} from '@dnd-kit/core';
import type { DragEndEvent } from '@dnd-kit/core';
import {
    SortableContext,
    sortableKeyboardCoordinates,
    verticalListSortingStrategy,
    useSortable
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

export const MenuDesign: React.FC = () => {
    const {
        menuCategories,
        currentTab,
        setTab,
        addCategory,
        deleteCategory,
        updateCategory,
        reorderCategory,
        addSubCategory,
        deleteSubCategory,
        updateSubCategory,
        reorderSubCategory,
        duplicateSubCategory,
        addMenuItem,
        updateMenuItem,
        deleteMenuItem,
        reorderMenuItem,
        tables,
        waitlist,
        activeOrderTableId,
        activeOrderCustomerId,
        updateCustomerOrders,
        updateCustomerStatus,
        removeCustomer,
        setActiveOrderInfo,
        checkoutCustomer,
        menuCol1Width,
        menuCol2Width,
        menuFontSizeLevel,
        setMenuCol1Width,
        setMenuCol2Width,
        setMenuFontSizeLevel
    } = useAppStore();

    // States for unified Menu/Order UI
    const [activeCategoryId, setActiveCategoryId] = useState<string>(menuCategories[0]?.id || '');
    const [activeSubCategoryId, setActiveSubCategoryId] = useState<string>('');
    const [selectedNotes, setSelectedNotes] = useState<MenuItem[]>([]);
    const [searchQuery, setSearchQuery] = useState<string>('');
    const [customNote, setCustomNote] = useState<string>('');
    const [editingCartItemId, setEditingCartItemId] = useState<string | null>(null);

    // 新增分類 inline 表單
    const [isAddCategoryFormOpen, setIsAddCategoryFormOpen] = useState(false);
    const [newCategoryName, setNewCategoryName] = useState('');

    // 新增餐點 inline 表單
    const [isAddDishFormOpen, setIsAddDishFormOpen] = useState(false);
    const [newDishName, setNewDishName] = useState('');
    const [newDishPrice, setNewDishPrice] = useState('');

    // 新增註記 inline 表單
    const [isAddNoteFormOpen, setIsAddNoteFormOpen] = useState(false);
    const [newNoteName, setNewNoteName] = useState('');
    const [newNotePrice, setNewNotePrice] = useState('0');

    // 結帳計算機相關 State
    const [isCheckoutModalOpen, setIsCheckoutModalOpen] = useState(false);
    const [receivedAmountStr, setReceivedAmountStr] = useState<string>('0');
    const [calcWaitingForNewValue, setCalcWaitingForNewValue] = useState<boolean>(false);
    const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<PaymentMethod>('cash');

    const [isDraggingCol1, setIsDraggingCol1] = useState(false);
    const [isDraggingCol2, setIsDraggingCol2] = useState(false);

    useEffect(() => {
        const handleMouseMove = (e: MouseEvent) => {
            if (isDraggingCol1) {
                setMenuCol1Width(menuCol1Width + e.movementX);
            }
            if (isDraggingCol2) {
                setMenuCol2Width(menuCol2Width + e.movementX);
            }
        };
        const handleMouseUp = () => {
            setIsDraggingCol1(false);
            setIsDraggingCol2(false);
        };
        if (isDraggingCol1 || isDraggingCol2) {
            window.addEventListener('mousemove', handleMouseMove);
            window.addEventListener('mouseup', handleMouseUp);
        }
        return () => {
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('mouseup', handleMouseUp);
        };
    }, [isDraggingCol1, isDraggingCol2, menuCol1Width, menuCol2Width, setMenuCol1Width, setMenuCol2Width]);

    // Active Order Resolution
    let activeTable;
    let activeCustomer;

    if (activeOrderTableId === 'waitlist') {
        activeTable = { id: 'waitlist', name: '候位區' } as any;
        activeCustomer = waitlist.find(c => c.id === activeOrderCustomerId);
    } else {
        activeTable = tables.find(t => t.id === activeOrderTableId);
        activeCustomer = activeTable?.customers.find(c => c.id === activeOrderCustomerId);
    }
    const cart = activeCustomer?.orders || [];

    // States for Menu Design mode
    const isDesignMode = currentTab === 'menu';

    const activeCategory = menuCategories.find(c => c.id === activeCategoryId) || menuCategories[0];
    const activeSubCategory = activeCategory?.subCategories?.find(sc => sc.id === activeSubCategoryId) || activeCategory?.subCategories?.[0] || null;

    const displayedItems = useMemo(() => {
        if (!searchQuery) return activeSubCategory?.items || [];

        const results: MenuItem[] = [];
        menuCategories.forEach(c => {
            c.subCategories?.forEach(sc => {
                sc.items.forEach(item => {
                    if (item.name.includes(searchQuery) || item.description?.includes(searchQuery)) {
                        results.push(item);
                    }
                });
            });
        });
        return results;
    }, [searchQuery, activeSubCategory, menuCategories]);

    const handleAddToCart = (item: MenuItem) => {
        if (isDesignMode || !activeTable || !activeCustomer) return;

        let newCart = [...cart];
        const existing = newCart.find((i: CartItem) => i.id === item.id);
        if (existing) {
            newCart = newCart.map((i: CartItem) => i.id === item.id ? { ...i, quantity: i.quantity + 1 } : i);
        } else {
            newCart = [...newCart, { ...item, quantity: 1 }];
        }
        updateCustomerOrders(activeTable.id, activeCustomer.id, newCart);
    };

    const handleConfirmAdd = () => {
        if (!activeTable || !activeCustomer || !activeSubCategory) return;

        const priceMatch = activeSubCategory.name.match(/\$(\d+)/);
        const basePrice = priceMatch ? parseInt(priceMatch[1], 10) : 0;

        let finalPrice = basePrice;
        const noteTexts: string[] = [];

        selectedNotes.forEach(note => {
            finalPrice += note.price;
            noteTexts.push(note.name + (note.price > 0 ? ` (+$${note.price})` : ''));
        });

        if (customNote.trim()) {
            noteTexts.push(customNote.trim());
        }

        let combinedName = activeSubCategory.name;

        const consolidatedItem: MenuItem = {
            id: editingCartItemId || `meal_${Date.now()}`,
            name: combinedName,
            baseName: combinedName,
            price: finalPrice,
            description: '',
            notes: noteTexts
        };

        let newCart = [...cart];

        if (editingCartItemId) {
            // 編輯模式：直接取代原有項目
            const editingItem = newCart.find((i: CartItem) => i.id === editingCartItemId);
            const qty = editingItem?.quantity || 1;
            newCart = newCart.map((i: CartItem) =>
                i.id === editingCartItemId
                    ? { ...consolidatedItem, quantity: qty }
                    : i
            );
            setEditingCartItemId(null);
        } else {
            // 新增模式：檢查是否已有相同品項
            const existing = newCart.find((i: CartItem) =>
                i.name === consolidatedItem.name &&
                i.price === consolidatedItem.price &&
                JSON.stringify(i.notes || []) === JSON.stringify(consolidatedItem.notes || [])
            );

            if (existing) {
                newCart = newCart.map((i: CartItem) => i.id === existing.id ? { ...i, quantity: i.quantity + 1 } : i);
            } else {
                newCart.push({ ...consolidatedItem, quantity: 1 });
            }
        }

        updateCustomerOrders(activeTable.id, activeCustomer.id, newCart);

        setSelectedNotes([]);
        setCustomNote('');
    };

    const handleEditCartItem = (item: CartItem) => {
        // 找到該品項對應的次分類（餐點）
        const mealName = item.baseName || item.name;
        let foundCatId = '';
        let foundSubCatId = '';

        for (const cat of menuCategories) {
            for (const sc of cat.subCategories || []) {
                if (sc.name === mealName) {
                    foundCatId = cat.id;
                    foundSubCatId = sc.id;
                    break;
                }
            }
            if (foundCatId) break;
        }

        if (foundCatId && foundSubCatId) {
            setActiveCategoryId(foundCatId);
            setActiveSubCategoryId(foundSubCatId);
        }

        // 從 item.notes 反查已選取的 MenuItem
        const foundSubCat = menuCategories
            .find(c => c.id === (foundCatId || activeCategoryId))
            ?.subCategories?.find(sc => sc.id === (foundSubCatId || activeSubCategoryId));

        if (foundSubCat && item.notes) {
            const matchedNotes: MenuItem[] = [];
            let remainingCustomNote = '';
            for (const noteText of item.notes) {
                // 去除價格標記比對
                const cleanNote = noteText.replace(/\s*\(\+\$\d+\)$/, '');
                const matched = foundSubCat.items.find(mi => mi.name === cleanNote);
                if (matched) {
                    matchedNotes.push(matched);
                } else {
                    // 找不到對應的 MenuItem，歸類為手動輸入
                    remainingCustomNote = noteText;
                }
            }
            setSelectedNotes(matchedNotes);
            setCustomNote(remainingCustomNote);
        } else {
            setSelectedNotes([]);
            setCustomNote('');
        }

        setEditingCartItemId(item.id);
    };

    const handleCancelEdit = () => {
        setEditingCartItemId(null);
        setSelectedNotes([]);
        setCustomNote('');
    };

    const handleUpdateQuantity = (id: string, delta: number) => {
        if (!activeTable || !activeCustomer) return;

        const newCart = cart.map((i: CartItem) => {
            if (i.id === id) {
                return { ...i, quantity: Math.max(0, i.quantity + delta) };
            }
            return i;
        }).filter((i: CartItem) => i.quantity > 0);
        updateCustomerOrders(activeTable.id, activeCustomer.id, newCart);
    };

    const totalAmount = cart.reduce((sum: number, item: CartItem) => sum + (item.price * item.quantity), 0);

    const handleAddCategory = () => {
        setNewCategoryName('');
        setIsAddCategoryFormOpen(true);
    };

    const handleConfirmAddCategory = () => {
        if (!newCategoryName.trim()) return;
        addCategory(newCategoryName.trim());
        setIsAddCategoryFormOpen(false);
        setNewCategoryName('');
    };

    const handleAddSubCategory = () => {
        if (!activeCategory) return;
        setNewDishName('');
        setNewDishPrice('');
        setIsAddDishFormOpen(true);
    };

    const handleConfirmAddDish = () => {
        if (!activeCategory || !newDishName.trim()) return;
        const price = parseInt(newDishPrice) || 0;
        const fullName = price > 0 ? `${newDishName.trim()} ($${price})` : newDishName.trim();
        addSubCategory(activeCategory.id, fullName);
        setIsAddDishFormOpen(false);
        setNewDishName('');
        setNewDishPrice('');
    };

    const handleAddMenuItem = () => {
        if (!activeCategory || !activeSubCategory) return;
        setNewNoteName('');
        setNewNotePrice('0');
        setIsAddNoteFormOpen(true);
    };

    const handleConfirmAddNote = () => {
        if (!activeCategory || !activeSubCategory || !newNoteName.trim()) return;
        addMenuItem(activeCategory.id, activeSubCategory.id, {
            name: newNoteName.trim(),
            price: parseInt(newNotePrice) || 0,
            description: ''
        });
        setIsAddNoteFormOpen(false);
        setNewNoteName('');
        setNewNotePrice('0');
    };

    const handleAddSeparator = () => {
        if (!activeCategory || !activeSubCategory) return;
        addMenuItem(activeCategory.id, activeSubCategory.id, {
            name: '──────',
            price: 0,
            description: 'separator'
        });
    };

    const sensors = useSensors(
        useSensor(PointerSensor, { activationConstraint: { delay: 150, tolerance: 5 } }),
        useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
    );

    const handleDragEndCategory = (event: DragEndEvent) => {
        const { active, over } = event;
        if (over && active.id !== over.id) {
            const oldIndex = menuCategories.findIndex(c => c.id === active.id);
            const newIndex = menuCategories.findIndex(c => c.id === over.id);
            reorderCategory(oldIndex, newIndex);
        }
    };

    const handleDragEndSubCategory = (event: DragEndEvent) => {
        const { active, over } = event;
        if (over && active.id !== over.id && activeCategory) {
            const oldIndex = activeCategory.subCategories.findIndex(c => c.id === active.id);
            const newIndex = activeCategory.subCategories.findIndex(c => c.id === over.id);
            reorderSubCategory(activeCategory.id, oldIndex, newIndex);
        }
    };

    const handleDragEndMenuItem = (event: DragEndEvent) => {
        const { active, over } = event;
        if (over && active.id !== over.id && activeCategory && activeSubCategory) {
            const oldIndex = activeSubCategory.items.findIndex(i => i.id === active.id);
            const newIndex = activeSubCategory.items.findIndex(i => i.id === over.id);
            reorderMenuItem(activeCategory.id, activeSubCategory.id, oldIndex, newIndex);
        }
    };

    return (
        <div className="flex-1 flex gap-4 h-full p-2">
            {/* Left Area: Cart (Only shown in Order Mode) */}
            {!isDesignMode && (
                <div className="w-[850px] glass-panel flex flex-col h-full shrink-0">
                    <div className="panel-header px-4 pt-6 pb-4">
                        <h2 className="text-xl font-bold flex items-center justify-between">
                            <span className="flex items-center gap-2"><ShoppingCart size={24} className="text-accent-primary" /> 點餐車</span>
                            <span className="text-base bg-accent-primary text-black px-3 py-1 rounded-full">{cart.reduce((s: number, i: CartItem) => s + i.quantity, 0)}</span>
                        </h2>
                        <div className="mt-3 text-sm text-secondary bg-black/20 p-2.5 rounded">
                            目前桌號: <span className="text-white font-bold mx-1">{activeTable?.name || '--'}</span> | 對象: <span className="text-white font-bold ml-1">{activeCustomer?.name || '--'}</span>
                        </div>
                    </div>

                    <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-2">
                        {cart.map((item: CartItem) => (
                            <div
                                key={item.id}
                                onClick={() => handleEditCartItem(item)}
                                className={`border p-3 rounded-md flex flex-col gap-1 cursor-pointer transition-all hover:scale-[1.01] ${editingCartItemId === item.id
                                    ? 'bg-[var(--accent-primary)]/20 border-[var(--accent-primary)] ring-2 ring-[var(--accent-primary)]'
                                    : 'bg-black/40 border-glass'
                                    }`}
                            >
                                <div className="flex justify-between items-start gap-4">
                                    <div className="flex-1 flex flex-col gap-1">
                                        <span className="font-bold text-lg whitespace-normal break-words leading-tight">
                                            {item.baseName || item.name}
                                        </span>
                                        {item.notes && item.notes.length > 0 && (
                                            <div className="flex flex-wrap gap-1.5">
                                                {item.notes.map((note, idx) => (
                                                    <span key={idx} className="border border-black px-2 py-0.5 text-sm rounded bg-black/10">
                                                        {note.replace(/^- /, '')}
                                                    </span>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                    <span className="text-xl text-accent-primary font-bold whitespace-nowrap">${item.price * item.quantity}</span>
                                </div>

                                <div className="flex items-center justify-between">
                                    <span className="text-sm text-secondary">${item.price} / 份</span>
                                    <div className="flex items-center gap-4 bg-black/60 rounded p-1.5 border border-glass">
                                        <button onClick={() => handleUpdateQuantity(item.id, -1)} className="text-secondary hover:text-white p-1"><Minus size={18} /></button>
                                        <span className="text-base font-bold w-6 text-center">{item.quantity}</span>
                                        <button onClick={() => handleUpdateQuantity(item.id, 1)} className="text-secondary hover:text-white p-1"><Plus size={18} /></button>
                                    </div>
                                </div>
                            </div>
                        ))}

                        {cart.length === 0 && (
                            <div className="flex-1 flex flex-col items-center justify-center text-secondary opacity-50">
                                <ShoppingCart size={64} className="mb-4" />
                                <p className="text-base">購物車是空的</p>
                            </div>
                        )}
                    </div>

                    <div className="p-4 bg-black/30 border-t border-glass">
                        <div className="flex justify-between items-center mb-4">
                            <span className="text-secondary text-xl">總計金額</span>
                            <span className="text-4xl font-bold text-accent-primary">${totalAmount}</span>
                        </div>
                        <div className="flex gap-3">
                            <button
                                className="btn border border-glass bg-white/10 hover:bg-white/20 text-text-primary flex-1 py-4 text-2xl font-bold"
                                disabled={cart.length === 0}
                                onClick={() => {
                                    if (activeCustomer) {
                                        updateCustomerStatus(activeCustomer.id, 'ordered');
                                    }
                                    setTab('dine-in');
                                    setActiveOrderInfo(null, null);
                                }}
                            >
                                出 單
                            </button>
                            <button
                                className="btn btn-primary flex-1 py-4 text-2xl font-bold shadow-lg"
                                disabled={cart.length === 0}
                                onClick={() => {
                                    if (activeOrderTableId === 'waitlist') {
                                        alert('候位區顧客請先安排入座後再結帳。你可以先點「出單」來保留已點餐點。');
                                        return;
                                    }
                                    setIsCheckoutModalOpen(true);
                                }}
                            >
                                結 帳
                            </button>
                            {activeCustomer?.orderStatus === 'paid' && (
                                <button
                                    className="btn btn-secondary flex-1 py-4 text-2xl font-bold shadow-lg"
                                    onClick={() => {
                                        if (confirm('確定要清空此座位嗎？')) {
                                            removeCustomer(activeCustomer.id);
                                            setTab('dine-in');
                                            setActiveOrderInfo(null, null);
                                        }
                                    }}
                                >
                                    離 場
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            )
            }

            {/* Main Menu Area: Categories & Items */}
            <div className={`flex-1 glass-panel flex flex-col h-full relative menu-scale-${menuFontSizeLevel}`}>
                <div className="panel-header flex items-center justify-between px-6 pt-6 pb-4 shrink-0 gap-4">
                    <div className="flex items-center gap-4">
                        {!isDesignMode && (
                            <button
                                onClick={() => setTab('dine-in')}
                                className="bg-black/10 text-text-primary p-2.5 rounded-xl border border-glass hover:bg-black/20 hover:scale-105 active:scale-95 transition-all shadow-sm flex items-center justify-center"
                                title="返回上一頁"
                            >
                                <ArrowLeft size={24} />
                            </button>
                        )}
                        <h2 className="text-2xl font-bold flex items-center gap-2 text-text-primary">
                            {isDesignMode ? <><PenTool size={28} className="text-accent-primary" /> 菜單設計與維護</> : '點餐系統'}
                        </h2>
                        {isDesignMode && (
                            <div className="flex items-center gap-2 bg-black/10 rounded-full px-3 py-1 ml-4 border border-glass">
                                <span className="text-sm font-bold text-secondary">A</span>
                                {[1, 2, 3, 4, 5].map(level => (
                                    <button
                                        key={level}
                                        onClick={() => setMenuFontSizeLevel(level)}
                                        className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${menuFontSizeLevel === level
                                            ? 'bg-accent-primary text-black'
                                            : 'text-secondary hover:text-white hover:bg-black/20'
                                            }`}
                                    >
                                        {level}
                                    </button>
                                ))}
                                <span className="text-xs font-bold text-secondary">a</span>
                            </div>
                        )}
                    </div>
                    <div className="relative w-72">
                        <Search size={16} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-secondary" />
                        <input
                            type="text"
                            className="input-base pl-10"
                            placeholder="搜尋..."
                            value={searchQuery}
                            onChange={e => setSearchQuery(e.target.value)}
                        />
                    </div>
                </div>

                <div className={`flex flex-1 overflow-hidden ${isDraggingCol1 || isDraggingCol2 ? 'select-none pointer-events-none' : ''}`}>
                    {/* Column 1: Main Categories */}
                    <div className="menu-col-main" style={{ width: menuCol1Width }}>
                        <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-2 pointer-events-auto">
                            {isDesignMode && (
                                isAddCategoryFormOpen ? (
                                    <div className="p-4 rounded-xl border border-glass bg-white/60 shadow-md flex flex-col gap-3 animate-fade-in">
                                        <h4 className="font-bold text-base text-text-primary">新增分類</h4>
                                        <input
                                            autoFocus
                                            value={newCategoryName}
                                            onChange={e => setNewCategoryName(e.target.value)}
                                            placeholder="分類名稱（例：主廚推薦）"
                                            className="input-base"
                                            style={{ width: '100%', padding: '10px 14px', fontSize: 16 }}
                                            onKeyDown={e => { if (e.key === 'Enter') handleConfirmAddCategory(); }}
                                        />
                                        <div className="flex gap-2">
                                            <button onClick={handleConfirmAddCategory} disabled={!newCategoryName.trim()}
                                                className="btn btn-primary flex-1 py-2 text-base font-bold">確定</button>
                                            <button onClick={() => setIsAddCategoryFormOpen(false)}
                                                className="btn btn-secondary flex-1 py-2 text-base font-bold">取消</button>
                                        </div>
                                    </div>
                                ) : (
                                    <button
                                        onClick={handleAddCategory}
                                        className="menu-cat-btn !bg-black/5 hover:!bg-black/10 transition-colors text-text-primary shadow-sm"
                                    >
                                        <div className="flex items-center justify-start gap-3 w-full pointer-events-none">
                                            <Plus size={24} className="shrink-0" /> <span className="text-lg font-bold">新增分類</span>
                                        </div>
                                    </button>
                                )
                            )}
                            {isDesignMode ? (
                                <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEndCategory}>
                                    <SortableContext items={menuCategories.map(c => c.id)} strategy={verticalListSortingStrategy}>
                                        {menuCategories.map(cat => (
                                            <SortableCategoryItem
                                                key={cat.id}
                                                cat={cat}
                                                isActive={activeCategory?.id === cat.id}
                                                onSelect={() => { setActiveCategoryId(cat.id); setActiveSubCategoryId(''); }}
                                                onUpdate={(n) => updateCategory(cat.id, n)}
                                                onDelete={() => deleteCategory(cat.id)}
                                            />
                                        ))}
                                    </SortableContext>
                                </DndContext>
                            ) : (
                                menuCategories.map(cat => (
                                    <button
                                        key={cat.id}
                                        onClick={() => {
                                            setActiveCategoryId(cat.id);
                                            setActiveSubCategoryId('');
                                        }}
                                        className={`menu-cat-btn ${activeCategory?.id === cat.id ? 'active' : ''}`}
                                    >
                                        <span className="truncate pr-2">{cat.name}</span>
                                        <ChevronRight size={28} className={activeCategory?.id === cat.id ? 'opacity-100' : 'opacity-0'} />
                                    </button>
                                ))
                            )}
                        </div>
                    </div>

                    {/* Divider 1 */}
                    <div
                        className={`menu-divider pointer-events-auto ${isDraggingCol1 ? 'active' : ''}`}
                        onMouseDown={() => setIsDraggingCol1(true)}
                    />

                    {/* Column 2: Sub Categories */}
                    <div className="menu-col-sub" style={{ width: menuCol2Width }}>
                        <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-2 pointer-events-auto">
                            {isDesignMode && activeCategory && (
                                isAddDishFormOpen ? (
                                    <div className="p-4 rounded-xl border border-glass bg-white/60 shadow-md flex flex-col gap-3 animate-fade-in">
                                        <h4 className="font-bold text-base text-text-primary">新增餐點</h4>
                                        <input
                                            autoFocus
                                            value={newDishName}
                                            onChange={e => setNewDishName(e.target.value)}
                                            placeholder="菜名（例：招牌紅燒牛肉麵）"
                                            className="input-base"
                                            style={{ width: '100%', padding: '10px 14px', fontSize: 16 }}
                                            onKeyDown={e => { if (e.key === 'Enter') handleConfirmAddDish(); }}
                                        />
                                        <input
                                            value={newDishPrice}
                                            onChange={e => setNewDishPrice(e.target.value)}
                                            placeholder="價格（例：220）"
                                            className="input-base"
                                            style={{ width: '100%', padding: '10px 14px', fontSize: 16 }}
                                            type="number"
                                            onKeyDown={e => { if (e.key === 'Enter') handleConfirmAddDish(); }}
                                        />
                                        <div className="flex gap-2">
                                            <button onClick={handleConfirmAddDish} disabled={!newDishName.trim()}
                                                className="btn btn-primary flex-1 py-2 text-base font-bold">確定</button>
                                            <button onClick={() => setIsAddDishFormOpen(false)}
                                                className="btn btn-secondary flex-1 py-2 text-base font-bold">取消</button>
                                        </div>
                                    </div>
                                ) : (
                                    <button
                                        onClick={handleAddSubCategory}
                                        className="menu-subcat-btn !bg-black/5 hover:!bg-black/10 transition-colors text-text-primary shadow-sm"
                                    >
                                        <div className="flex items-center justify-start gap-3 w-full pointer-events-none">
                                            <Plus size={24} className="shrink-0" /> <span className="text-lg font-bold">新增餐點</span>
                                        </div>
                                    </button>
                                )
                            )}
                            {isDesignMode ? (
                                <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEndSubCategory}>
                                    <SortableContext items={activeCategory?.subCategories?.map(sc => sc.id) || []} strategy={verticalListSortingStrategy}>
                                        {activeCategory?.subCategories?.map(sc => (
                                            <SortableSubCategoryItem
                                                key={sc.id}
                                                sc={sc}
                                                isActive={activeSubCategory?.id === sc.id}
                                                onSelect={() => setActiveSubCategoryId(sc.id)}
                                                onUpdate={(n) => updateSubCategory(activeCategory.id, sc.id, n)}
                                                onDelete={() => deleteSubCategory(activeCategory.id, sc.id)}
                                                onDuplicate={() => duplicateSubCategory(activeCategory.id, sc.id)}
                                            />
                                        ))}
                                    </SortableContext>
                                </DndContext>
                            ) : (
                                activeCategory?.subCategories?.map(sc => (
                                    <button
                                        key={sc.id}
                                        onClick={() => setActiveSubCategoryId(sc.id)}
                                        className={`menu-subcat-btn ${activeSubCategory?.id === sc.id ? 'active' : ''}`}
                                    >
                                        {(() => { const m = sc.name.match(/^(.+?)\s*\(\$(\d+)\)\s*$/); return m ? (<span style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', gap: 8 }}><span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' as const }}>{m[1]}</span><span style={{ flexShrink: 0, fontWeight: 700, color: 'var(--text-secondary)' }}>${m[2]}</span></span>) : (<span className="truncate pr-2">{sc.name}</span>); })()}
                                    </button>
                                ))
                            )}

                            {!activeCategory?.subCategories?.length && !isDesignMode && (
                                <div className="text-secondary text-sm text-center py-8">無餐點</div>
                            )}
                        </div>
                    </div>

                    {/* Divider 2 */}
                    <div
                        className={`menu-divider pointer-events-auto ${isDraggingCol2 ? 'active' : ''}`}
                        onMouseDown={() => setIsDraggingCol2(true)}
                    />

                    {/* Column 3: Items Area */}
                    <div className="flex-1 p-6 overflow-y-auto relative bg-white/10 pointer-events-auto">
                        {!isDesignMode && activeSubCategory ? (
                            <div className="flex gap-2 mb-6">
                                <button
                                    onClick={handleConfirmAdd}
                                    className={`flex-1 text-center py-3 font-bold rounded-xl text-xl shadow-sm hover:scale-[1.01] active:scale-[0.99] transition-all flex items-center justify-center gap-2 ${editingCartItemId
                                        ? 'bg-amber-400 text-black'
                                        : 'bg-[var(--accent-primary)] text-black'
                                        }`}
                                >
                                    <ShoppingCart size={24} />
                                    {editingCartItemId
                                        ? `修改確認：${activeSubCategory.name}`
                                        : `確認加入：${searchQuery ? '搜尋結果' : activeSubCategory.name}`
                                    }
                                </button>
                                {editingCartItemId && (
                                    <button
                                        onClick={handleCancelEdit}
                                        className="px-4 py-3 bg-black/30 text-white font-bold rounded-xl text-lg shadow-sm hover:bg-black/50 transition-all"
                                    >
                                        取消
                                    </button>
                                )}
                            </div>
                        ) : (
                            <h3 className="text-xl font-bold mb-6 flex items-center gap-3 text-text-primary">
                                {searchQuery ? '搜尋結果' : (activeSubCategory?.name?.replace(/\s*\(\$\d+\)\s*$/, '') || '請先選擇餐點')}
                                <span className="text-sm font-normal text-secondary bg-black/10 px-3 py-0.5 rounded-full">{displayedItems.length} 項</span>
                            </h3>
                        )}

                        <div className="flex flex-col gap-2">
                            {isDesignMode && activeSubCategory && (
                                <>
                                    {isAddNoteFormOpen ? (
                                        <div className="p-4 rounded-xl border border-glass bg-white/60 shadow-md flex flex-col gap-3 animate-fade-in mb-2">
                                            <h4 className="font-bold text-base text-text-primary">新增註記事項</h4>
                                            <input
                                                autoFocus
                                                value={newNoteName}
                                                onChange={e => setNewNoteName(e.target.value)}
                                                placeholder="註記名稱（例：不加蔥）"
                                                className="input-base"
                                                style={{ width: '100%', padding: '10px 14px', fontSize: 16 }}
                                                onKeyDown={e => { if (e.key === 'Enter') handleConfirmAddNote(); }}
                                            />
                                            <input
                                                value={newNotePrice}
                                                onChange={e => setNewNotePrice(e.target.value)}
                                                placeholder="加價金額（無加價請輸入 0）"
                                                className="input-base"
                                                style={{ width: '100%', padding: '10px 14px', fontSize: 16 }}
                                                type="number"
                                                onKeyDown={e => { if (e.key === 'Enter') handleConfirmAddNote(); }}
                                            />
                                            <div className="flex gap-2">
                                                <button onClick={handleConfirmAddNote} disabled={!newNoteName.trim()}
                                                    className="btn btn-primary flex-1 py-2 text-base font-bold">確定</button>
                                                <button onClick={() => setIsAddNoteFormOpen(false)}
                                                    className="btn btn-secondary flex-1 py-2 text-base font-bold">取消</button>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="flex gap-2 w-full">
                                            <button
                                                onClick={handleAddMenuItem}
                                                className="menu-note-btn !bg-white/20 hover:!bg-white/40 transition-colors text-text-primary shadow-sm flex-1"
                                            >
                                                <div className="flex items-center justify-center gap-2 w-full pointer-events-none">
                                                    <Plus size={18} className="shrink-0" /> <span className="text-base font-bold">新增註記事項</span>
                                                </div>
                                            </button>
                                            <button
                                                onClick={handleAddSeparator}
                                                className="menu-note-btn !bg-white/20 hover:!bg-white/40 transition-colors text-text-primary shadow-sm flex-1"
                                            >
                                                <div className="flex items-center justify-center gap-2 w-full pointer-events-none">
                                                    <Minus size={18} className="shrink-0" /> <span className="text-base font-bold">新增分隔線</span>
                                                </div>
                                            </button>
                                        </div>
                                    )}
                                </>
                            )}
                            {isDesignMode ? (
                                <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEndMenuItem}>
                                    <SortableContext items={displayedItems.map(i => i.id)} strategy={verticalListSortingStrategy}>
                                        {displayedItems.map(item => (
                                            <SortableMenuItemItem
                                                key={item.id}
                                                item={item}
                                                onSelect={() => handleAddToCart(item)}
                                                onUpdate={(n) => updateMenuItem(activeCategory!.id, activeSubCategory!.id, item.id, { name: n })}
                                                onDelete={() => deleteMenuItem(activeCategory!.id, activeSubCategory!.id, item.id)}
                                            />
                                        ))}
                                    </SortableContext>
                                </DndContext>
                            ) : (
                                displayedItems.map(item => {
                                    const isSelected = selectedNotes.some(n => n.id === item.id);
                                    return (
                                        <div key={item.id} className="relative group mb-2">
                                            <div
                                                onClick={() => {
                                                    if (isSelected) {
                                                        setSelectedNotes(prev => prev.filter(n => n.id !== item.id));
                                                    } else {
                                                        setSelectedNotes(prev => [...prev, item]);
                                                    }
                                                }}
                                                role="button"
                                                tabIndex={0}
                                                className={`menu-note-btn text-left ${isSelected ? 'active !bg-[var(--accent-primary)] !text-black shadow-md' : ''}`}
                                            >
                                                <div className="flex items-center gap-3 overflow-hidden">
                                                    <span className="truncate">{item.name}</span>
                                                </div>
                                                {item.price > 0 && (
                                                    <span className={`font-bold text-lg shrink-0 ${isSelected ? 'text-black' : 'text-accent-primary'}`}>+${item.price}</span>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })
                            )}
                        </div>

                        {!isDesignMode && activeSubCategory && activeCustomer && (
                            <div className="mt-6 bg-black/10 p-4 rounded-xl border border-glass animate-fade-in shadow-inner">
                                <h4 className="font-bold mb-3 flex items-center gap-2 text-text-primary"><PenTool size={18} /> 手動輸入專屬註記 (完成後可點擊最上方按鈕加入)</h4>
                                <div className="flex gap-2">
                                    <input
                                        type="text"
                                        className="input-base flex-1 bg-white/40"
                                        placeholder="例如：少冰、不要香菜..."
                                        value={customNote}
                                        onChange={(e) => setCustomNote(e.target.value)}
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter') {
                                                handleConfirmAdd();
                                            }
                                        }}
                                    />
                                </div>
                            </div>
                        )}

                        {displayedItems.length === 0 && (
                            <div className="flex flex-col items-center justify-center h-48 text-secondary border-2 border-dashed border-glass rounded-xl my-4 bg-black/5">
                                <p className="text-lg">目前無註記事項或選項</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* 結帳彈出視窗 - 莫蘭迪色系極簡版 */}
            {isCheckoutModalOpen && createPortal(
                <div style={{ position: 'fixed', inset: 0, zIndex: 99999, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(4px)' }} onClick={() => { setIsCheckoutModalOpen(false); setReceivedAmountStr('0'); }}>
                    <div style={{ background: '#f5f0eb', color: '#3d3d3d', borderRadius: 24, boxShadow: '0 25px 50px rgba(0,0,0,0.25)', overflow: 'hidden', width: '95vw', maxWidth: 620, maxHeight: '95vh', display: 'flex', flexDirection: 'column' as const }} onClick={(e: React.MouseEvent) => e.stopPropagation()}>

                        {/* 頂部：金額顯示區 */}
                        <div style={{ padding: '24px 24px 16px', background: '#ede8e3', borderRadius: '24px 24px 0 0' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                                <span style={{ fontSize: 18, color: '#8a8178' }}>應收金額</span>
                                <span style={{ fontSize: 28, fontWeight: 900, color: '#5a524a' }}>${totalAmount}</span>
                            </div>
                            <div style={{ background: 'white', borderRadius: 16, padding: '16px 24px', marginBottom: 12, border: '2px solid #c9bfb2', boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.06)' }}>
                                <div style={{ fontSize: 11, color: '#a09788', marginBottom: 4 }}>實收金額</div>
                                <div style={{ fontSize: 56, fontWeight: 900, textAlign: 'right' as const, color: '#3d3d3d', letterSpacing: '-0.02em', lineHeight: 1 }}>${receivedAmountStr}</div>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderRadius: 12, padding: '12px 20px', transition: 'all 0.3s', background: Number(receivedAmountStr || '0') >= totalAmount ? '#a8c5b8' : '#d4a9a9', color: Number(receivedAmountStr || '0') >= totalAmount ? '#2d4a3a' : '#5a2d2d' }}>
                                <span style={{ fontSize: 18, fontWeight: 700 }}>找零金額</span>
                                <span style={{ fontSize: 32, fontWeight: 900 }}>${Math.max(0, Number(receivedAmountStr || '0') - totalAmount)}</span>
                            </div>
                        </div>

                        {/* 付款方式選擇 */}
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 8, padding: '8px 16px 0', background: '#f0ebe6' }}>
                            {([['cash', '💵 現金'], ['card', '💳 信用卡'], ['mobile', '📱 行動支付']] as [PaymentMethod, string][]).map(([method, label]) => (
                                <button key={method} onClick={() => setSelectedPaymentMethod(method)} style={{ padding: '12px 0', fontSize: 15, fontWeight: 700, background: selectedPaymentMethod === method ? '#7a9e8e' : '#c9bfb2', color: selectedPaymentMethod === method ? 'white' : '#4a4440', borderRadius: 12, border: 'none', cursor: 'pointer', transition: 'all 0.2s' }}>{label}</button>
                            ))}
                        </div>

                        {/* 快捷面額按鈕（只在現金時顯示） */}
                        {selectedPaymentMethod === 'cash' && (
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 8, padding: '12px 16px', background: '#f0ebe6' }}>
                            {[{ label: '剛好', val: totalAmount.toString() }, { label: '$100', val: '100' }, { label: '$500', val: '500' }, { label: '$1000', val: '1000' }].map(btn => (
                                <button key={btn.label} onClick={() => { setReceivedAmountStr(btn.val); setCalcWaitingForNewValue(true); }} style={{ padding: '14px 0', fontSize: 18, fontWeight: 700, background: '#c9bfb2', color: '#4a4440', borderRadius: 12, border: 'none', cursor: 'pointer' }}>{btn.label}</button>
                            ))}
                        </div>
                        )}

                        {/* 純數字鍵盤（非現金時隱藏） */}
                        {selectedPaymentMethod === 'cash' && (
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 8, padding: '12px 16px', flex: 1, background: '#f5f0eb', minHeight: 0 }}>
                            {['7', '8', '9', '4', '5', '6', '1', '2', '3'].map(num => (
                                <button key={num} onClick={() => { if (calcWaitingForNewValue) { setReceivedAmountStr(num); setCalcWaitingForNewValue(false); } else { setReceivedAmountStr(prev => prev === '0' ? num : prev + num); } }} style={{ padding: '16px 0', fontSize: 32, fontWeight: 700, background: 'white', color: '#3d3d3d', borderRadius: 12, border: '1px solid #e0d8d0', cursor: 'pointer' }}>{num}</button>
                            ))}
                            <button onClick={() => { if (calcWaitingForNewValue) { setReceivedAmountStr('00'); setCalcWaitingForNewValue(false); } else { setReceivedAmountStr(prev => prev === '0' ? '0' : prev + '00'); } }} style={{ padding: '16px 0', fontSize: 32, fontWeight: 700, background: 'white', color: '#3d3d3d', borderRadius: 12, border: '1px solid #e0d8d0', cursor: 'pointer' }}>00</button>
                            <button onClick={() => { if (calcWaitingForNewValue) { setReceivedAmountStr('0'); setCalcWaitingForNewValue(false); } else { setReceivedAmountStr(prev => prev === '0' ? '0' : prev + '0'); } }} style={{ padding: '16px 0', fontSize: 32, fontWeight: 700, background: 'white', color: '#3d3d3d', borderRadius: 12, border: '1px solid #e0d8d0', cursor: 'pointer' }}>0</button>
                            <button onClick={() => setReceivedAmountStr(prev => prev.length > 1 ? prev.slice(0, -1) : '0')} style={{ padding: '16px 0', fontSize: 24, fontWeight: 700, background: '#d4ccc3', color: '#5a524a', borderRadius: 12, border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>⌫</button>
                        </div>
                        )}

                        {/* 底部操作區 */}
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, padding: 16, background: '#ede8e3', borderRadius: '0 0 24px 24px' }}>
                            <button onClick={() => { setReceivedAmountStr('0'); setCalcWaitingForNewValue(false); }} style={{ padding: '16px 0', fontSize: 18, fontWeight: 700, background: '#d4a9a9', color: 'white', borderRadius: 12, border: 'none', cursor: 'pointer' }}>清除</button>
                            <button onClick={() => { setIsCheckoutModalOpen(false); setReceivedAmountStr('0'); setCalcWaitingForNewValue(false); }} style={{ padding: '16px 0', fontSize: 18, fontWeight: 700, background: '#b8ad9f', color: 'white', borderRadius: 12, border: 'none', cursor: 'pointer' }}>取消</button>
                            <button
                                onClick={() => {
                                    const received = selectedPaymentMethod === 'cash' ? Number(receivedAmountStr || '0') : totalAmount;
                                    if (selectedPaymentMethod === 'cash' && received < totalAmount) { alert('實收金額不足！'); return; }
                                    if (activeCustomer) {
                                        const items = cart.map((i: CartItem) => ({ name: i.baseName || i.name, quantity: i.quantity, price: i.price }));
                                        const tableInfo = activeTable ? activeTable.name : undefined;
                                        checkoutCustomer(activeCustomer.id, totalAmount, selectedPaymentMethod, items, tableInfo);
                                    }
                                    setIsCheckoutModalOpen(false); setReceivedAmountStr('0'); setCalcWaitingForNewValue(false);
                                    setTab('dine-in'); setActiveOrderInfo(null, null);
                                }}
                                disabled={selectedPaymentMethod === 'cash' && Number(receivedAmountStr || '0') < totalAmount}
                                style={{ gridColumn: 'span 2', padding: '20px 0', fontSize: 28, fontWeight: 900, borderRadius: 12, border: 'none', cursor: Number(receivedAmountStr || '0') >= totalAmount ? 'pointer' : 'not-allowed', transition: 'all 0.3s', background: Number(receivedAmountStr || '0') >= totalAmount ? '#a8c5b8' : '#d4ccc3', color: Number(receivedAmountStr || '0') >= totalAmount ? '#2d4a3a' : '#a09788', boxShadow: Number(receivedAmountStr || '0') >= totalAmount ? '0 4px 15px rgba(168,197,184,0.4)' : 'none' }}
                            >完成結帳</button>
                        </div>
                    </div>
                </div>
                , document.body)}

        </div >
    );
};

// --- Sortable Components for Dnd-Kit ---

interface SortableCategoryProps {
    cat: MenuCategory;
    isActive: boolean;
    onSelect: () => void;
    onUpdate: (newName: string) => void;
    onDelete: () => void;
}

const SortableCategoryItem: React.FC<SortableCategoryProps> = ({ cat, isActive, onSelect, onUpdate, onDelete }) => {
    const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: cat.id });
    const style = { transform: CSS.Transform.toString(transform), transition, zIndex: isDragging ? 10 : 1 };
    const [isEditing, setIsEditing] = useState(false);
    const [editName, setEditName] = useState(cat.name);

    if (isEditing) {
        return (
            <div ref={setNodeRef} style={style} className="mb-3">
                <div className="p-4 rounded-xl border border-glass bg-white/60 shadow-md flex flex-col gap-3 animate-fade-in">
                    <h4 className="font-bold text-base text-text-primary">重新命名分類</h4>
                    <input
                        autoFocus
                        value={editName}
                        onChange={e => setEditName(e.target.value)}
                        className="input-base"
                        style={{ width: '100%', padding: '10px 14px', fontSize: 16 }}
                        onKeyDown={e => { if (e.key === 'Enter' && editName.trim()) { onUpdate(editName.trim()); setIsEditing(false); } if (e.key === 'Escape') setIsEditing(false); }}
                    />
                    <div className="flex gap-2">
                        <button onClick={() => { if (editName.trim()) { onUpdate(editName.trim()); setIsEditing(false); } }}
                            disabled={!editName.trim()} className="btn btn-primary flex-1 py-2 text-base font-bold">確定</button>
                        <button onClick={() => setIsEditing(false)}
                            className="btn btn-secondary flex-1 py-2 text-base font-bold">取消</button>
                    </div>
                </div>
            </div>
        );
    }

    const { updateCategoryPrintType } = useAppStore();
    const currentPrintType: PrintType = cat.printType || 'kitchen';

    return (
        <div ref={setNodeRef} style={style} className={`relative group mb-3 ${isDragging ? 'opacity-50' : ''}`}>
            <div
                onClick={onSelect}
                role="button"
                tabIndex={0}
                className={`menu-cat-btn ${isActive ? 'active' : ''}`}
            >
                <div className="flex items-center gap-3 overflow-hidden" style={{ flex: 1 }}>
                    <div {...listeners} {...attributes} className="menu-drag-handle">
                        <GripVertical size={32} />
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column' as const, overflow: 'hidden', flex: 1, gap: 4 }}>
                        <span className="truncate">{cat.name}</span>
                        {/* 列印類型標籤 */}
                        <button
                            onClick={(e) => {
                                e.stopPropagation();
                                updateCategoryPrintType(cat.id, currentPrintType === 'kitchen' ? 'drink' : 'kitchen');
                            }}
                            style={{
                                fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 6,
                                border: 'none', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4,
                                alignSelf: 'flex-start', transition: 'all 0.2s',
                                background: currentPrintType === 'kitchen' ? 'rgba(194,153,88,0.25)' : 'rgba(107,158,194,0.25)',
                                color: currentPrintType === 'kitchen' ? 'var(--accent-primary)' : 'var(--accent-info, #6b9ec2)',
                            }}
                            title="點擊切換列印類型"
                        >
                            {currentPrintType === 'kitchen' ? '🍛 主餐單' : '🥤 飲料冰品單'}
                        </button>
                    </div>
                </div>
                <ChevronRight size={28} className={isActive ? 'opacity-100' : 'opacity-0'} style={{ flexShrink: 0 }} />
            </div>
            <div className="menu-action-group">
                <button
                    onClick={(e) => { e.stopPropagation(); setEditName(cat.name); setIsEditing(true); }}
                    className="menu-action-icon"
                    title="編輯名稱"
                >
                    <Edit2 size={24} />
                </button>
                <button
                    onClick={(e) => { e.stopPropagation(); if (confirm(`確定要刪除「${cat.name}」？`)) onDelete(); }}
                    className="menu-action-icon danger"
                    title="刪除"
                >
                    <Trash2 size={24} />
                </button>
            </div>
        </div>
    );
};

interface SortableSubCategoryProps {
    sc: MenuSubCategory;
    isActive: boolean;
    onSelect: () => void;
    onUpdate: (newName: string) => void;
    onDelete: () => void;
    onDuplicate?: () => void;
}

const SortableSubCategoryItem: React.FC<SortableSubCategoryProps> = ({ sc, isActive, onSelect, onUpdate, onDelete, onDuplicate }) => {
    const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: sc.id });
    const style = { transform: CSS.Transform.toString(transform), transition, zIndex: isDragging ? 10 : 1 };
    const [isEditing, setIsEditing] = useState(false);
    const [editName, setEditName] = useState('');
    const [editPrice, setEditPrice] = useState('');

    const startEdit = () => {
        // 支援價格在任意位置：「品名 ($320)」、「品名 (複製) ($320)」、「品名 ($320) (複製)」
        const m = sc.name.match(/\(\$(\d+)\)/);
        if (m) {
            setEditName(sc.name.replace(/\s*\(\$\d+\)\s*/g, ' ').trim());
            setEditPrice(m[1]);
        } else {
            setEditName(sc.name);
            setEditPrice('');
        }
        setIsEditing(true);
    };
    const confirmEdit = () => {
        if (!editName.trim()) return;
        const price = parseInt(editPrice) || 0;
        const fullName = price > 0 ? `${editName.trim()} ($${price})` : editName.trim();
        onUpdate(fullName);
        setIsEditing(false);
    };

    if (isEditing) {
        return (
            <div ref={setNodeRef} style={style} className="mb-3">
                <div className="p-4 rounded-xl border border-glass bg-white/60 shadow-md flex flex-col gap-3 animate-fade-in">
                    <h4 className="font-bold text-base text-text-primary">修改餐點</h4>
                    <input
                        autoFocus
                        value={editName}
                        onChange={e => setEditName(e.target.value)}
                        placeholder="菜名"
                        className="input-base"
                        style={{ width: '100%', padding: '10px 14px', fontSize: 16 }}
                        onKeyDown={e => { if (e.key === 'Enter') confirmEdit(); if (e.key === 'Escape') setIsEditing(false); }}
                    />
                    <input
                        value={editPrice}
                        onChange={e => setEditPrice(e.target.value)}
                        placeholder="價格（例：220）"
                        className="input-base"
                        style={{ width: '100%', padding: '10px 14px', fontSize: 16 }}
                        type="number"
                        onKeyDown={e => { if (e.key === 'Enter') confirmEdit(); if (e.key === 'Escape') setIsEditing(false); }}
                    />
                    <div className="flex gap-2">
                        <button onClick={confirmEdit} disabled={!editName.trim()}
                            className="btn btn-primary flex-1 py-2 text-base font-bold">確定</button>
                        <button onClick={() => setIsEditing(false)}
                            className="btn btn-secondary flex-1 py-2 text-base font-bold">取消</button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div ref={setNodeRef} style={style} className={`relative group mb-3 ${isDragging ? 'opacity-50' : ''}`}>
            <div
                onClick={onSelect}
                role="button"
                tabIndex={0}
                className={`menu-subcat-btn ${isActive ? 'active' : ''}`}
            >
                <div className="flex items-center gap-3 overflow-hidden" style={{ width: '100%' }}>
                    <div {...listeners} {...attributes} className="menu-drag-handle">
                        <GripVertical size={32} />
                    </div>
                    {(() => { const m = sc.name.match(/^(.+?)\s*\(\$(\d+)\)\s*$/); return m ? (<span style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flex: 1, minWidth: 0, gap: 8 }}><span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' as const }}>{m[1]}</span><span style={{ flexShrink: 0, fontWeight: 700, color: 'var(--text-secondary)' }}>${m[2]}</span></span>) : (<span className="truncate">{sc.name}</span>); })()}
                </div>
            </div>
            <div className="menu-action-group">
                {onDuplicate && (
                    <button
                        onClick={(e) => { e.stopPropagation(); onDuplicate(); }}
                        className="menu-action-icon"
                        title="複製"
                    >
                        <Copy size={24} />
                    </button>
                )}
                <button
                    onClick={(e) => { e.stopPropagation(); startEdit(); }}
                    className="menu-action-icon"
                    title="編輯名稱"
                >
                    <Edit2 size={24} />
                </button>
                <button
                    onClick={(e) => { e.stopPropagation(); if (confirm(`確定要刪除「${sc.name}」？`)) onDelete(); }}
                    className="menu-action-icon danger"
                    title="刪除"
                >
                    <Trash2 size={24} />
                </button>
            </div>
        </div>
    );
};

interface SortableMenuItemProps {
    item: MenuItem;
    onSelect: () => void;
    onUpdate: (newName: string) => void;
    onDelete: () => void;
}

const SortableMenuItemItem: React.FC<SortableMenuItemProps> = ({ item, onSelect, onUpdate, onDelete }) => {
    const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: item.id });
    const style = { transform: CSS.Transform.toString(transform), transition, zIndex: isDragging ? 10 : 1 };
    const [isEditing, setIsEditing] = useState(false);
    const [editName, setEditName] = useState(item.name);

    if (isEditing) {
        return (
            <div ref={setNodeRef} style={style} className="mb-2">
                <div className="p-4 rounded-xl border border-glass bg-white/60 shadow-md flex flex-col gap-3 animate-fade-in">
                    <h4 className="font-bold text-base text-text-primary">修改註記名稱</h4>
                    <input
                        autoFocus
                        value={editName}
                        onChange={e => setEditName(e.target.value)}
                        className="input-base"
                        style={{ width: '100%', padding: '10px 14px', fontSize: 16 }}
                        onKeyDown={e => { if (e.key === 'Enter' && editName.trim()) { onUpdate(editName.trim()); setIsEditing(false); } if (e.key === 'Escape') setIsEditing(false); }}
                    />
                    <div className="flex gap-2">
                        <button onClick={() => { if (editName.trim()) { onUpdate(editName.trim()); setIsEditing(false); } }}
                            disabled={!editName.trim()} className="btn btn-primary flex-1 py-2 text-base font-bold">確定</button>
                        <button onClick={() => setIsEditing(false)}
                            className="btn btn-secondary flex-1 py-2 text-base font-bold">取消</button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div ref={setNodeRef} style={style} className={`relative group mb-2 ${isDragging ? 'opacity-50' : ''}`}>
            <div
                onClick={onSelect}
                role="button"
                tabIndex={0}
                className="menu-note-btn text-left"
            >
                <div className="flex items-center gap-3 overflow-hidden">
                    <div {...listeners} {...attributes} className="menu-drag-handle">
                        <GripVertical size={32} />
                    </div>
                    <span className="truncate">{item.name}</span>
                </div>
                {item.price > 0 && (
                    <span className="font-bold text-lg shrink-0 text-accent-primary">+${item.price}</span>
                )}
            </div>

            <div className="menu-action-group">
                <button
                    onClick={(e) => { e.stopPropagation(); setEditName(item.name); setIsEditing(true); }}
                    className="menu-action-icon"
                    title="編輯名稱"
                >
                    <Edit2 size={24} />
                </button>
                <button
                    onClick={(e) => { e.stopPropagation(); if (confirm(`確定要刪除「${item.name}」？`)) onDelete(); }}
                    className="menu-action-icon danger"
                    title="刪除"
                >
                    <Trash2 size={24} />
                </button>
            </div>
        </div>
    );
};
