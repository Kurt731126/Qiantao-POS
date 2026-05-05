import { create } from 'zustand';
import { persist } from 'zustand/middleware';

// Types
export type TabType = 'dine-in' | 'menu' | 'takeaway' | 'order' | 'settlement' | 'settings';

export type PaymentMethod = 'cash' | 'card' | 'mobile';

export interface DailySettlementHistory {
  id: string;
  date: string;
  totalRevenue: number;
  cashRevenue: number;
  cardRevenue: number;
  mobileRevenue: number;
  dineInCount: number;
  takeawayCount: number;
  openingFloat: number;
  records: SettlementRecord[];
}

export interface SettlementRecord {
  id: string;
  type: 'dine-in' | 'takeaway';
  customerName: string;
  amount: number;
  time: string;
  date: string;
  paymentMethod: PaymentMethod;
  items?: { name: string; quantity: number; price: number }[];
  tableInfo?: string;
}

export interface WaiterCustomer {
  id: string;
  name: string;
  phone: string;
  date?: string;
  time?: string;
  peopleCount: {
    adults: number;
    children: number;
    highchairs: number;
  };
  notes: string;
  seqNo?: string;
  orders?: CartItem[];
  orderStatus?: 'un_ordered' | 'ordered' | 'paid';
}

export interface TableItem {
  id: string;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  shape?: 'rect' | 'circle';
  customers: WaiterCustomer[];
}

export interface TakeawayOrder {
  id: string;
  customerName: string;
  phone: string;
  status: 'pending' | 'ready' | 'completed';
  orderStatus: 'un_ordered' | 'ordered' | 'paid';
  seqNo: string;
  itemCount: number;
  time: string;
  amount?: number;
  items?: { name: string; quantity: number; price: number; notes?: string }[];
}

export interface SavedCustomer {
  id: string;
  name: string;
  phone: string;
  notes: string;
}

export interface MenuItem {
  id: string;
  name: string;
  price: number;
  image?: string;
  description?: string;
  baseName?: string;
  notes?: string[];
}

export interface CartItem extends MenuItem {
  quantity: number;
}

export interface MenuSubCategory {
  id: string;
  name: string;
  items: MenuItem[];
}

export type PrintType = 'kitchen' | 'drink';

export interface MenuCategory {
  id: string;
  name: string;
  subCategories: MenuSubCategory[];
  printType?: PrintType; // 預設 'kitchen'
}

export interface PrinterSettings {
  ip: string;
  enabled: boolean;
  autoPrint: boolean;
}

export interface AppState {
  // UI State
  currentTab: TabType;
  setTab: (tab: TabType) => void;

  // 密碼鎖
  appPassword: string;
  isUnlocked: boolean;
  setAppPassword: (oldPw: string, newPw: string) => boolean;
  unlock: (pw: string) => boolean;

  // Global Sequence Number
  dailySeqNumber: number;
  generateSeqNo: () => string;

  // Reservation Form State
  isReservationFormOpen: boolean;
  editingReservationId: string | null;
  openReservationForm: (id?: string) => void;
  closeReservationForm: () => void;

  // Waitlist State
  waitlist: WaiterCustomer[];
  addCustomerToWaitlist: (customer: Omit<WaiterCustomer, 'id'>) => void;
  updateCustomerInWaitlist: (id: string, updates: Partial<WaiterCustomer>) => void;
  removeCustomerFromWaitlist: (id: string) => void;

  // Table State
  tables: TableItem[];
  isEditMode: boolean;
  toggleEditMode: () => void;
  addTable: (table: Omit<TableItem, 'id' | 'customers'>) => void;
  updateTable: (id: string, updates: Partial<TableItem>) => void;
  deleteTable: (id: string) => void;
  assignCustomerToTable: (customerId: string, tableId: string) => void;
  moveCustomerToWaitlist: (customerId: string) => void;
  checkoutCustomer: (customerId: string, amount: number, paymentMethod: PaymentMethod, items?: { name: string; quantity: number; price: number }[], tableInfo?: string) => void;
  updateCustomerStatus: (customerId: string, status: 'un_ordered' | 'ordered' | 'paid') => void;
  removeCustomer: (customerId: string) => void;

