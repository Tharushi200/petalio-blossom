import React, { useState, useEffect, useCallback } from 'react';
import { CheckCircle, XCircle, Flower2, Edit3, RefreshCw, Clock } from 'lucide-react';
import { api } from '../../api';

const API_ORIGIN = 'http://localhost:5001';

const CATEGORIES = [
  'Rose', 'Orchid', 'Lily', 'Carnation', 'Chrysanthemum', 'Gerbera',
  'Lisianthus', 'Lavender', "Baby's Breath", 'Sunflower', 'Tulip',
  'Hydrangea', 'Peony', 'Freesia', 'Bird of Paradise', 'Ranunculus',
  'Tuberose', 'Eucalyptus', 'Alstroemeria', 'Jasmine', 'Seasonal', 'Other'
];

export function resolveWebFlowerImage(url) {
  if (!url) return '/rose.jpg';
  const clean = String(url).trim();
  if (!clean) return '/rose.jpg';
  if (clean.startsWith('/images/') || clean.startsWith('images/') || clean.startsWith('/uploads/')) {
    return clean.startsWith('/') ? `${API_ORIGIN}${clean}` : `${API_ORIGIN}/${clean}`;
  }
  if (clean.startsWith('http://') || clean.startsWith('https://')) {
    return clean;
  }
  return '/rose.jpg';
}

