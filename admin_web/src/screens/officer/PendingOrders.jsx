import React, { useEffect, useMemo, useState } from 'react';
import { RefreshCw, CheckCircle2, XCircle, Clock } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import Button from '../../components/common/Button';
import { api } from '../../api';

export default function PendingOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [toast, setToast] = useState('');

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const loadOrders = async () => {
    setLoading(true);
    const res = await api.getOrders();
    if (res && res.success && Array.isArray(res.data)) {
      setOrders(res.data.filter(o => String(o.status || '').toUpperCase() === 'PENDING'));
    }
    setLoading(false);
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const handleAction = async (orderId, newStatus) => {
    setBusyId(orderId);
    const res = await api.updateOrderStatus(orderId, newStatus);
    setBusyId(null);
    if (res && res.success) {
      showToast(`Order #${orderId} updated to ${newStatus}.`);
      loadOrders();
    } else {
      showToast(res?.message || 'Failed to update order status.');
    }
  };

  const totalPendingValue = useMemo(
    () => orders.reduce((s, o) => s + Number(o.total_amount || 0), 0),
    [orders]
  );

  return (
    <div style={{ minHeight: '100vh', background: 'var(--pb-tint)' }}>
      {toast && (
        <div style={{ position: 'fixed', bottom: 24, right: 24, zIndex: 9999, background: 'var(--pb-plum)', color: '#fff', padding: '12px 18px', borderRadius: 12, fontWeight: 600 }}>
          {toast}
        </div>
      )}

      <PageHeader
        title="Pending Orders Queue"
        subtitle="Wholesale orders awaiting Business Officer confirmation or cancellation"
        rightContent={
          <Button variant="outline" icon={RefreshCw} onClick={loadOrders} disabled={loading}>
            {loading ? 'Refreshing…' : 'Refresh'}
          </Button>
        }
      />

      <div style={{ padding: '24px 36px', maxWidth: 1320, margin: '0 auto' }}>
        <div className="stats-grid" style={{ marginBottom: 24 }}>
          <StatCard title="Awaiting Confirmation" value={orders.length} icon="Clock" subtext="Pending wholesale orders" />
          <StatCard title="Pending Order Value" value={`Rs. ${totalPendingValue.toLocaleString()}`} icon="ShoppingBag" subtext="Gross queued revenue" />
        </div>

        <div style={{ background: '#fff', borderRadius: 18, padding: 24, border: '1px solid var(--pb-border)', boxShadow: 'var(--pb-shadow)' }}>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13.5 }}>
              <thead>
                <tr style={{ background: 'var(--pb-tint)', color: 'var(--pb-plum)', textAlign: 'left' }}>
                  <th style={{ padding: '12px 14px' }}>Order Code</th>
                  <th style={{ padding: '12px 14px' }}>Customer</th>
                  <th style={{ padding: '12px 14px' }}>Items</th>
                  <th style={{ padding: '12px 14px' }}>Total Amount</th>
                  <th style={{ padding: '12px 14px' }}>Order Date</th>
                  <th style={{ padding: '12px 14px', textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={6} style={{ padding: 28, textAlign: 'center', color: '#888' }}>Loading pending orders…</td></tr>
                ) : orders.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ padding: 36, textAlign: 'center', color: '#059669', fontWeight: 600 }}>
                      <Clock size={18} style={{ verticalAlign: 'middle', marginRight: 6 }} />
                      All wholesale orders have been processed! No pending orders right now.
                    </td>
                  </tr>
                ) : orders.map(o => (
                  <tr key={o.order_id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '12px 14px', fontWeight: 700, color: 'var(--pb-plum)' }}>
                      {o.order_code || `ORD-${o.order_id}`}
                    </td>
                    <td style={{ padding: '12px 14px' }}>
                      <div style={{ fontWeight: 600 }}>{o.customer_name || 'Customer'}</div>
                      <div style={{ fontSize: 11.5, color: '#888' }}>{o.customer_phone || o.delivery_address || ''}</div>
                    </td>
                    <td style={{ padding: '12px 14px', color: '#555' }}>
                      {Array.isArray(o.items) && o.items.length > 0
                        ? o.items.map(it => `${it.flower_name || 'Flower'} × ${it.quantity}`).join(', ')
                        : 'Floral Order'}
                    </td>
                    <td style={{ padding: '12px 14px', fontWeight: 700, color: 'var(--pb-rose)' }}>
                      Rs. {Number(o.total_amount || 0).toLocaleString()}
                    </td>
                    <td style={{ padding: '12px 14px', color: '#64748b' }}>
                      {o.order_date ? new Date(o.order_date).toLocaleDateString() : '-'}
                    </td>
                    <td style={{ padding: '12px 14px', textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: 8 }}>
                        <button
                          disabled={busyId === o.order_id}
                          onClick={() => handleAction(o.order_id, 'CONFIRMED')}
                          style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '6px 12px', borderRadius: 8, border: 'none', background: '#059669', color: '#fff', fontWeight: 600, fontSize: 12, cursor: 'pointer' }}
                        >
                          <CheckCircle2 size={14} /> Confirm
                        </button>
                        <button
                          disabled={busyId === o.order_id}
                          onClick={() => handleAction(o.order_id, 'CANCELLED')}
                          style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '6px 12px', borderRadius: 8, border: '1px solid #fecaca', background: '#fef2f2', color: '#dc2626', fontWeight: 600, fontSize: 12, cursor: 'pointer' }}
                        >
                          <XCircle size={14} /> Cancel
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
