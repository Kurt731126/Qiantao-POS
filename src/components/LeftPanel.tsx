import React, { useState } from 'react';
import { useAppStore } from '../store/useStore';
import { Users, Phone, Baby, Plus } from 'lucide-react';

export const LeftPanel: React.FC = () => {
    const { waitlist, addCustomerToWaitlist, openReservationForm, moveCustomerToWaitlist } = useAppStore();
    const [isDragOver, setIsDragOver] = useState(false);

    const handleQuickAdd = () => {
        const now = new Date();
        const timeStr = now.toLocaleTimeString('zh-TW', { hour: '2-digit', minute: '2-digit', hour12: false });
        addCustomerToWaitlist({
            name: '未命名',
            phone: '',
            date: now.toISOString().split('T')[0],
            time: timeStr,
            peopleCount: { adults: 2, children: 0, highchairs: 0 },
            notes: '',
        });
        // 自動開啟剛新增的候位單進行編輯
        const updated = useAppStore.getState().waitlist;
        const newCust = updated[updated.length - 1];
        if (newCust) {
            openReservationForm(newCust.id);
        }
    };

    return (
        <aside className="left-panel glass-panel flex-col flex relative z-10 w-72 shrink-0 rounded-none border-y-0 border-l-0">
            <div className="pt-6 pb-4 px-4 flex flex-col items-center border-b border-glass">
                <button
                    onClick={handleQuickAdd}
                    className="flex flex-col items-center justify-center gap-2 py-4 w-full transition-all group glass-card hover:bg-white/60 hover:shadow-md hover:-translate-y-0.5 cursor-pointer"
                    title="新增候位 / 訂位"
                >
                    <Plus size={28} className="text-secondary group-hover:text-text-primary transition-colors" />
                    <span className="text-[14px] font-bold tracking-widest text-secondary group-hover:text-text-primary transition-colors mt-1">候位 / 訂位</span>
                </button>
            </div>

            <div className="panel-content flex-1 flex-col overflow-y-auto relative pb-20">
                {/* Waitlist View - iCHEF Timeline Style */}
                <div
                    className="waitlist-container flex-col flex-1 relative mt-4 px-4 overflow-visible"
                    style={{
                        backgroundColor: isDragOver ? 'rgba(148, 168, 154, 0.1)' : 'transparent',
                        border: isDragOver ? '2px dashed var(--accent-primary)' : '2px dashed transparent',
                        borderRadius: '12px',
                        transition: 'all 0.2s ease-in-out',
                        minHeight: '200px'
                    }}
                    onDragOver={(e) => {
                        e.preventDefault();
                        setIsDragOver(true);
                    }}
                    onDragLeave={() => setIsDragOver(false)}
                    onDrop={(e) => {
                        e.preventDefault();
                        setIsDragOver(false);
                        const customerId = e.dataTransfer.getData('text/plain');
                        if (customerId && !customerId.startsWith('tk')) { // Ignore takeaway items
                            moveCustomerToWaitlist(customerId);
                        }
                    }}
                >
                    {/* Vertical Timeline Line */}
                    <div className="absolute left-10 top-0 bottom-0 w-0.5 bg-border-glass -z-10" />

                    <div className="flex-col gap-6">
                        {waitlist.map((customer) => (
                            <div
                                key={customer.id}
                                draggable
                                onDragStart={(e) => {
                                    e.dataTransfer.setData('text/plain', customer.id);
                                }}
                                onClick={() => openReservationForm(customer.id)}
                                className="flex gap-3 cursor-pointer group items-stretch hover:bg-white/40 p-1 rounded-lg -ml-1 transition-colors"
                            >
                                {/* Time/Order indicator matching iCHEF ticket style */}
                                {(() => {
                                    const statusColor = customer.orderStatus === 'paid' ? 'var(--accent-info)' : customer.orderStatus === 'ordered' ? 'var(--accent-success)' : 'var(--accent-danger)';
                                    return (
                                        <div style={{ display: 'flex', flexDirection: 'column', flexShrink: 0, width: '48px', boxShadow: 'var(--shadow-sm)', borderRadius: '6px', border: '1px solid var(--border-glass)', overflow: 'hidden' }}>
                                            <div style={{ height: '24px', backgroundColor: statusColor, flexShrink: 0 }} />
                                            <div style={{ flex: 1, backgroundColor: 'white', color: statusColor, fontSize: '15px', fontWeight: 'bold', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                                {customer.seqNo || '000'}
                                            </div>
                                        </div>
                                    );
                                })()}

                                {/* Card Body */}
                                <div className="glass-card" style={{ flex: 1, padding: '12px', display: 'flex', flexDirection: 'column', gap: '12px', backgroundColor: 'rgba(255, 255, 255, 0.6)', justifyContent: 'center' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                        <h4 style={{ fontWeight: 'bold', color: 'var(--text-primary)', fontSize: '20px', display: 'flex', alignItems: 'center', gap: '6px', margin: 0 }}>
                                            {customer.name}
                                            <span style={{ fontSize: '14px', color: 'var(--text-muted)', fontWeight: 'normal', marginLeft: '4px' }}>
                                                {customer.time}
                                            </span>
                                            {customer.peopleCount.highchairs > 0 && (
                                                <span title={`兒童椅 x${customer.peopleCount.highchairs}`}>
                                                    <Baby size={16} color="var(--accent-warning)" />
                                                </span>
                                            )}
                                        </h4>
                                    </div>
                                    <p style={{ fontSize: '16px', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '6px', margin: 0, fontWeight: 500 }}>
                                        <Phone size={14} /> {customer.phone}
                                        <span style={{ color: customer.orderStatus === 'paid' ? 'var(--accent-info)' : customer.orderStatus === 'ordered' ? 'var(--accent-success)' : 'var(--accent-danger)', fontSize: '14px', marginLeft: 'auto', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                            <Users size={14} />
                                            {customer.peopleCount.adults + customer.peopleCount.children} 人
                                        </span>
                                    </p>
                                </div>
                            </div>
                        ))}

                        {waitlist.length === 0 && (
                            <div className="text-center py-8 text-secondary text-sm border border-dashed border-glass rounded bg-white/40 z-10 mx-2">
                                目前無候位
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </aside>
    );
};
