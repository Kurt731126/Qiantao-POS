import React, { useState, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useAppStore } from '../../store/useStore';
import type { DailySettlementHistory } from '../../store/useStore';
import {
  X, TrendingUp, BarChart3, PieChart, UtensilsCrossed,
  Calendar, DollarSign, Users, Award,
  Coffee, ShoppingBag, Banknote, CreditCard, Smartphone
} from 'lucide-react';

/* ═══════════════════════════════════════════════════════════
   色彩常數
   ═══════════════════════════════════════════════════════════ */
const COLORS = {
  green: '#4a7c59',
  greenBg: 'rgba(74, 124, 89, 0.12)',
  blue: '#3a6fa8',
  blueBg: 'rgba(58, 111, 168, 0.12)',
  purple: '#7a5fa8',
  purpleBg: 'rgba(122, 95, 168, 0.12)',
  orange: '#c47c2b',
  orangeBg: 'rgba(196, 124, 43, 0.12)',
  rose: '#c9908a',
  roseBg: 'rgba(201, 144, 138, 0.12)',
  teal: '#5a9e9e',
  tealBg: 'rgba(90, 158, 158, 0.12)',
};

const CHART_PALETTE = ['#4a7c59', '#3a6fa8', '#7a5fa8', '#c47c2b', '#c9908a', '#5a9e9e', '#b8a08a', '#89a8b8', '#d9b36c', '#94a89a'];

type TabKey = 'overview' | 'revenue' | 'menu';
type RangeKey = '7d' | '30d' | 'all';

/* ═══════════════════════════════════════════════════════════
   工具函式
   ═══════════════════════════════════════════════════════════ */
const fmtMoney = (n: number) => `NT$ ${n.toLocaleString()}`;

const filterByRange = (history: DailySettlementHistory[], range: RangeKey): DailySettlementHistory[] => {
  if (range === 'all') return history;
  const now = new Date();
  const days = range === '7d' ? 7 : 30;
  const cutoff = new Date(now.getTime() - days * 86400000).toISOString().split('T')[0];
  return history.filter(h => h.date >= cutoff);
};

/* ═══════════════════════════════════════════════════════════
   子元件：KPI 卡片
   ═══════════════════════════════════════════════════════════ */
const KpiCard: React.FC<{
  label: string; value: string; sub?: string;
  color: string; bg: string; icon: React.ReactNode;
}> = ({ label, value, sub, color, bg, icon }) => (
  <div style={{
    background: bg, borderRadius: 16, padding: '18px 20px',
    border: `1px solid ${color}22`, display: 'flex', flexDirection: 'column', gap: 6,
    minWidth: 0, flex: 1,
  }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: 6, color }}>
      {icon}
      <span style={{ fontSize: 12, fontWeight: 600 }}>{label}</span>
    </div>
    <div style={{ fontSize: 22, fontWeight: 900, color, lineHeight: 1.2 }}>{value}</div>
    {sub && <div style={{ fontSize: 11, color: '#999' }}>{sub}</div>}
  </div>
);

/* ═══════════════════════════════════════════════════════════
   子元件：長條圖
   ═══════════════════════════════════════════════════════════ */
const BarChart: React.FC<{
  data: { label: string; value: number; color?: string }[];
  maxOverride?: number;
  height?: number;
  showValues?: boolean;
}> = ({ data, maxOverride, height = 220, showValues = true }) => {
  const maxVal = maxOverride ?? Math.max(...data.map(d => d.value), 1);
  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', gap: 4, height, padding: '0 4px' }}>
      {data.map((d, i) => {
        const barH = Math.max((d.value / maxVal) * (height - 40), 2);
        const clr = d.color || CHART_PALETTE[i % CHART_PALETTE.length];
        return (
          <div key={i} style={{
            flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, minWidth: 0,
          }}>
            {showValues && (
              <span style={{ fontSize: 10, fontWeight: 700, color: clr, whiteSpace: 'nowrap' }}>
                {d.value > 0 ? d.value.toLocaleString() : ''}
              </span>
            )}
            <div
              style={{
                width: '100%', maxWidth: 48, height: barH, borderRadius: '6px 6px 2px 2px',
                background: `linear-gradient(180deg, ${clr}, ${clr}88)`,
                transition: 'height 0.5s cubic-bezier(.4,0,.2,1)',
                boxShadow: `0 2px 8px ${clr}33`,
              }}
              title={`${d.label}: ${d.value.toLocaleString()}`}
            />
            <span style={{
              fontSize: 9, color: '#888', textAlign: 'center', lineHeight: 1.2,
              overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', width: '100%',
            }}>
              {d.label}
            </span>
          </div>
        );
      })}
    </div>
  );
};