  // Takeaway State
  takeawayOrders: TakeawayOrder[];
  addTakeawayOrder: (order: Omit<TakeawayOrder, 'id' | 'seqNo'>) => void;
  updateTakeawayStatus: (id: string, status: TakeawayOrder['status']) => void;
  updateTakeawayOrderStatus: (id: string, orderStatus: TakeawayOrder['orderStatus']) => void;
  updateTakeawayOrderItems: (id: string, items: TakeawayOrder['items'], amount: number, itemCount: number) => void;
  deleteTakeawayOrder: (id: string) => void;
  completeTakeawayOrder: (id: string, amount: number, paymentMethod: PaymentMethod) => void;

  // Settlement State
  settlements: SettlementRecord[];
  addSettlement: (record: Omit<SettlementRecord, 'id'>) => void;

  // Daily Settlement History
  settlementHistory: DailySettlementHistory[];
  performDailySettlement: () => void;

  // Cash Drawer State
  cashDrawer: { openingFloat: number; floatSetAt: string | null };
  setCashDrawer: (amount: number) => void;

  // Menu State
  menuCategories: MenuCategory[];
  addCategory: (name: string) => void;
  deleteCategory: (id: string) => void;
  updateCategory: (id: string, name: string) => void;
  reorderCategory: (oldIndex: number, newIndex: number) => void;
  addSubCategory: (categoryId: string, name: string) => void;
  deleteSubCategory: (categoryId: string, subCategoryId: string) => void;
  updateSubCategory: (categoryId: string, subCategoryId: string, name: string) => void;
  reorderSubCategory: (categoryId: string, oldIndex: number, newIndex: number) => void;
  duplicateSubCategory: (categoryId: string, subCategoryId: string) => void;
  addMenuItem: (categoryId: string, subCategoryId: string, item: Omit<MenuItem, 'id'>) => void;
  updateMenuItem: (categoryId: string, subCategoryId: string, itemId: string, updates: Partial<MenuItem>) => void;
  deleteMenuItem: (categoryId: string, subCategoryId: string, itemId: string) => void;
  reorderMenuItem: (categoryId: string, subCategoryId: string, oldIndex: number, newIndex: number) => void;

  // UI Settings (Menu Design)
  menuCol1Width: number;
  menuCol2Width: number;
  menuFontSizeLevel: number; // 1 (Largest) to 5 (Smallest)
  setMenuCol1Width: (w: number) => void;
  setMenuCol2Width: (w: number) => void;
  setMenuFontSizeLevel: (level: number) => void;

  // Saved Customer Database
  savedCustomers: SavedCustomer[];
  addSavedCustomer: (customer: Omit<SavedCustomer, 'id'>) => void;
  updateSavedCustomer: (id: string, updates: Partial<SavedCustomer>) => void;
  deleteSavedCustomer: (id: string) => void;

  // Active Order State
  activeOrderTableId: string | null;
  activeOrderCustomerId: string | null;
  setActiveOrderInfo: (tableId: string | null, customerId: string | null) => void;
  updateCustomerOrders: (tableId: string, customerId: string, orders: CartItem[]) => void;

  // 資料匯出/匯入（階段三）
  exportAllData: () => Record<string, unknown>;
  importAllData: (data: Record<string, unknown>) => void;
  clearAllData: () => void;

  // 出單機設定（階段四）
  printerSettings: PrinterSettings;
  setPrinterSettings: (settings: Partial<PrinterSettings>) => void;
  updateCategoryPrintType: (categoryId: string, printType: PrintType) => void;
}

// Initial dummy data for tables
const initialTables: TableItem[] = [
  { id: 't1', name: 'T1', x: 50, y: 50, width: 100, height: 100, customers: [] },
  { id: 't2', name: 'T2', x: 200, y: 50, width: 100, height: 100, customers: [] },
  { id: 't3', name: 'T3', x: 50, y: 200, width: 150, height: 100, customers: [] },
];

