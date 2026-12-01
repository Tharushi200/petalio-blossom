import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { api } from '../../api';
import {
  Truck,
  Package,
  CheckCircle2,
  Clock,
  MapPin,
  Phone,
  Plus,
  Search,
  X,
  Calendar
} from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import Button from '../../components/common/Button';

const DRIVER_OPTIONS = [
  { label: 'Kamal Bandara — Insulated Van #WP PB-04', name: 'Kamal Bandara', vehicle: 'WP PB-04', phone: '+94 77 123 4567' },
  { label: 'Sunil Shantha — Chilled Van #WP CAD-4521', name: 'Sunil Shantha', vehicle: 'WP CAD-4521', phone: '+94 77 456 7890' },
  { label: 'Dinesh Silva — Express Van #WP PB-01', name: 'Dinesh Silva', vehicle: 'WP PB-01', phone: '+94 71 234 5678' }
];

export default function Deliveries() {
  const [deliveries, setDeliveries] = useState([]);
  const [ordersList, setOrdersList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [toastMessage, setToastMessage] = useState(null);

  // Schedule Delivery Modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [newForm, setNewForm] = useState({
    orderCode: '',
    driverIdx: 0,
    deliveryDate: new Date().toISOString().split('T')[0]
  });

  // Dispatch Modal (assign driver & van for a SCHEDULED delivery)
  const [dispatchTarget, setDispatchTarget] = useState(null);
  const [selectedDriverIdx, setSelectedDriverIdx] = useState(0);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const loadData = useCallback(async () => {
    try {
      const [delRes, ordRes] = await Promise.all([api.getDeliveries(), api.getOrders()]);
      if (delRes && delRes.success && Array.isArray(delRes.data)) {
        const mapped = delRes.data.map((d) => ({
          id: d.delivery_code || `DEL-${100 + d.delivery_id}`,
          delivery_id: d.delivery_id,
          order_id: d.order_id,
          orderCode: d.order?.order_code || `PB-${d.order_id}`,
          customerName: d.order?.customer_name || 'Customer',
          customerPhone: d.order?.customer_phone || '',
          destination: d.destination_address || 'Colombo',
          officerName: d.officer?.name || `Officer #${d.business_officer_id || 2}`,
          driverName: d.driver_name || 'Unassigned',
          vehicleNumber: d.vehicle_number || 'WP PB-04',
          driverPhone: d.driver_phone || '+94 77 123 4567',
          deliveryDate: d.delivery_date || '—',
          status: d.status || 'SCHEDULED',
          totalAmount: parseFloat(d.total_amount) || 0
        }));
        setDeliveries(mapped);
      }
      if (ordRes && ordRes.success && Array.isArray(ordRes.data)) {
        setOrdersList(ordRes.data);
      }
    } catch {
      // Keep current state
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // ── KPI Summary ─────────────────────────────────────────────────────────────
  const totalTrips = deliveries.length;
  const scheduledCount = deliveries.filter((d) => d.status === 'SCHEDULED').length;
  const inTransitCount = deliveries.filter((d) => d.status === 'IN_TRANSIT').length;
  const completedCount = deliveries.filter((d) => d.status === 'DELIVERED').length;

  // ── Filter & Search ─────────────────────────────────────────────────────────
  const filtered = useMemo(() => {
    let list = [...deliveries];

    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (d) =>
          d.id.toLowerCase().includes(q) ||
          d.orderCode.toLowerCase().includes(q) ||
          d.customerName.toLowerCase().includes(q) ||
          d.destination.toLowerCase().includes(q) ||
          d.driverName.toLowerCase().includes(q)
      );
    }

    if (statusFilter !== 'ALL') {
      list = list.filter((d) => d.status === statusFilter);
    }

    return list;
  }, [deliveries, search, statusFilter]);

  // ── Action: Dispatch Van (SCHEDULED -> IN_TRANSIT) ──────────────────────────
  const handleConfirmDispatch = async () => {
    if (!dispatchTarget) return;
    const chosen = DRIVER_OPTIONS[selectedDriverIdx] || DRIVER_OPTIONS[0];

    setDeliveries((prev) =>
      prev.map((d) =>
        d.delivery_id === dispatchTarget.delivery_id
          ? {
              ...d,
              status: 'IN_TRANSIT',
              driverName: chosen.name,
              vehicleNumber: chosen.vehicle,
              driverPhone: chosen.phone
            }
          : d
      )
    );
    showToast(`Order #${dispatchTarget.orderCode} dispatched with ${chosen.name} (${chosen.vehicle}).`);

    try {
      await api.updateDeliveryStatus(dispatchTarget.delivery_id, 'IN_TRANSIT', {
        driver_name: chosen.name,
        vehicle_number: chosen.vehicle,
        driver_phone: chosen.phone
      });
    } catch {
      // Handled optimistically
    }

    setDispatchTarget(null);
  };

  // ── Action: Mark Complete (IN_TRANSIT -> DELIVERED) ─────────────────────────
  const handleMarkComplete = async (delivery) => {
    setDeliveries((prev) =>
      prev.map((d) => (d.delivery_id === delivery.delivery_id ? { ...d, status: 'DELIVERED' } : d))
    );
    showToast(`Delivery #${delivery.id} (Order #${delivery.orderCode}) marked Delivered!`);

    if (delivery.delivery_id) {
      try {
        await api.updateDeliveryStatus(delivery.delivery_id, 'DELIVERED');
      } catch {
        // Handled optimistically
      }
    }
  };

  // ── Submit New Delivery ─────────────────────────────────────────────────────
  const handleCreateDelivery = async (e) => {
    e.preventDefault();
    const chosen = DRIVER_OPTIONS[newForm.driverIdx] || DRIVER_OPTIONS[0];
    try {
      const res = await api.createDelivery({
        order_code: newForm.orderCode.trim(),
        business_officer_id: 2,
        driver_name: chosen.name,
        vehicle_number: chosen.vehicle,
        driver_phone: chosen.phone,
        delivery_date: newForm.deliveryDate,
        status: 'SCHEDULED'
      });
      if (res && res.success) {
        showToast(`Delivery scheduled for #${newForm.orderCode}!`);
        await loadData();
      } else {
        showToast(res?.message || 'Could not schedule delivery. Check order code.');
      }
    } catch {
      showToast('Network error scheduling delivery.');
    }

    setShowAddModal(false);
    setNewForm({ orderCode: '', driverIdx: 0, deliveryDate: new Date().toISOString().split('T')[0] });
  };

  return (
    <div style={{ maxWidth: '1400px', margin: '0 auto', paddingBottom: '3rem' }}>
      {/* Toast Alert */}
      {toastMessage && (
        <div
          style={{
            position: 'fixed',
            top: '20px',
            right: '20px',
            zIndex: 9999,
            background: 'var(--pb-plum)',
            color: '#fff',
            padding: '0.8rem 1.25rem',
            borderRadius: '10px',
            boxShadow: '0 8px 24px rgba(0,0,0,0.18)',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            fontSize: '0.88rem',
            fontWeight: 600
          }}
        >
          <CheckCircle2 size={18} color="#86EFAC" />
          {toastMessage}
        </div>
      )}

      {/* ── Page Header ─────────────────────────────────────────── */}
      <PageHeader
        title="Deliveries & Cold-Chain Dispatch"
        subtitle="Assign chilled vans and drivers, dispatch floral orders, and confirm final deliveries"
        actions={
          <Button variant="primary" size="sm" onClick={() => setShowAddModal(true)}>
            <Plus size={15} /> Schedule Delivery
          </Button>
        }
      />

      {/* ── 4 KPI Cards ─────────────────────────────────────────── */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '1rem',
          margin: '1.25rem 0 1.5rem 0'
        }}
      >
        <div
          style={{
            background: 'var(--pb-surface)',
            padding: '1.1rem 1.25rem',
            borderRadius: '12px',
            border: '1px solid var(--pb-border)',
            display: 'flex',
            alignItems: 'center',
            gap: '1rem'
          }}
        >
          <div style={{ width: '44px', height: '44px', borderRadius: '10px', background: 'var(--pb-blush)', color: 'var(--pb-rose)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Truck size={22} />
          </div>
          <div>
            <div style={{ fontSize: '0.75rem', color: 'var(--pb-text-muted)', fontWeight: 600 }}>Total Deliveries</div>
            <div style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--pb-plum)' }}>{totalTrips}</div>
          </div>
        </div>

        <div
          style={{
            background: 'var(--pb-surface)',
            padding: '1.1rem 1.25rem',
            borderRadius: '12px',
            border: '1px solid var(--pb-border)',
            display: 'flex',
            alignItems: 'center',
            gap: '1rem'
          }}
        >
          <div style={{ width: '44px', height: '44px', borderRadius: '10px', background: '#FEF3C7', color: '#B45309', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Clock size={22} />
          </div>
          <div>
            <div style={{ fontSize: '0.75rem', color: 'var(--pb-text-muted)', fontWeight: 600 }}>Scheduled / Ready</div>
            <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#B45309' }}>{scheduledCount}</div>
          </div>
        </div>

        <div
          style={{
            background: 'var(--pb-surface)',
            padding: '1.1rem 1.25rem',
            borderRadius: '12px',
            border: '1px solid var(--pb-border)',
            display: 'flex',
            alignItems: 'center',
            gap: '1rem'
          }}
        >
          <div style={{ width: '44px', height: '44px', borderRadius: '10px', background: '#EFF6FF', color: '#2563EB', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Package size={22} />
          </div>
          <div>
            <div style={{ fontSize: '0.75rem', color: 'var(--pb-text-muted)', fontWeight: 600 }}>Active in Transit</div>
            <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#2563EB' }}>{inTransitCount}</div>
          </div>
        </div>

        <div
          style={{
            background: 'var(--pb-surface)',
            padding: '1.1rem 1.25rem',
            borderRadius: '12px',
            border: '1px solid var(--pb-border)',
            display: 'flex',
            alignItems: 'center',
            gap: '1rem'
          }}
        >
          <div style={{ width: '44px', height: '44px', borderRadius: '10px', background: '#DCFCE7', color: '#15803D', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <CheckCircle2 size={22} />
          </div>
          <div>
            <div style={{ fontSize: '0.75rem', color: 'var(--pb-text-muted)', fontWeight: 600 }}>Delivered</div>
            <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#15803D' }}>{completedCount}</div>
          </div>
        </div>
      </div>

      {/* ── Search & Filters ────────────────────────────────────── */}
      <div
        style={{
          background: 'var(--pb-surface)',
          padding: '0.85rem 1.15rem',
          borderRadius: '12px',
          border: '1px solid var(--pb-border)',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.85rem',
          marginBottom: '1.25rem'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'var(--pb-blush)', borderRadius: '8px', padding: '0.45rem 0.75rem', width: '320px' }}>
          <Search size={16} color="var(--pb-text-muted)" />
          <input
            type="text"
            placeholder="Search order, customer, driver, address..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ border: 'none', background: 'transparent', outline: 'none', fontSize: '0.85rem', width: '100%', color: 'var(--pb-plum)' }}
          />
          {search && <X size={14} style={{ cursor: 'pointer', color: 'var(--pb-text-muted)' }} onClick={() => setSearch('')} />}
        </div>

        <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
          {['ALL', 'SCHEDULED', 'IN_TRANSIT', 'DELIVERED', 'FAILED'].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              style={{
                padding: '0.4rem 0.75rem',
                borderRadius: '8px',
                border: statusFilter === st ? '1.5px solid var(--pb-rose)' : '1px solid var(--pb-border)',
                background: statusFilter === st ? 'var(--pb-blush)' : 'var(--pb-surface)',
                color: statusFilter === st ? 'var(--pb-rose)' : 'var(--pb-text-body)',
                fontSize: '0.78rem',
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              {st === 'ALL' ? 'All Deliveries' : (st === 'FAILED' ? 'Cancelled' : st.replace('_', ' '))}
            </button>
          ))}
        </div>
      </div>

      {/* ── Deliveries Table ────────────────────────────────────── */}
      <div style={{ background: 'var(--pb-surface)', borderRadius: '14px', border: '1px solid var(--pb-border)', overflow: 'hidden', boxShadow: '0 2px 8px rgba(0,0,0,0.03)' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.86rem' }}>
          <thead>
            <tr style={{ background: 'var(--pb-blush)', borderBottom: '1px solid var(--pb-border)', color: 'var(--pb-plum)' }}>
              <th style={{ padding: '0.85rem 1rem', fontWeight: 800 }}>Delivery / Order</th>
              <th style={{ padding: '0.85rem 1rem', fontWeight: 800 }}>Customer & Destination</th>
              <th style={{ padding: '0.85rem 1rem', fontWeight: 800 }}>Driver & Van</th>
              <th style={{ padding: '0.85rem 1rem', fontWeight: 800 }}>Delivery Date</th>
              <th style={{ padding: '0.85rem 1rem', fontWeight: 800 }}>Status</th>
              <th style={{ padding: '0.85rem 1rem', fontWeight: 800, textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} style={{ padding: '2.5rem', textAlign: 'center', color: 'var(--pb-text-muted)' }}>
                  Loading live deliveries...
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ padding: '2.5rem', textAlign: 'center', color: 'var(--pb-text-muted)', fontSize: '0.88rem' }}>
                  No deliveries found.
                </td>
              </tr>
            ) : (
              filtered.map((del) => {
                const statusColors = {
                  SCHEDULED: { bg: '#FEF3C7', color: '#B45309', label: 'Scheduled' },
                  IN_TRANSIT: { bg: '#EFF6FF', color: '#1D4ED8', label: 'In Transit' },
                  DELIVERED: { bg: '#DCFCE7', color: '#15803D', label: 'Delivered' },
                  FAILED: { bg: '#FEE2E2', color: '#B91C1C', label: 'Cancelled' }
                };
                const badge = statusColors[del.status] || statusColors.SCHEDULED;

                return (
                  <tr key={del.delivery_id || del.id} style={{ borderBottom: '1px solid var(--pb-border)' }}>
                    <td style={{ padding: '0.85rem 1rem' }}>
                      <div style={{ fontWeight: 800, color: 'var(--pb-plum)' }}>{del.id}</div>
                      <div style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--pb-rose)' }}>Order #{del.orderCode}</div>
                    </td>

                    <td style={{ padding: '0.85rem 1rem' }}>
                      <div style={{ fontWeight: 700, color: 'var(--pb-plum)' }}>{del.customerName}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--pb-text-muted)', display: 'flex', alignItems: 'center', gap: '4px', marginTop: '2px' }}>
                        <MapPin size={12} /> {del.destination}
                      </div>
                      {del.customerPhone && (
                        <div style={{ fontSize: '0.72rem', color: 'var(--pb-text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <Phone size={11} /> {del.customerPhone}
                        </div>
                      )}
                    </td>

                    <td style={{ padding: '0.85rem 1rem', color: 'var(--pb-text-body)' }}>
                      <div style={{ fontWeight: 700, color: 'var(--pb-plum)' }}>{del.driverName}</div>
                      <div style={{ fontSize: '0.74rem', color: 'var(--pb-text-muted)' }}>
                        Van: {del.vehicleNumber} · {del.driverPhone}
                      </div>
                    </td>

                    <td style={{ padding: '0.85rem 1rem', fontSize: '0.82rem', color: 'var(--pb-text-body)' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <Calendar size={13} color="var(--pb-text-muted)" />
                        {del.deliveryDate || '—'}
                      </div>
                    </td>

                    <td style={{ padding: '0.85rem 1rem' }}>
                      <span style={{ fontSize: '0.72rem', fontWeight: 700, padding: '3px 8px', borderRadius: '6px', background: badge.bg, color: badge.color }}>
                        {badge.label}
                      </span>
                    </td>

                    <td style={{ padding: '0.85rem 1rem', textAlign: 'right' }}>
                      {del.status === 'SCHEDULED' && (
                        <button
                          type="button"
                          onClick={() => { setDispatchTarget(del); setSelectedDriverIdx(0); }}
                          style={{
                            padding: '0.4rem 0.75rem',
                            background: '#EFF6FF',
                            border: '1px solid #BFDBFE',
                            borderRadius: '8px',
                            fontSize: '0.76rem',
                            fontWeight: 700,
                            color: '#1D4ED8',
                            cursor: 'pointer'
                          }}
                        >
                          🚚 Dispatch Van
                        </button>
                      )}

                      {del.status === 'IN_TRANSIT' && (
                        <button
                          type="button"
                          onClick={() => handleMarkComplete(del)}
                          style={{
                            padding: '0.4rem 0.75rem',
                            background: '#DCFCE7',
                            border: '1px solid #BBF7D0',
                            borderRadius: '8px',
                            fontSize: '0.76rem',
                            fontWeight: 700,
                            color: '#15803D',
                            cursor: 'pointer'
                          }}
                        >
                          ✓ Mark Delivered
                        </button>
                      )}

                      {del.status === 'DELIVERED' && (
                        <span style={{ fontSize: '0.75rem', color: '#15803D', fontWeight: 700 }}>
                          ✓ Completed
                        </span>
                      )}

                      {del.status === 'FAILED' && (
                        <span style={{ fontSize: '0.75rem', color: '#B91C1C', fontWeight: 600 }}>
                          Cancelled
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* ── Dispatch Van Modal ──────────────────────────────────── */}
      {dispatchTarget && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.5)',
            zIndex: 9999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
            backdropFilter: 'blur(3px)'
          }}
          onClick={() => setDispatchTarget(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: 'var(--pb-surface)',
              borderRadius: '16px',
              width: '100%',
              maxWidth: '420px',
              padding: '1.5rem',
              boxShadow: '0 20px 40px rgba(0,0,0,0.2)',
              border: '1.5px solid var(--pb-border)'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Truck size={22} color="var(--pb-rose)" />
                <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--pb-plum)', margin: 0 }}>
                  Dispatch Order #{dispatchTarget.orderCode}
                </h3>
              </div>
              <button type="button" onClick={() => setDispatchTarget(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--pb-text-muted)' }}>
                <X size={18} />
              </button>
            </div>

            <p style={{ fontSize: '0.84rem', color: 'var(--pb-text-muted)', margin: '0 0 1rem' }}>
              Delivering to <strong style={{ color: 'var(--pb-plum)' }}>{dispatchTarget.customerName}</strong> at {dispatchTarget.destination}.
            </p>

            <div style={{ marginBottom: '1.25rem' }}>
              <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: 'var(--pb-plum)', marginBottom: '4px' }}>
                Select Chilled Van & Driver
              </label>
              <select
                value={selectedDriverIdx}
                onChange={(e) => setSelectedDriverIdx(Number(e.target.value))}
                style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '8px', border: '1px solid var(--pb-border)', fontSize: '0.85rem' }}
              >
                {DRIVER_OPTIONS.map((opt, idx) => (
                  <option key={opt.vehicle} value={idx}>{opt.label}</option>
                ))}
              </select>
            </div>

            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <Button variant="outline" size="sm" onClick={() => setDispatchTarget(null)} style={{ flex: 1 }}>
                Cancel
              </Button>
              <Button variant="primary" size="sm" onClick={handleConfirmDispatch} style={{ flex: 1 }}>
                Confirm Dispatch
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ── Schedule Delivery Modal ─────────────────────────────── */}
      {showAddModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.5)',
            zIndex: 9999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
            backdropFilter: 'blur(3px)'
          }}
          onClick={() => setShowAddModal(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: 'var(--pb-surface)',
              borderRadius: '16px',
              width: '100%',
              maxWidth: '420px',
              padding: '1.5rem',
              boxShadow: '0 20px 40px rgba(0,0,0,0.2)',
              border: '1.5px solid var(--pb-border)'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Truck size={22} color="var(--pb-rose)" />
                <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--pb-plum)', margin: 0 }}>
                  Schedule Delivery
                </h3>
              </div>
              <button type="button" onClick={() => setShowAddModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--pb-text-muted)' }}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateDelivery} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: 'var(--pb-plum)', marginBottom: '4px' }}>
                  Order Code *
                </label>
                {ordersList.length > 0 ? (
                  <select
                    required
                    value={newForm.orderCode}
                    onChange={(e) => setNewForm({ ...newForm, orderCode: e.target.value })}
                    style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '8px', border: '1px solid var(--pb-border)', fontSize: '0.85rem', boxSizing: 'border-box' }}
                  >
                    <option value="">-- Select an Order --</option>
                    {ordersList.filter((o) => o.status !== 'CANCELLED').map((o) => (
                      <option key={o.order_id} value={o.order_code}>
                        #{o.order_code} — {o.customer?.name || 'Customer'} ({o.status})
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    required
                    placeholder="e.g. PB-2502"
                    value={newForm.orderCode}
                    onChange={(e) => setNewForm({ ...newForm, orderCode: e.target.value })}
                    style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '8px', border: '1px solid var(--pb-border)', fontSize: '0.85rem', boxSizing: 'border-box' }}
                  />
                )}
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: 'var(--pb-plum)', marginBottom: '4px' }}>
                  Assign Driver & Van *
                </label>
                <select
                  value={newForm.driverIdx}
                  onChange={(e) => setNewForm({ ...newForm, driverIdx: Number(e.target.value) })}
                  style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '8px', border: '1px solid var(--pb-border)', fontSize: '0.85rem', boxSizing: 'border-box' }}
                >
                  {DRIVER_OPTIONS.map((opt, idx) => (
                    <option key={opt.vehicle} value={idx}>{opt.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: 'var(--pb-plum)', marginBottom: '4px' }}>
                  Delivery Date *
                </label>
                <input
                  type="date"
                  required
                  value={newForm.deliveryDate}
                  onChange={(e) => setNewForm({ ...newForm, deliveryDate: e.target.value })}
                  style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '8px', border: '1px solid var(--pb-border)', fontSize: '0.85rem', boxSizing: 'border-box' }}
                />
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.5rem' }}>
                <Button variant="outline" size="sm" onClick={() => setShowAddModal(false)} style={{ flex: 1 }}>
                  Cancel
                </Button>
                <Button variant="primary" size="sm" type="submit" style={{ flex: 1 }}>
                  Schedule Delivery
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