export default function PendingFlowerApprovals({ onFlowerChanged, showToast }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [editDraft, setEditDraft] = useState({ name: '', category: 'Seasonal', unit_price: '' });

  const loadPending = useCallback(async () => {
    setLoading(true);
    const res = await api.getPendingFlowers();
    if (res && res.success && Array.isArray(res.pending_flowers)) {
      setItems(res.pending_flowers);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadPending();
  }, [loadPending]);

  const startEdit = (item) => {
    setEditingId(item.flower_id);
    setEditDraft({
      name: item.name || '',
      category: item.category || 'Seasonal',
      unit_price: String(item.unit_price || 300)
    });
  };

  const handleAction = async (item, action) => {
    let payload = { action };
    if (action === 'APPROVE' && editingId === item.flower_id) {
      payload = {
        ...payload,
        name: editDraft.name.trim() || item.name,
        category: editDraft.category || item.category,
        unit_price: parseFloat(editDraft.unit_price) || item.unit_price
      };
    } else if (action === 'REJECT') {
      const reason = window.prompt(`Optional rejection reason for "${item.name}":`, 'Does not match catalog standards');
      if (reason === null) return;
      payload.rejection_reason = reason.trim() || 'Rejected by Business Officer';
    }

    setBusyId(item.flower_id);
    const res = await api.updateFlowerApproval(item.flower_id, payload);
    setBusyId(null);
    if (res && res.success) {
      setEditingId(null);
      if (showToast) {
        showToast(res.message || `"${item.name}" updated.`);
      }
      await loadPending();
      if (onFlowerChanged) onFlowerChanged();
    } else if (showToast) {
      showToast(res?.message || 'Failed to update approval status', 'error');
    }
  };

  if (loading && items.length === 0) return null;
  if (!loading && items.length === 0) return null;

  const pendingOnlyCount = items.filter((i) => i.approval_status === 'PENDING').length;

  return (
    <div
      style={{
        background: 'var(--pb-surface)',
        border: '1.5px solid #FDE68A',
        borderRadius: '16px',
        padding: '1.15rem 1.35rem',
        marginBottom: '1.5rem',
        boxShadow: '0 4px 16px rgba(217, 119, 6, 0.08)'
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.9rem', flexWrap: 'wrap', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              background: '#FEF3C7',
              color: '#D97706',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <Clock size={18} />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 800, color: 'var(--pb-plum)' }}>
                Supplier New Flower Approval Requests
              </h3>
              <span
                style={{
                  background: '#FEF3C7',
                  color: '#B45309',
                  fontSize: '0.72rem',
                  fontWeight: 800,
                  padding: '2px 9px',
                  borderRadius: 999
                }}
              >
                {pendingOnlyCount} Pending
              </span>
            </div>
            <div style={{ fontSize: '0.78rem', color: 'var(--pb-text-muted)', marginTop: 2 }}>
              New varieties submitted by suppliers stay hidden from customers until approved here
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={loadPending}
          style={{
            padding: '6px 12px',
            borderRadius: 8,
            border: '1px solid var(--pb-border)',
            background: 'var(--pb-tint)',
            color: 'var(--pb-plum)',
            fontSize: '0.76rem',
            fontWeight: 700,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: 5
          }}
        >
          <RefreshCw size={13} /> Refresh
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 14 }}>
        {items.map((item) => {
          const isEditing = editingId === item.flower_id;
          const isBusy = busyId === item.flower_id;
          const isRejected = item.approval_status === 'REJECTED';

          return (
            <div
              key={item.flower_id}
              style={{
                background: 'var(--pb-tint)',
                border: isRejected ? '1px solid #FECACA' : '1px solid #FCD34D',
                borderRadius: 12,
                padding: '0.9rem',
                display: 'flex',
                flexDirection: 'column',
                gap: 10
              }}
            >
              <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                <img
                  src={resolveWebFlowerImage(item.image_url)}
                  alt={item.name}
                  onError={(e) => { e.currentTarget.src = '/rose.jpg'; }}
                  style={{
                    width: 60,
                    height: 60,
                    borderRadius: 10,
                    objectFit: 'cover',
                    border: '1px solid var(--pb-border)',
                    flexShrink: 0
                  }}
                />

                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                    <strong style={{ color: 'var(--pb-plum)', fontSize: '0.95rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {item.name}
                    </strong>
                    <span
                      style={{
                        fontSize: '0.66rem',
                        fontWeight: 800,
                        padding: '2px 7px',
                        borderRadius: 999,
                        background: isRejected ? '#FEE2E2' : '#FEF3C7',
                        color: isRejected ? '#DC2626' : '#B45309',
                        flexShrink: 0
                      }}
                    >
                      {item.approval_status}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--pb-text-muted)', marginTop: 2 }}>
                    <Flower2 size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                    {item.category} • {item.supplier_name}
                  </div>
                  <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--pb-rose)', marginTop: 3 }}>
                    Rs. {Math.round(item.unit_price || 0)} / stem • {item.stock_quantity} stems
                  </div>
                </div>
              </div>

              {isRejected && item.rejection_reason && (
                <div style={{ fontSize: '0.74rem', color: '#B91C1C', background: '#FEF2F2', padding: '6px 8px', borderRadius: 8 }}>
                  Reason: {item.rejection_reason}
                </div>
              )}

              {isEditing && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, background: '#fff', padding: 10, borderRadius: 8, border: '1px solid var(--pb-border)' }}>
                  <input
                    type="text"
                    value={editDraft.name}
                    onChange={(e) => setEditDraft((p) => ({ ...p, name: e.target.value }))}
                    placeholder="Flower name"
                    style={{ gridColumn: '1 / -1', padding: '6px 8px', borderRadius: 6, border: '1px solid var(--pb-border)', fontSize: '0.8rem' }}
                  />
                  <select
                    value={editDraft.category}
                    onChange={(e) => setEditDraft((p) => ({ ...p, category: e.target.value }))}
                    style={{ padding: '6px 8px', borderRadius: 6, border: '1px solid var(--pb-border)', fontSize: '0.78rem' }}
                  >
                    {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                  <input
                    type="number"
                    value={editDraft.unit_price}
                    onChange={(e) => setEditDraft((p) => ({ ...p, unit_price: e.target.value }))}
                    placeholder="Price (Rs.)"
                    style={{ padding: '6px 8px', borderRadius: 6, border: '1px solid var(--pb-border)', fontSize: '0.8rem' }}
                  />
                </div>
              )}

              <div style={{ display: 'flex', gap: 8, marginTop: 2 }}>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => handleAction(item, 'APPROVE')}
                  style={{
                    flex: 1,
                    padding: '7px 10px',
                    borderRadius: 8,
                    border: 'none',
                    background: '#059669',
                    color: '#fff',
                    fontSize: '0.76rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 4
                  }}
                >
                  <CheckCircle size={13} /> {isEditing ? 'Save & Approve' : 'Approve'}
                </button>

                {!isEditing && (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => startEdit(item)}
                    style={{
                      padding: '7px 10px',
                      borderRadius: 8,
                      border: '1px solid var(--pb-border)',
                      background: '#fff',
                      color: 'var(--pb-plum)',
                      fontSize: '0.76rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 4
                    }}
                  >
                    <Edit3 size={13} /> Edit
                  </button>
                )}

                {!isRejected && (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleAction(item, 'REJECT')}
                    style={{
                      padding: '7px 10px',
                      borderRadius: 8,
                      border: '1px solid #FECACA',
                      background: '#FEF2F2',
                      color: '#DC2626',
                      fontSize: '0.76rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 4
                    }}
                  >
                    <XCircle size={13} /> Reject
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