const initialMenu: MenuCategory[] = [
  {
    id: 'c1',
    name: '主廚推薦',
    subCategories: [
      {
        id: 'sc1',
        name: '招牌紅燒牛肉麵 ($220)',
        items: [
          { id: 'm1', name: '不加蔥', price: 0, description: '' },
          { id: 'm2', name: '加麵', price: 30, description: '' },
          { id: 'm3', name: '換細麵', price: 0, description: '' },
        ]
      },
      {
        id: 'sc2',
        name: '松露野菇燉飯 ($320)',
        items: [
          { id: 'm4', name: '少飯', price: 0, description: '' },
          { id: 'm5', name: '加起司', price: 20, description: '' },
        ]
      }
    ]
  },
  {
    id: 'c2',
    name: '特製小菜',
    subCategories: [
      {
        id: 'sc3',
        name: '涼拌木耳 ($60)',
        items: [
          { id: 'm6', name: '不要辣', price: 0, description: '' },
          { id: 'm7', name: '多蒜', price: 0, description: '' },
        ]
      },
      {
        id: 'sc4',
        name: '滷水拼盤 ($150)',
        items: [
          { id: 'm8', name: '不要海帶', price: 0, description: '' },
          { id: 'm9', name: '加大', price: 50, description: '' },
        ]
      }
    ]
  }
];