/* ═══════════════════════════════════════════════════════════
   子元件：圓環圖
   ═══════════════════════════════════════════════════════════ */
const DonutChart: React.FC<{
  segments: { label: string; value: number; color: string }[];
  size?: number;
}> = ({ segments, size = 180 }) => {
  const total = segments.reduce((s, seg) => s + seg.value, 0);
  if (total === 0) {
    return (
      <div style={{
        width: size, height: size, borderRadius: '50%',
        background: '#e8e5df', display: 'flex', alignItems: 'center', justifyContent: 'center',
        color: '#aaa', fontSize: 14,
      }}>
        無資料
      </div>
    );
  }

  let accumulated = 0;
  const gradientParts: string[] = [];
  segments.forEach(seg => {
    const start = (accumulated / total) * 360;
    accumulated += seg.value;
    const end = (accumulated / total) * 360;
    gradientParts.push(`${seg.color} ${start}deg ${end}deg`);
  });

  return (
    <div style={{ position: 'relative', width: size, height: size }}>
      <div style={{
        width: size, height: size, borderRadius: '50%',
        background: `conic-gradient(${gradientParts.join(', ')})`,
        boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
      }} />
      <div style={{
        position: 'absolute', top: '50%', left: '50%',
        transform: 'translate(-50%, -50%)',
        width: size * 0.55, height: size * 0.55, borderRadius: '50%',
        background: 'rgba(245,243,239,0.95)',
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      }}>
        <span style={{ fontSize: 11, color: '#888' }}>合計</span>
        <span style={{ fontSize: 18, fontWeight: 900, color: '#2d2d2d' }}>{fmtMoney(total)}</span>
      </div>
    </div>
  );
};

/* ═══════════════════════════════════════════════════════════
   子元件：水平排行條
   ═══════════════════════════════════════════════════════════ */
const HorizontalBar: React.FC<{
  items: { label: string; value: number; sub?: string }[];
  unit?: string;
  color?: string;
  maxItems?: number;
}> = ({ items, unit = '', color = COLORS.green, maxItems = 15 }) => {
  const displayed = items.slice(0, maxItems);
  const maxVal = Math.max(...displayed.map(i => i.value), 1);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {displayed.map((item, idx) => (
        <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{
            width: 24, height: 24, borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 12, fontWeight: 800,
            background: idx < 3 ? color : 'rgba(0,0,0,0.06)',
            color: idx < 3 ? '#fff' : '#888',
          }}>
            {idx + 1}
          </span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3 }}>
              <span style={{
                fontSize: 13, fontWeight: 600, color: '#2d2d2d',
                overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
              }}>
                {item.label}
              </span>
              <span style={{ fontSize: 13, fontWeight: 800, color, flexShrink: 0, marginLeft: 8 }}>
                {item.value.toLocaleString()}{unit}
              </span>
            </div>
            <div style={{
              height: 6, borderRadius: 3, background: 'rgba(0,0,0,0.06)', overflow: 'hidden',
            }}>
              <div style={{
                height: '100%', borderRadius: 3, width: `${(item.value / maxVal) * 100}%`,
                background: `linear-gradient(90deg, ${color}, ${color}99)`,
                transition: 'width 0.5s cubic-bezier(.4,0,.2,1)',
              }} />
            </div>
            {item.sub && <span style={{ fontSize: 11, color: '#aaa' }}>{item.sub}</span>}
          </div>
        </div>
      ))}
    </div>
  );
};

/* ═══════════════════════════════════════════════════════════
   主元件
   ═══════════════════════════════════════════════════════════ */
interface RevenueHistoryModalProps {
  onClose: () => void;
}

