import React, { useEffect, useState } from 'react';
import { RefreshCw, Bell, CheckCircle2 } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import Button from '../../components/common/Button';
import { api } from '../../api';

export default function OfficerNotifications() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadNotifications = async () => {
    setLoading(true);
    const res = await api.getNotifications('OFFICER');
    const list = res?.notifications || res?.data || [];
    setItems(Array.isArray(list) ? list : []);
    setLoading(false);
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  const handleMarkRead = async (id) => {
    await api.markNotificationRead(id);
    setItems(prev => prev.map(n => (String(n.id || n.notification_id) === String(id) ? { ...n, is_read: true } : n)));
  };

  return (
    <div style={{ minHeight: '100vh', background: 'var(--pb-tint)' }}>
      <PageHeader
        title="Officer Notifications"
        subtitle="Low-stock alarms, harvest batch alerts, and logistics notifications"
        rightContent={
          <Button variant="outline" icon={RefreshCw} onClick={loadNotifications} disabled={loading}>
            Refresh
          </Button>
        }
      />

      <div style={{ padding: '24px 36px', maxWidth: 1000, margin: '0 auto' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {loading ? (
            <div style={{ background: '#fff', padding: 24, borderRadius: 16, color: '#888' }}>Loading notifications…</div>
          ) : items.length === 0 ? (
            <div style={{ background: '#fff', padding: 32, borderRadius: 16, textAlign: 'center', color: '#888' }}>
              No officer notifications right now.
            </div>
          ) : items.map((n, idx) => {
            const nid = n.notification_id || n.id;
            const isRead = Boolean(n.is_read);
            return (
              <div
                key={`${nid}-${idx}`}
                style={{
                  background: isRead ? '#fff' : '#fff7f9',
                  borderRadius: 16,
                  padding: '16px 20px',
                  border: `1px solid ${isRead ? 'var(--pb-border)' : '#fbcfe8'}`,
                  boxShadow: 'var(--pb-shadow)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 16
                }}
              >
                <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                  <div style={{ padding: 10, borderRadius: 12, background: 'var(--pb-blush)', color: 'var(--pb-rose)' }}>
                    <Bell size={18} />
                  </div>
                  <div>
                    <div style={{ fontWeight: 700, color: 'var(--pb-plum)', fontSize: 14.5 }}>
                      {n.title || 'System Alert'}
                    </div>
                    <div style={{ color: '#475569', fontSize: 13.5, marginTop: 4 }}>{n.message}</div>
                    <div style={{ color: '#94a3b8', fontSize: 11.5, marginTop: 6 }}>
                      {n.type || 'SYSTEM'} • {n.created_at ? new Date(n.created_at).toLocaleString() : 'Recent'}
                    </div>
                  </div>
                </div>
                {!isRead && nid && (
                  <button
                    onClick={() => handleMarkRead(nid)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                      padding: '7px 12px',
                      borderRadius: 10,
                      border: '1px solid var(--pb-border)',
                      background: '#fff',
                      color: 'var(--pb-plum)',
                      fontWeight: 600,
                      fontSize: 12,
                      cursor: 'pointer',
                      flexShrink: 0
                    }}
                  >
                    <CheckCircle2 size={14} /> Mark Read
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