// Initial dummy data for takeaway
const initialTakeaways: TakeawayOrder[] = [
  { id: 'tk1', customerName: '張先生', phone: '0911222333', status: 'pending', orderStatus: 'ordered', seqNo: '003', itemCount: 3, time: '12:30', amount: 570, items: [{ name: '招牌紅燒牛肉麵', quantity: 1, price: 220 }, { name: '松露野菇燉飯', quantity: 1, price: 320 }, { name: '冰紅茶', quantity: 1, price: 30, notes: '少冰' }] },
  { id: 'tk2', customerName: '李小姐', phone: '0988777666', status: 'ready', orderStatus: 'ordered', seqNo: '004', itemCount: 1, time: '12:45', amount: 220, items: [{ name: '招牌紅燒牛肉麵', quantity: 1, price: 220, notes: '不加蔥' }] },
];

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
  currentTab: 'dine-in',
  setTab: (tab) => set({ currentTab: tab }),

  // 密碼鎖
  appPassword: '0109',
  isUnlocked: false,
  setAppPassword: (oldPw, newPw) => {
    const state = get();
    if (state.appPassword !== oldPw) return false;
    set({ appPassword: newPw });
    return true;
  },
  unlock: (pw) => {
    const state = get();
    if (state.appPassword === pw) {
      set({ isUnlocked: true });
      return true;
    }
    return false;
  },

  dailySeqNumber: 4,
  generateSeqNo: () => {
    let newSeq = '';
    set((state) => {
      const nextNo = state.dailySeqNumber + 1;
      newSeq = nextNo.toString().padStart(3, '0');
      return { dailySeqNumber: nextNo };
    });
    return newSeq;
  },

  waitlist: [
    {
      id: 'w1',
      name: '王先生',
      phone: '0912345678',
      peopleCount: { adults: 2, children: 0, highchairs: 0 },
      notes: '舊會員，常點牛肉麵',
      seqNo: '001',
      time: '12:00'
    },
    {
      id: 'w2',
      name: '林小姐',
      phone: '0987654321',
      peopleCount: { adults: 2, children: 1, highchairs: 1 },
      notes: '需要靠窗',
      seqNo: '002',
      time: '12:30'
    }
  ],
  addCustomerToWaitlist: (customer) =>
    set((state) => {
      const nextNo = state.dailySeqNumber + 1;
      const seqNo = nextNo.toString().padStart(3, '0');
      return {
        dailySeqNumber: nextNo,
        waitlist: [...state.waitlist, { ...customer, id: `w${Date.now()}`, seqNo }]
      };
    }),
  updateCustomerInWaitlist: (id, updates) =>
    set((state) => ({
      waitlist: state.waitlist.map((c) => (c.id === id ? { ...c, ...updates } : c))
    })),
  removeCustomerFromWaitlist: (id) =>
    set((state) => ({
      waitlist: state.waitlist.filter((c) => c.id !== id)
    })),

  isReservationFormOpen: false,
  editingReservationId: null,
  openReservationForm: (id) => set({ isReservationFormOpen: true, editingReservationId: id || null }),
  closeReservationForm: () => set({ isReservationFormOpen: false, editingReservationId: null }),

  tables: initialTables,
  isEditMode: false,
  toggleEditMode: () => set((state) => ({ isEditMode: !state.isEditMode })),
  addTable: (table) =>
    set((state) => ({
      tables: [...state.tables, { ...table, id: `t${Date.now()}`, customers: [] }]
    })),
  updateTable: (id, updates) =>
    set((state) => ({
      tables: state.tables.map((t) => (t.id === id ? { ...t, ...updates } : t))
    })),
  deleteTable: (id) =>
    set((state) => ({
      tables: state.tables.filter((t) => t.id !== id)
    })),

  assignCustomerToTable: (customerId, tableId) =>
    set((state) => {
      let customer = state.waitlist.find(c => c.id === customerId);
      const isFromWaitlist = !!customer;

      if (!customer) {
        for (const t of state.tables) {
          const found = t.customers.find(c => c.id === customerId);
          if (found) {
            customer = found;
            break;
          }
        }
      }

      if (!customer) return state;

      return {
        waitlist: isFromWaitlist ? state.waitlist.filter(c => c.id !== customerId) : state.waitlist,
        tables: state.tables.map(t => {
          if (t.id === tableId) {
            if (t.customers.some(c => c.id === customerId)) return t;
            return { ...t, customers: [...t.customers, customer!] };
          }
          if (!isFromWaitlist && t.customers.some(c => c.id === customerId)) {
            return { ...t, customers: t.customers.filter(c => c.id !== customerId) };
          }
          return t;
        })
      };
    }),

  moveCustomerToWaitlist: (customerId) =>
    set((state) => {
      let customerToMove: WaiterCustomer | null = null;
      const newTables = state.tables.map(t => {
        const found = t.customers.find(c => c.id === customerId);
        if (found) {
          customerToMove = found;
          return { ...t, customers: t.customers.filter(c => c.id !== customerId) };
        }
        return t;
      });

      if (!customerToMove) return state; // Customer not found on any table

      return {
        tables: newTables,
        waitlist: [...state.waitlist, customerToMove]
      };
    }),

  checkoutCustomer: (customerId, amount, paymentMethod, items, tableInfo) =>
    set((state) => {
      let customerName = 'Unknown';
      const today = new Date().toISOString().split('T')[0];

      // 搜尋 tables
      const newTables = state.tables.map(t => {
        const found = t.customers.find(c => c.id === customerId);
        if (found) {
          customerName = found.name;
          return { ...t, customers: t.customers.map(c => c.id === customerId ? { ...c, orderStatus: 'paid' as const } : c) };
        }
        return t;
      });

      // 搜尋 waitlist
      const waitlistCustomer = state.waitlist.find(c => c.id === customerId);
      if (waitlistCustomer) {
        customerName = waitlistCustomer.name;
      }
      const newWaitlist = state.waitlist.map(c =>
        c.id === customerId ? { ...c, orderStatus: 'paid' as const } : c
      );

      const newRecord: SettlementRecord = {
        id: `s${Date.now()}`,
        type: 'dine-in',
        customerName,
        amount,
        time: new Date().toLocaleTimeString('zh-TW', { hour: '2-digit', minute: '2-digit' }),
        date: today,
        paymentMethod,
        items,
        tableInfo
      };

      return {
        tables: newTables,
        waitlist: newWaitlist,
        settlements: [newRecord, ...state.settlements]
      };
    }),

  updateCustomerStatus: (customerId, status) =>
    set((state) => ({
      tables: state.tables.map(t => ({
        ...t,
        customers: t.customers.map(c => c.id === customerId ? { ...c, orderStatus: status } : c)
      })),
      waitlist: state.waitlist.map(c => c.id === customerId ? { ...c, orderStatus: status } : c)
    })),

  removeCustomer: (customerId) =>
    set((state) => ({
      tables: state.tables.map(t => ({
        ...t,
        customers: t.customers.filter(c => c.id !== customerId)
      })),
      waitlist: state.waitlist.filter(c => c.id !== customerId)
    })),

  takeawayOrders: initialTakeaways,
  addTakeawayOrder: (order) => {
    const seqNo = useAppStore.getState().generateSeqNo();
    set((state) => ({
      takeawayOrders: [...state.takeawayOrders, { ...order, id: `tk${Date.now()}`, seqNo }]
    }));
  },
  updateTakeawayStatus: (id, status) =>
    set((state) => ({
      takeawayOrders: state.takeawayOrders.map((o) => (o.id === id ? { ...o, status } : o))
    })),
  updateTakeawayOrderStatus: (id, orderStatus) =>
    set((state) => ({
      takeawayOrders: state.takeawayOrders.map((o) => (o.id === id ? { ...o, orderStatus } : o))
    })),
  updateTakeawayOrderItems: (id, items, amount, itemCount) =>
    set((state) => ({
      takeawayOrders: state.takeawayOrders.map((o) => (o.id === id ? { ...o, items, amount, itemCount } : o))
    })),
  deleteTakeawayOrder: (id) =>
    set((state) => ({
      takeawayOrders: state.takeawayOrders.filter((o) => o.id !== id)
    })),
  completeTakeawayOrder: (id, amount, paymentMethod) =>
    set((state) => {
      const order = state.takeawayOrders.find(o => o.id === id);
      if (!order) return state;
      const today = new Date().toISOString().split('T')[0];

      const newRecord: SettlementRecord = {
        id: `s${Date.now()}`,
        type: 'takeaway',
        customerName: order.customerName,
        amount,
        time: new Date().toLocaleTimeString('zh-TW', { hour: '2-digit', minute: '2-digit' }),
        date: today,
        paymentMethod,
        items: order.items?.map(i => ({ name: i.name, quantity: i.quantity, price: i.price })),
        tableInfo: `外帶 #${order.seqNo}`
      };

      return {
        takeawayOrders: state.takeawayOrders.filter(o => o.id !== id),
        settlements: [newRecord, ...state.settlements]
      };
    }),

  // Settlement State
  settlements: [],
  addSettlement: (record) =>
    set((state) => ({
      settlements: [{ ...record, id: `s${Date.now()}` }, ...state.settlements]
    })),

  // Daily Settlement History
  settlementHistory: [],
  performDailySettlement: () =>
    set((state) => {
      const today = new Date().toISOString().split('T')[0];
      const todayRecords = state.settlements.filter(s => s.date === today);
      if (todayRecords.length === 0 && state.waitlist.length === 0 && state.takeawayOrders.length === 0) {
        return state; // 沒有資料，不結算
      }
      const cashRevenue = todayRecords.filter(s => s.paymentMethod === 'cash').reduce((sum, s) => sum + s.amount, 0);
      const cardRevenue = todayRecords.filter(s => s.paymentMethod === 'card').reduce((sum, s) => sum + s.amount, 0);
      const mobileRevenue = todayRecords.filter(s => s.paymentMethod === 'mobile').reduce((sum, s) => sum + s.amount, 0);

      const historyRecord: DailySettlementHistory = {
        id: `dsh_${Date.now()}`,
        date: today,
        totalRevenue: todayRecords.reduce((sum, s) => sum + s.amount, 0),
        cashRevenue,
        cardRevenue,
        mobileRevenue,
        dineInCount: todayRecords.filter(s => s.type === 'dine-in').length,
        takeawayCount: todayRecords.filter(s => s.type === 'takeaway').length,
        openingFloat: state.cashDrawer.openingFloat,
        records: todayRecords,
      };

      return {
        settlementHistory: [historyRecord, ...state.settlementHistory],
        // 重置所有業務資料
        settlements: [],
        waitlist: [],
        tables: state.tables.map(t => ({ ...t, customers: [] })),
        takeawayOrders: [],
        cashDrawer: { openingFloat: 0, floatSetAt: null },
        dailySeqNumber: 0,
      };
    }),

  // Cash Drawer
  cashDrawer: { openingFloat: 0, floatSetAt: null },
  setCashDrawer: (amount) =>
    set({
      cashDrawer: {
        openingFloat: amount,
        floatSetAt: new Date().toLocaleTimeString('zh-TW', { hour: '2-digit', minute: '2-digit' })
      }
    }),

  menuCategories: initialMenu,
  addCategory: (name) =>
    set((state) => ({
      menuCategories: [...state.menuCategories, { id: `c${Date.now()}`, name, subCategories: [] }]
    })),
  deleteCategory: (id) =>
    set((state) => ({
      menuCategories: state.menuCategories.filter(c => c.id !== id)
    })),
  updateCategory: (id, name) =>
    set((state) => ({
      menuCategories: state.menuCategories.map(c => c.id === id ? { ...c, name } : c)
    })),
  reorderCategory: (oldIndex, newIndex) =>
    set((state) => {
      const newCategories = [...state.menuCategories];
      const [movedItem] = newCategories.splice(oldIndex, 1);
      newCategories.splice(newIndex, 0, movedItem);
      return { menuCategories: newCategories };
    }),
  addSubCategory: (categoryId, name) =>
    set((state) => ({
      menuCategories: state.menuCategories.map(c =>
        c.id === categoryId
          ? { ...c, subCategories: [...c.subCategories, { id: `sc${Date.now()}`, name, items: [] }] }
          : c
      )
    })),
  deleteSubCategory: (categoryId, subCategoryId) =>
    set((state) => ({
      menuCategories: state.menuCategories.map(c =>
        c.id === categoryId
          ? { ...c, subCategories: c.subCategories.filter(sc => sc.id !== subCategoryId) }
          : c
      )
    })),
  updateSubCategory: (categoryId, subCategoryId, name) =>
    set((state) => ({
      menuCategories: state.menuCategories.map(c =>
        c.id === categoryId
          ? {
            ...c,
            subCategories: c.subCategories.map(sc => sc.id === subCategoryId ? { ...sc, name } : sc)
          }
          : c
      )
    })),
  reorderSubCategory: (categoryId, oldIndex, newIndex) =>
    set((state) => ({
      menuCategories: state.menuCategories.map(c => {
        if (c.id !== categoryId) return c;
        const newSubCategories = [...c.subCategories];
        const [movedItem] = newSubCategories.splice(oldIndex, 1);
        newSubCategories.splice(newIndex, 0, movedItem);
        return { ...c, subCategories: newSubCategories };
      })
    })),
  duplicateSubCategory: (categoryId, subCategoryId) =>
    set((state) => ({
      menuCategories: state.menuCategories.map(c => {
        if (c.id !== categoryId) return c;
        const targetIndex = c.subCategories.findIndex(sc => sc.id === subCategoryId);
        if (targetIndex === -1) return c;

        const original = c.subCategories[targetIndex];
        // 解析品名與價格，讓「(複製)」插在品名後、價格前
        const nameMatch = original.name.match(/^(.+?)\s*\(\$(\d+)\)\s*$/);
        const dupName = nameMatch
          ? `${nameMatch[1]} (複製) ($${nameMatch[2]})`
          : `${original.name} (複製)`;
        const duplicated: MenuSubCategory = {
          ...original,
          id: `sc${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
          name: dupName,
          items: original.items.map(item => ({
            ...item,
            id: `m${Date.now()}_${Math.random().toString(36).substr(2, 5)}`
          }))
        };

        const newSubCategories = [...c.subCategories];
        newSubCategories.splice(targetIndex + 1, 0, duplicated);

        return { ...c, subCategories: newSubCategories };
      })
    })),
  addMenuItem: (categoryId, subCategoryId, item) =>
    set((state) => ({
      menuCategories: state.menuCategories.map(c =>
        c.id === categoryId
          ? {
            ...c,
            subCategories: c.subCategories.map(sc =>
              sc.id === subCategoryId
                ? { ...sc, items: [...sc.items, { ...item, id: `m${Date.now()}` }] }
                : sc
            )
          }
          : c
      )
    })),
  updateMenuItem: (categoryId, subCategoryId, itemId, updates) =>
    set((state) => ({
      menuCategories: state.menuCategories.map(c =>
        c.id === categoryId
          ? {
            ...c,
            subCategories: c.subCategories.map(sc =>
              sc.id === subCategoryId
                ? { ...sc, items: sc.items.map(m => m.id === itemId ? { ...m, ...updates } : m) }
                : sc
            )
          }
          : c
      )
    })),
  deleteMenuItem: (categoryId, subCategoryId, itemId) =>
    set((state) => ({
      menuCategories: state.menuCategories.map(c =>
        c.id === categoryId
          ? {
            ...c,
            subCategories: c.subCategories.map(sc =>
              sc.id === subCategoryId
                ? { ...sc, items: sc.items.filter(m => m.id !== itemId) }
                : sc
            )
          }
          : c
      )
    })),
  reorderMenuItem: (categoryId, subCategoryId, oldIndex, newIndex) =>
    set((state) => ({
      menuCategories: state.menuCategories.map(c => {
        if (c.id !== categoryId) return c;
        return {
          ...c,
          subCategories: c.subCategories.map(sc => {
            if (sc.id !== subCategoryId) return sc;
            const newItems = [...sc.items];
            const [movedItem] = newItems.splice(oldIndex, 1);
            newItems.splice(newIndex, 0, movedItem);
            return { ...sc, items: newItems };
          })
        };
      })
    })),

  // UI Settings
  menuCol1Width: 250,
  menuCol2Width: 280,
  menuFontSizeLevel: 3,
  setMenuCol1Width: (w) => set({ menuCol1Width: Math.max(150, Math.min(600, w)) }),
  setMenuCol2Width: (w) => set({ menuCol2Width: Math.max(150, Math.min(600, w)) }),
  setMenuFontSizeLevel: (level) => set({ menuFontSizeLevel: Math.max(1, Math.min(5, level)) }),

  // Saved Customer Database
  savedCustomers: [],
  addSavedCustomer: (customer) => set((state) => ({
    savedCustomers: [...state.savedCustomers, { ...customer, id: `sc_${Date.now()}` }]
  })),
  updateSavedCustomer: (id, updates) => set((state) => ({
    savedCustomers: state.savedCustomers.map(c => c.id === id ? { ...c, ...updates } : c)
  })),
  deleteSavedCustomer: (id) => set((state) => ({
    savedCustomers: state.savedCustomers.filter(c => c.id !== id)
  })),

  // Active Order Management
  activeOrderTableId: null,
  activeOrderCustomerId: null,
  setActiveOrderInfo: (tableId, customerId) => set({ activeOrderTableId: tableId, activeOrderCustomerId: customerId }),
  updateCustomerOrders: (tableId, customerId, orders) => set((state) => {
    if (tableId === 'waitlist') {
      return {
        waitlist: state.waitlist.map(c =>
          c.id === customerId ? { ...c, orders } : c
        )
      };
    }
    return {
      tables: state.tables.map(t => {
        if (t.id === tableId) {
          return {
            ...t,
            customers: t.customers.map(c => {
              if (c.id === customerId) {
                return { ...c, orders };
              }
              return c;
            })
          };
        }
        return t;
      })
    };
  }),

  // ─── 資料匯出/匯入（階段三）────────────────────────
  exportAllData: () => {
    const state = get();
    return {
      version: '1.0',
      exportDate: new Date().toISOString(),
      appName: '作伙來 POS',
      data: {
        tables: state.tables,
        waitlist: state.waitlist,
        takeawayOrders: state.takeawayOrders,
        settlements: state.settlements,
        settlementHistory: state.settlementHistory,
        cashDrawer: state.cashDrawer,
        menuCategories: state.menuCategories,
        dailySeqNumber: state.dailySeqNumber,
        menuCol1Width: state.menuCol1Width,
        menuCol2Width: state.menuCol2Width,
        menuFontSizeLevel: state.menuFontSizeLevel,
        savedCustomers: state.savedCustomers,
        appPassword: state.appPassword,
        printerSettings: state.printerSettings,
      },
    };
  },

  importAllData: (data) => {
    const d = data.data as Record<string, unknown> | undefined;
    if (!d) return;
    set({
      tables: (d.tables as TableItem[] | undefined) ?? initialTables,
      waitlist: (d.waitlist as WaiterCustomer[] | undefined) ?? [],
      takeawayOrders: (d.takeawayOrders as TakeawayOrder[] | undefined) ?? [],
      settlements: (d.settlements as SettlementRecord[] | undefined) ?? [],
      settlementHistory: (d.settlementHistory as DailySettlementHistory[] | undefined) ?? [],
      cashDrawer: (d.cashDrawer as { openingFloat: number; floatSetAt: string | null } | undefined) ?? { openingFloat: 0, floatSetAt: null },
      menuCategories: (d.menuCategories as MenuCategory[] | undefined) ?? initialMenu,
      dailySeqNumber: (d.dailySeqNumber as number | undefined) ?? 0,
      menuCol1Width: (d.menuCol1Width as number | undefined) ?? 250,
      menuCol2Width: (d.menuCol2Width as number | undefined) ?? 280,
      menuFontSizeLevel: (d.menuFontSizeLevel as number | undefined) ?? 3,
      savedCustomers: (d.savedCustomers as SavedCustomer[] | undefined) ?? [],
      appPassword: (d.appPassword as string | undefined) ?? '0109',
      printerSettings: (d.printerSettings as PrinterSettings | undefined) ?? { ip: '192.168.50.225', enabled: false, autoPrint: false },
    });
  },

  clearAllData: () => {
    set({
      tables: initialTables.map(t => ({ ...t, customers: [] })),
      waitlist: [],
      takeawayOrders: [],
      settlements: [],
      settlementHistory: [],
      cashDrawer: { openingFloat: 0, floatSetAt: null },
      menuCategories: initialMenu,
      dailySeqNumber: 0,
      menuCol1Width: 250,
      menuCol2Width: 280,
      menuFontSizeLevel: 3,
      savedCustomers: [],
      appPassword: '0109',
      printerSettings: { ip: '192.168.50.225', enabled: false, autoPrint: false },
    });
  },

  // ─── 出單機設定（階段四）────────────────────────────
  printerSettings: { ip: '192.168.50.225', enabled: false, autoPrint: false },
  setPrinterSettings: (settings) => set((state) => ({
    printerSettings: { ...state.printerSettings, ...settings },
  })),
  updateCategoryPrintType: (categoryId, printType) => set((state) => ({
    menuCategories: state.menuCategories.map(c =>
      c.id === categoryId ? { ...c, printType } : c
    ),
  })),
    }),
    {
      name: 'qiantao-pos-storage',
      partialize: (state) => ({
        // 持久化所有業務資料，排除 UI 暫態
        waitlist: state.waitlist,
        tables: state.tables,
        takeawayOrders: state.takeawayOrders,
        settlements: state.settlements,
        settlementHistory: state.settlementHistory,
        cashDrawer: state.cashDrawer,
        menuCategories: state.menuCategories,
        dailySeqNumber: state.dailySeqNumber,
        menuCol1Width: state.menuCol1Width,
        menuCol2Width: state.menuCol2Width,
        menuFontSizeLevel: state.menuFontSizeLevel,
        savedCustomers: state.savedCustomers,
        appPassword: state.appPassword,
        printerSettings: state.printerSettings,
      }) as unknown as AppState,
      // 使用 IndexedDB 取代 localStorage
      storage: {
        getItem: async (name: string) => {
          const { indexedDBStorage } = await import('../db/posDatabase');
          return indexedDBStorage.getItem(name) as any;
        },
        setItem: async (name: string, value: unknown) => {
          const { indexedDBStorage } = await import('../db/posDatabase');
          return indexedDBStorage.setItem(name, value as string);
        },
        removeItem: async (name: string) => {
          const { indexedDBStorage } = await import('../db/posDatabase');
          return indexedDBStorage.removeItem(name);
        },
      },
    }
  )
);