export const RevenueHistoryModal: React.FC<RevenueHistoryModalProps> = ({ onClose }) => {
  const { settlementHistory } = useAppStore();
  const [activeTab, setActiveTab] = useState<TabKey>('overview');
  const [range, setRange] = useState<RangeKey>('30d');
  const [menuSortBy, setMenuSortBy] = useState<'count' | 'revenue'>('count');

  // 按日期排序（由舊到新）
  const sortedHistory = useMemo(
    () => [...settlementHistory].sort((a, b) => a.date.localeCompare(b.date)),
    [settlementHistory]
  );

  const filtered = useMemo(() => filterByRange(sortedHistory, range), [sortedHistory, range]);

  /* ─── 計算 KPI ─── */
  const stats = useMemo(() => {
    const totalRev = filtered.reduce((s, h) => s + h.totalRevenue, 0);
    const totalOrders = filtered.reduce((s, h) => s + h.dineInCount + h.takeawayCount, 0);
    const days = filtered.length || 1;
    const avgDailyRev = totalRev / days;
    const maxDayRev = filtered.length > 0 ? Math.max(...filtered.map(h => h.totalRevenue)) : 0;
    const avgTicket = totalOrders > 0 ? totalRev / totalOrders : 0;
    const totalCash = filtered.reduce((s, h) => s + h.cashRevenue, 0);
    const totalCard = filtered.reduce((s, h) => s + h.cardRevenue, 0);
    const totalMobile = filtered.reduce((s, h) => s + h.mobileRevenue, 0);
    const totalDineIn = filtered.reduce((s, h) => s + h.dineInCount, 0);
    const totalTakeaway = filtered.reduce((s, h) => s + h.takeawayCount, 0);
    const dineInRev = filtered.reduce((s, h) => {
      const dineRecords = h.records.filter(r => r.type === 'dine-in');
      return s + dineRecords.reduce((ss, r) => ss + r.amount, 0);
    }, 0);
    const takeawayRev = totalRev - dineInRev;

    return {
      totalRev, totalOrders, days, avgDailyRev, maxDayRev, avgTicket,
      totalCash, totalCard, totalMobile,
      totalDineIn, totalTakeaway, dineInRev, takeawayRev,
    };
  }, [filtered]);

  /* ─── 菜品統計 ─── */
  const menuStats = useMemo(() => {
    const itemMap = new Map<string, { count: number; revenue: number }>();
    filtered.forEach(h => {
      h.records.forEach(r => {
        r.items?.forEach(item => {
          const existing = itemMap.get(item.name) || { count: 0, revenue: 0 };
          existing.count += item.quantity;
          existing.revenue += item.price * item.quantity;
          itemMap.set(item.name, existing);
        });
      });
    });
    const arr = Array.from(itemMap.entries()).map(([name, data]) => ({
      name, count: data.count, revenue: data.revenue,
    }));
    return arr;
  }, [filtered]);

  const sortedMenuByCount = useMemo(
    () => [...menuStats].sort((a, b) => b.count - a.count),
    [menuStats]
  );
  const sortedMenuByRevenue = useMemo(
    () => [...menuStats].sort((a, b) => b.revenue - a.revenue),
    [menuStats]
  );

  /* ─── 頁籤定義 ─── */
  const tabs: { key: TabKey; label: string; icon: React.ReactNode }[] = [
    { key: 'overview', label: '營業總覽', icon: <TrendingUp size={18} /> },
    { key: 'revenue', label: '收入分析', icon: <PieChart size={18} /> },
    { key: 'menu', label: '菜品分析', icon: <UtensilsCrossed size={18} /> },
  ];

  const rangeOptions: { key: RangeKey; label: string }[] = [
    { key: '7d', label: '近 7 天' },
    { key: '30d', label: '近 30 天' },
    { key: 'all', label: '全部' },
  ];

  /* ─── 空狀態 ─── */
  const EmptyState = () => (
    <div style={{
      flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      color: '#bbb', gap: 16, padding: 60,
    }}>
      <BarChart3 size={64} style={{ opacity: 0.25 }} />
      <p style={{ fontSize: 18, fontWeight: 700, margin: 0, color: '#999' }}>尚無歷史營業資料</p>
      <p style={{ fontSize: 14, margin: 0, textAlign: 'center', lineHeight: 1.6 }}>
        執行「日結」後，歷史資料將儲存在此。<br />
        累積數天資料即可查看完整分析報表。
      </p>
    </div>
  );

  /* ═════════════ 渲染各頁籤 ═════════════ */

  const renderOverview = () => {
    if (filtered.length === 0) return <EmptyState />;
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        {/* KPI 列 */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12 }}>
          <KpiCard label="總營業額" value={fmtMoney(stats.totalRev)} sub={`${stats.days} 天`} color={COLORS.green} bg={COLORS.greenBg} icon={<DollarSign size={18} />} />
          <KpiCard label="平均日營收" value={fmtMoney(Math.round(stats.avgDailyRev))} color={COLORS.blue} bg={COLORS.blueBg} icon={<TrendingUp size={18} />} />
          <KpiCard label="最高單日" value={fmtMoney(stats.maxDayRev)} color={COLORS.orange} bg={COLORS.orangeBg} icon={<Award size={18} />} />
          <KpiCard label="總單數" value={`${stats.totalOrders} 單`} sub={`內用 ${stats.totalDineIn} / 外帶 ${stats.totalTakeaway}`} color={COLORS.purple} bg={COLORS.purpleBg} icon={<Users size={18} />} />
          <KpiCard label="平均客單價" value={fmtMoney(Math.round(stats.avgTicket))} color={COLORS.teal} bg={COLORS.tealBg} icon={<BarChart3 size={18} />} />
        </div>

        {/* 每日營業額長條圖 */}
        <div style={{
          background: 'rgba(255,255,255,0.7)', borderRadius: 16, padding: 20,
          border: '1px solid rgba(0,0,0,0.08)', boxShadow: '0 2px 12px rgba(0,0,0,0.04)',
        }}>
          <h3 style={{ margin: '0 0 16px', fontSize: 15, fontWeight: 700, color: '#2d2d2d', display: 'flex', alignItems: 'center', gap: 6 }}>
            <Calendar size={16} color={COLORS.green} /> 每日營業額
          </h3>
          <BarChart
            data={filtered.map(h => ({
              label: h.date.slice(5), // MM-DD
              value: h.totalRevenue,
              color: COLORS.green,
            }))}
            height={200}
          />
        </div>

        {/* 每日單數 */}
        <div style={{
          background: 'rgba(255,255,255,0.7)', borderRadius: 16, padding: 20,
          border: '1px solid rgba(0,0,0,0.08)', boxShadow: '0 2px 12px rgba(0,0,0,0.04)',
        }}>
          <h3 style={{ margin: '0 0 16px', fontSize: 15, fontWeight: 700, color: '#2d2d2d', display: 'flex', alignItems: 'center', gap: 6 }}>
            <Users size={16} color={COLORS.blue} /> 每日訂單數
          </h3>
          <BarChart
            data={filtered.map(h => ({
              label: h.date.slice(5),
              value: h.dineInCount + h.takeawayCount,
              color: COLORS.blue,
            }))}
            height={160}
          />
        </div>
      </div>
    );
  };

  const renderRevenue = () => {
    if (filtered.length === 0) return <EmptyState />;
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
          {/* 付款方式圓環圖 */}
          <div style={{
            background: 'rgba(255,255,255,0.7)', borderRadius: 16, padding: 24,
            border: '1px solid rgba(0,0,0,0.08)', boxShadow: '0 2px 12px rgba(0,0,0,0.04)',
            display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 20,
          }}>
            <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: '#2d2d2d', alignSelf: 'flex-start', display: 'flex', alignItems: 'center', gap: 6 }}>
              <PieChart size={16} color={COLORS.purple} /> 付款方式佔比
            </h3>
            <DonutChart segments={[
              { label: '現金', value: stats.totalCash, color: COLORS.green },
              { label: '信用卡', value: stats.totalCard, color: COLORS.blue },
              { label: '行動支付', value: stats.totalMobile, color: COLORS.purple },
            ]} />
            {/* 圖例 */}
            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', justifyContent: 'center' }}>
              {[
                { label: '現金', value: stats.totalCash, color: COLORS.green, icon: <Banknote size={14} /> },
                { label: '信用卡', value: stats.totalCard, color: COLORS.blue, icon: <CreditCard size={14} /> },
                { label: '行動支付', value: stats.totalMobile, color: COLORS.purple, icon: <Smartphone size={14} /> },
              ].map(item => (
                <div key={item.label} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}>
                  <div style={{ width: 10, height: 10, borderRadius: 3, background: item.color }} />
                  <span style={{ color: item.color, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 3 }}>
                    {item.icon} {item.label}
                  </span>
                  <span style={{ color: '#888' }}>{fmtMoney(item.value)}</span>
                  <span style={{ color: '#aaa' }}>
                    ({stats.totalRev > 0 ? Math.round((item.value / stats.totalRev) * 100) : 0}%)
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* 內用 vs 外帶 */}
          <div style={{
            background: 'rgba(255,255,255,0.7)', borderRadius: 16, padding: 24,
            border: '1px solid rgba(0,0,0,0.08)', boxShadow: '0 2px 12px rgba(0,0,0,0.04)',
            display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 20,
          }}>
            <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: '#2d2d2d', alignSelf: 'flex-start', display: 'flex', alignItems: 'center', gap: 6 }}>
              <Coffee size={16} color={COLORS.green} /> 內用 vs 外帶
            </h3>
            <DonutChart segments={[
              { label: '內用', value: stats.dineInRev, color: COLORS.green },
              { label: '外帶', value: stats.takeawayRev, color: COLORS.blue },
            ]} />
            <div style={{ display: 'flex', gap: 24 }}>
              {[
                { label: '內用', value: stats.dineInRev, count: stats.totalDineIn, color: COLORS.green, icon: <Coffee size={14} /> },
                { label: '外帶', value: stats.takeawayRev, count: stats.totalTakeaway, color: COLORS.blue, icon: <ShoppingBag size={14} /> },
              ].map(item => (
                <div key={item.label} style={{ textAlign: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4, justifyContent: 'center', color: item.color, fontSize: 13, fontWeight: 700, marginBottom: 4 }}>
                    {item.icon} {item.label}
                  </div>
                  <div style={{ fontSize: 18, fontWeight: 900, color: item.color }}>{fmtMoney(item.value)}</div>
                  <div style={{ fontSize: 12, color: '#888' }}>{item.count} 單</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* 每日付款方式趨勢 */}
        <div style={{
          background: 'rgba(255,255,255,0.7)', borderRadius: 16, padding: 20,
          border: '1px solid rgba(0,0,0,0.08)', boxShadow: '0 2px 12px rgba(0,0,0,0.04)',
        }}>
          <h3 style={{ margin: '0 0 16px', fontSize: 15, fontWeight: 700, color: '#2d2d2d', display: 'flex', alignItems: 'center', gap: 6 }}>
            <BarChart3 size={16} color={COLORS.orange} /> 每日付款方式分佈
          </h3>
          {/* 堆疊長條圖 */}
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 4, height: 180, padding: '0 4px' }}>
            {filtered.map((h, i) => {
              const total = h.totalRevenue || 1;
              const maxTotal = Math.max(...filtered.map(f => f.totalRevenue), 1);
              const fullH = (h.totalRevenue / maxTotal) * 150;
              return (
                <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, minWidth: 0 }}>
                  <div style={{ width: '100%', maxWidth: 40, height: fullH, borderRadius: '6px 6px 2px 2px', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}
                    title={`${h.date}\n現金: ${h.cashRevenue.toLocaleString()}\n信用卡: ${h.cardRevenue.toLocaleString()}\n行動支付: ${h.mobileRevenue.toLocaleString()}`}
                  >
                    <div style={{ height: `${(h.cashRevenue / total) * 100}%`, background: COLORS.green, minHeight: h.cashRevenue > 0 ? 2 : 0 }} />
                    <div style={{ height: `${(h.cardRevenue / total) * 100}%`, background: COLORS.blue, minHeight: h.cardRevenue > 0 ? 2 : 0 }} />
                    <div style={{ height: `${(h.mobileRevenue / total) * 100}%`, background: COLORS.purple, minHeight: h.mobileRevenue > 0 ? 2 : 0 }} />
                  </div>
                  <span style={{ fontSize: 9, color: '#888', textAlign: 'center', whiteSpace: 'nowrap' }}>
                    {h.date.slice(5)}
                  </span>
                </div>
              );
            })}
          </div>
          {/* 圖例 */}
          <div style={{ display: 'flex', gap: 16, justifyContent: 'center', marginTop: 12 }}>
            {[
              { label: '現金', color: COLORS.green },
              { label: '信用卡', color: COLORS.blue },
              { label: '行動支付', color: COLORS.purple },
            ].map(l => (
              <div key={l.label} style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, color: '#888' }}>
                <div style={{ width: 10, height: 10, borderRadius: 3, background: l.color }} />
                {l.label}
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  };

  const renderMenu = () => {
    if (filtered.length === 0) return <EmptyState />;
    if (menuStats.length === 0) {
      return (
        <div style={{
          flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
          color: '#bbb', gap: 16, padding: 60,
        }}>
          <UtensilsCrossed size={64} style={{ opacity: 0.25 }} />
          <p style={{ fontSize: 18, fontWeight: 700, margin: 0, color: '#999' }}>尚無菜品銷售資料</p>
          <p style={{ fontSize: 14, margin: 0, textAlign: 'center' }}>
            結帳記錄中未包含菜品明細，無法進行分析。
          </p>
        </div>
      );
    }

    const displayItems = menuSortBy === 'count' ? sortedMenuByCount : sortedMenuByRevenue;
    const totalCount = menuStats.reduce((s, m) => s + m.count, 0);
    const totalMenuRev = menuStats.reduce((s, m) => s + m.revenue, 0);

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        {/* 摘要 KPI */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
          <KpiCard label="菜品種類" value={`${menuStats.length} 種`} color={COLORS.orange} bg={COLORS.orangeBg} icon={<UtensilsCrossed size={18} />} />
          <KpiCard label="總銷售份數" value={`${totalCount} 份`} color={COLORS.green} bg={COLORS.greenBg} icon={<BarChart3 size={18} />} />
          <KpiCard label="菜品總營收" value={fmtMoney(totalMenuRev)} color={COLORS.blue} bg={COLORS.blueBg} icon={<DollarSign size={18} />} />
        </div>

        {/* 排序切換 */}
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            onClick={() => setMenuSortBy('count')}
            style={{
              padding: '8px 16px', borderRadius: 10, border: 'none', fontSize: 13, fontWeight: 700, cursor: 'pointer',
              background: menuSortBy === 'count' ? COLORS.green : 'rgba(0,0,0,0.06)',
              color: menuSortBy === 'count' ? '#fff' : '#888',
              transition: 'all 0.2s',
            }}
          >
            📊 依點餐數量排序
          </button>
          <button
            onClick={() => setMenuSortBy('revenue')}
            style={{
              padding: '8px 16px', borderRadius: 10, border: 'none', fontSize: 13, fontWeight: 700, cursor: 'pointer',
              background: menuSortBy === 'revenue' ? COLORS.blue : 'rgba(0,0,0,0.06)',
              color: menuSortBy === 'revenue' ? '#fff' : '#888',
              transition: 'all 0.2s',
            }}
          >
            💰 依營收貢獻排序
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
          {/* 排行榜 */}
          <div style={{
            background: 'rgba(255,255,255,0.7)', borderRadius: 16, padding: 20,
            border: '1px solid rgba(0,0,0,0.08)', boxShadow: '0 2px 12px rgba(0,0,0,0.04)',
          }}>
            <h3 style={{ margin: '0 0 16px', fontSize: 15, fontWeight: 700, color: '#2d2d2d', display: 'flex', alignItems: 'center', gap: 6 }}>
              <Award size={16} color={menuSortBy === 'count' ? COLORS.green : COLORS.blue} />
              {menuSortBy === 'count' ? '點餐數量排行' : '營收貢獻排行'}
            </h3>
            <HorizontalBar
              items={displayItems.map(m => ({
                label: m.name,
                value: menuSortBy === 'count' ? m.count : m.revenue,
                sub: menuSortBy === 'count'
                  ? `佔 ${totalCount > 0 ? ((m.count / totalCount) * 100).toFixed(1) : 0}% · 營收 ${fmtMoney(m.revenue)}`
                  : `佔 ${totalMenuRev > 0 ? ((m.revenue / totalMenuRev) * 100).toFixed(1) : 0}% · ${m.count} 份`,
              }))}
              unit={menuSortBy === 'count' ? ' 份' : ''}
              color={menuSortBy === 'count' ? COLORS.green : COLORS.blue}
            />
          </div>

          {/* 菜品銷量長條圖 - Top 10 */}
          <div style={{
            background: 'rgba(255,255,255,0.7)', borderRadius: 16, padding: 20,
            border: '1px solid rgba(0,0,0,0.08)', boxShadow: '0 2px 12px rgba(0,0,0,0.04)',
          }}>
            <h3 style={{ margin: '0 0 16px', fontSize: 15, fontWeight: 700, color: '#2d2d2d', display: 'flex', alignItems: 'center', gap: 6 }}>
              <BarChart3 size={16} color={COLORS.orange} />
              {menuSortBy === 'count' ? 'Top 10 銷量圖' : 'Top 10 營收圖'}
            </h3>
            <BarChart
              data={displayItems.slice(0, 10).map((m) => ({
                label: m.name.length > 4 ? m.name.slice(0, 4) + '…' : m.name,
                value: menuSortBy === 'count' ? m.count : m.revenue,
              }))}
              height={280}
            />
          </div>
        </div>

        {/* 完整菜品表格 */}
        <div style={{
          background: 'rgba(255,255,255,0.7)', borderRadius: 16, padding: 20,
          border: '1px solid rgba(0,0,0,0.08)', boxShadow: '0 2px 12px rgba(0,0,0,0.04)',
        }}>
          <h3 style={{ margin: '0 0 16px', fontSize: 15, fontWeight: 700, color: '#2d2d2d', display: 'flex', alignItems: 'center', gap: 6 }}>
            📋 完整菜品銷售明細
          </h3>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ borderBottom: '2px solid rgba(0,0,0,0.1)' }}>
                  <th style={{ textAlign: 'left', padding: '8px 12px', color: '#888', fontWeight: 600 }}>排名</th>
                  <th style={{ textAlign: 'left', padding: '8px 12px', color: '#888', fontWeight: 600 }}>菜品名稱</th>
                  <th style={{ textAlign: 'right', padding: '8px 12px', color: '#888', fontWeight: 600 }}>銷售數量</th>
                  <th style={{ textAlign: 'right', padding: '8px 12px', color: '#888', fontWeight: 600 }}>佔比</th>
                  <th style={{ textAlign: 'right', padding: '8px 12px', color: '#888', fontWeight: 600 }}>營收</th>
                  <th style={{ textAlign: 'right', padding: '8px 12px', color: '#888', fontWeight: 600 }}>營收佔比</th>
                </tr>
              </thead>
              <tbody>
                {sortedMenuByCount.map((m, idx) => (
                  <tr key={m.name} style={{ borderBottom: '1px solid rgba(0,0,0,0.05)', transition: 'background 0.2s' }}
                    onMouseEnter={e => (e.currentTarget.style.background = 'rgba(0,0,0,0.03)')}
                    onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                  >
                    <td style={{ padding: '10px 12px' }}>
                      <span style={{
                        display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                        width: 22, height: 22, borderRadius: 6, fontSize: 11, fontWeight: 800,
                        background: idx < 3 ? COLORS.orange : 'rgba(0,0,0,0.06)',
                        color: idx < 3 ? '#fff' : '#888',
                      }}>
                        {idx + 1}
                      </span>
                    </td>
                    <td style={{ padding: '10px 12px', fontWeight: 600 }}>{m.name}</td>
                    <td style={{ padding: '10px 12px', textAlign: 'right', fontWeight: 700, color: COLORS.green }}>{m.count}</td>
                    <td style={{ padding: '10px 12px', textAlign: 'right', color: '#888' }}>
                      {totalCount > 0 ? ((m.count / totalCount) * 100).toFixed(1) : 0}%
                    </td>
                    <td style={{ padding: '10px 12px', textAlign: 'right', fontWeight: 700, color: COLORS.blue }}>{fmtMoney(m.revenue)}</td>
                    <td style={{ padding: '10px 12px', textAlign: 'right', color: '#888' }}>
                      {totalMenuRev > 0 ? ((m.revenue / totalMenuRev) * 100).toFixed(1) : 0}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  };

  /* ═════════════ 主渲染 ═════════════ */
  return createPortal(
    <div style={{
      position: 'fixed', inset: 0, zIndex: 99999,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(8px)',
    }}>
      <div style={{
        width: '94vw', height: '92vh', maxWidth: 1400,
        background: '#f5f3ef', borderRadius: 24,
        boxShadow: '0 30px 80px rgba(0,0,0,0.3)',
        display: 'flex', flexDirection: 'column', overflow: 'hidden',
        animation: 'fadeIn 0.3s ease-out',
      }}>
        {/* ── 頂部標題列 ── */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '18px 28px', borderBottom: '1px solid rgba(0,0,0,0.08)',
          background: 'rgba(255,255,255,0.5)', flexShrink: 0,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              width: 40, height: 40, borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center',
              background: 'linear-gradient(135deg, #c47c2b, #d4963a)',
              boxShadow: '0 4px 12px rgba(196,124,43,0.3)',
            }}>
              <BarChart3 size={22} color="#fff" />
            </div>
            <div>
              <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800, color: '#2d2d2d' }}>歷史營業報表</h2>
              <p style={{ margin: 0, fontSize: 12, color: '#888' }}>
                共 {settlementHistory.length} 筆日結記錄
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            {/* 日期範圍 */}
            <div style={{
              display: 'flex', background: 'rgba(0,0,0,0.06)', borderRadius: 10, padding: 3,
            }}>
              {rangeOptions.map(opt => (
                <button
                  key={opt.key}
                  onClick={() => setRange(opt.key)}
                  style={{
                    padding: '6px 14px', borderRadius: 8, border: 'none', fontSize: 12, fontWeight: 700, cursor: 'pointer',
                    background: range === opt.key ? '#fff' : 'transparent',
                    color: range === opt.key ? '#2d2d2d' : '#888',
                    boxShadow: range === opt.key ? '0 2px 6px rgba(0,0,0,0.08)' : 'none',
                    transition: 'all 0.2s',
                  }}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {/* 關閉 */}
            <button
              onClick={onClose}
              style={{
                width: 36, height: 36, borderRadius: 10, border: 'none', cursor: 'pointer',
                background: 'rgba(0,0,0,0.06)', display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: '#888', transition: 'all 0.2s',
              }}
              onMouseEnter={e => { e.currentTarget.style.background = 'rgba(201,144,138,0.2)'; e.currentTarget.style.color = COLORS.rose; }}
              onMouseLeave={e => { e.currentTarget.style.background = 'rgba(0,0,0,0.06)'; e.currentTarget.style.color = '#888'; }}
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* ── 頁籤列 ── */}
        <div style={{
          display: 'flex', gap: 4, padding: '12px 28px 0', borderBottom: '1px solid rgba(0,0,0,0.06)',
          flexShrink: 0, background: 'rgba(255,255,255,0.3)',
        }}>
          {tabs.map(tab => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              style={{
                display: 'flex', alignItems: 'center', gap: 6,
                padding: '10px 20px', borderRadius: '10px 10px 0 0',
                border: 'none', fontSize: 14, fontWeight: 700, cursor: 'pointer',
                background: activeTab === tab.key ? 'rgba(255,255,255,0.8)' : 'transparent',
                color: activeTab === tab.key ? '#2d2d2d' : '#888',
                borderBottom: activeTab === tab.key ? '2px solid #c47c2b' : '2px solid transparent',
                transition: 'all 0.2s',
              }}
            >
              {tab.icon} {tab.label}
            </button>
          ))}
        </div>

        {/* ── 內容區 ── */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '20px 28px 28px' }}>
          {activeTab === 'overview' && renderOverview()}
          {activeTab === 'revenue' && renderRevenue()}
          {activeTab === 'menu' && renderMenu()}
        </div>
      </div>
    </div>,
    document.body
  );
};
