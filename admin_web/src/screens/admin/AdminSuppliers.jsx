import React, { useState, useEffect, useCallback } from 'react';
import {
  Leaf,
  CheckCircle,
  Clock,
  XCircle,
  Search,
  MapPin,
  Phone,
  Mail,
  CreditCard,
  Flower2,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';
import { api } from '../../api';
import PageHeader from '../../components/common/PageHeader';
import Button from '../../components/common/Button';

const STATUS_TABS = [
  { key: 'ALL', label: 'All Suppliers' },
  { key: 'APPROVED', label: 'Approved' },
  { key: 'PENDING', label: 'Pending' },
  { key: 'REJECTED', label: 'Rejected' },
];

function formatDate(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-LK', { year: 'numeric', month: 'short', day: 'numeric' });
}

function getSupplierStatus(sup) {
  if (sup.is_approved) return 'APPROVED';
  if (String(sup.user_status || '').toUpperCase() === 'REJECTED') return 'REJECTED';
  return 'PENDING';
}

export default function AdminSuppliers() {
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [activeTab, setActiveTab] = useState('ALL');
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState(null);

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  const loadSuppliers = useCallback(async () => {
    setLoading(true);
    const res = await api.getSuppliers();
    if (res.success && Array.isArray(res.data)) {
      setSuppliers(res.data);
    } else {
      showToast(res.message || 'Failed to load suppliers', 'error');
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadSuppliers();
  }, [loadSuppliers]);

  const handleApproval = async (sup, action) => {
    setBusyId(sup.supplier_id);
    const res = await api.updateSupplierApproval(sup.supplier_id, action);
    setBusyId(null);
    if (res.success) {
      showToast(`${sup.supplier_name} ${action === 'APPROVE' ? 'approved' : 'declined'}`);
      loadSuppliers();
    } else {
      showToast(res.message || 'Failed to update supplier', 'error');
    }
  };

  const filtered = suppliers.filter(sup => {
    const status = getSupplierStatus(sup);
    const matchTab = activeTab === 'ALL' || status === activeTab;
    const term = search.toLowerCase();
    const matchSearch =
      !term ||
      String(sup.supplier_name || '').toLowerCase().includes(term) ||
      String(sup.owner_name || '').toLowerCase().includes(term) ||
      String(sup.city || '').toLowerCase().includes(term) ||
      String(sup.supplier_code || '').toLowerCase().includes(term) ||
      String(sup.reg_payment_ref || '').toLowerCase().includes(term);
    return matchTab && matchSearch;
  });

  const approvedCount = suppliers.filter(s => getSupplierStatus(s) === 'APPROVED').length;
  const pendingCount = suppliers.filter(s => getSupplierStatus(s) === 'PENDING').length;
  const totalCapacity = suppliers.reduce((sum, s) => sum + Number(s.monthly_capacity || 0), 0);

  return (
    <div style={{ minHeight: '100vh', background: 'var(--pb-tint)', fontFamily: 'var(--pb-font-body)' }}>
      <PageHeader
        title="Supplier Directory"
        subtitle="Manage highland floriculture growers, capacities, and registration payment verifications"
        rightContent={
          <Button variant="outline" icon={<RefreshCw size={15} />} onClick={loadSuppliers}>
            Refresh
          </Button>
        }
      />

      {toast && (
        <div style={{
          position: 'fixed',
          bottom: 28,
          right: 28,
          zIndex: 9999,
          background: toast.type === 'error' ? '#fef2f2' : '#f0fdf4',
          border: `1px solid ${toast.type === 'error' ? '#fecaca' : '#bbf7d0'}`,
          color: toast.type === 'error' ? '#b91c1c' : '#15803d',
          padding: '12px 18px',
          borderRadius: 12,
          boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          fontWeight: 600,
          fontSize: 13,
        }}>
          {toast.type === 'error' ? <AlertCircle size={16} /> : <CheckCircle size={16} />}
          {toast.msg}
        </div>
      )}

      <div style={{ padding: '32px 36px', maxWidth: 1300, margin: '0 auto' }}>
        {/* KPI Row */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 20, marginBottom: 28 }}>
          <div style={{ background: 'var(--pb-surface)', border: '1px solid var(--pb-border)', borderRadius: 16, padding: '22px 26px', display: 'flex', alignItems: 'center', gap: 18, boxShadow: 'var(--pb-shadow)' }}>
            <div style={{ width: 50, height: 50, borderRadius: 14, background: 'rgba(5,150,105,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <CheckCircle size={24} color="#059669" />
            </div>
            <div>
              <div style={{ fontSize: 13, color: '#888' }}>Approved Growers</div>
              <div style={{ fontSize: 28, fontWeight: 700, fontFamily: 'var(--pb-font-heading)', color: 'var(--pb-plum)' }}>{approvedCount}</div>
            </div>
          </div>
          <div style={{ background: 'var(--pb-surface)', border: '1px solid var(--pb-border)', borderRadius: 16, padding: '22px 26px', display: 'flex', alignItems: 'center', gap: 18, boxShadow: 'var(--pb-shadow)' }}>
            <div style={{ width: 50, height: 50, borderRadius: 14, background: 'rgba(217,119,6,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Clock size={24} color="#d97706" />
            </div>
            <div>
              <div style={{ fontSize: 13, color: '#888' }}>Pending Verification</div>
              <div style={{ fontSize: 28, fontWeight: 700, fontFamily: 'var(--pb-font-heading)', color: '#d97706' }}>{pendingCount}</div>
            </div>
          </div>
          <div style={{ background: 'var(--pb-surface)', border: '1px solid var(--pb-border)', borderRadius: 16, padding: '22px 26px', display: 'flex', alignItems: 'center', gap: 18, boxShadow: 'var(--pb-shadow)' }}>
            <div style={{ width: 50, height: 50, borderRadius: 14, background: 'rgba(192,55,107,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Flower2 size={24} color="var(--pb-rose)" />
            </div>
            <div>
              <div style={{ fontSize: 13, color: '#888' }}>Total Monthly Capacity</div>
              <div style={{ fontSize: 28, fontWeight: 700, fontFamily: 'var(--pb-font-heading)', color: 'var(--pb-plum)' }}>
                {totalCapacity.toLocaleString()} <span style={{ fontSize: 13, fontWeight: 500, color: '#888' }}>stems</span>
              </div>
            </div>
          </div>
        </div>

        {/* Search & Tabs */}
        <div style={{
          background: 'var(--pb-surface)',
          border: '1px solid var(--pb-border)',
          borderRadius: 16,
          padding: '18px 22px',
          marginBottom: 24,
          boxShadow: 'var(--pb-shadow)',
          display: 'flex',
          flexDirection: 'column',
          gap: 14,
        }}>
          <div style={{ position: 'relative' }}>
            <Search size={16} color="#aaa" style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)' }} />
            <input
              type="text"
              placeholder="Search by farm name, owner, city, supplier code, or payment ref…"
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={{
                width: '100%',
                boxSizing: 'border-box',
                padding: '10px 16px 10px 40px',
                border: '1.5px solid var(--pb-border)',
                borderRadius: 10,
                fontSize: 14,
                background: 'var(--pb-tint)',
                outline: 'none',
              }}
            />
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            {STATUS_TABS.map(t => {
              const active = activeTab === t.key;
              return (
                <button
                  key={t.key}
                  onClick={() => setActiveTab(t.key)}
                  style={{
                    padding: '6px 16px',
                    borderRadius: 20,
                    fontSize: 13,
                    fontWeight: active ? 700 : 500,
                    cursor: 'pointer',
                    border: active ? '1.5px solid var(--pb-rose)' : '1.5px solid var(--pb-border)',
                    background: active ? 'var(--pb-rose)' : 'transparent',
                    color: active ? '#fff' : '#666',
                  }}
                >
                  {t.label}
                </button>
              );
            })}
            <span style={{ marginLeft: 'auto', fontSize: 13, color: '#999' }}>
              {filtered.length} supplier{filtered.length !== 1 ? 's' : ''}
            </span>
          </div>
        </div>

        {/* Supplier Cards */}
        {loading ? (
          <div style={{ textAlign: 'center', padding: '64px 24px', color: '#888' }}>Loading supplier directory…</div>
        ) : filtered.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '64px 24px', color: '#aaa' }}>
            <Leaf size={44} color="#ddd" style={{ marginBottom: 12 }} />
            <div style={{ fontSize: 16, fontWeight: 600 }}>No suppliers match your filter</div>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))', gap: 20 }}>
            {filtered.map(sup => {
              const status = getSupplierStatus(sup);
              const isBusy = busyId === sup.supplier_id;
              const badgeStyle =
                status === 'APPROVED'
                  ? { bg: 'rgba(5,150,105,0.1)', color: '#059669' }
                  : status === 'REJECTED'
                  ? { bg: 'rgba(220,38,38,0.1)', color: '#dc2626' }
                  : { bg: 'rgba(217,119,6,0.12)', color: '#d97706' };

              return (
                <div
                  key={sup.supplier_id}
                  style={{
                    background: 'var(--pb-surface)',
                    border: '1px solid var(--pb-border)',
                    borderRadius: 16,
                    padding: '20px 22px',
                    boxShadow: 'var(--pb-shadow)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 12,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                    <div>
                      <div style={{ fontSize: 11, fontWeight: 700, color: '#999', letterSpacing: '0.04em' }}>
                        {sup.supplier_code || `SUP-${sup.supplier_id}`}
                      </div>
                      <div style={{ fontSize: 17, fontWeight: 700, fontFamily: 'var(--pb-font-heading)', color: 'var(--pb-plum)' }}>
                        {sup.supplier_name}
                      </div>
                      <div style={{ fontSize: 13, color: '#666', marginTop: 2 }}>
                        Owner: <strong>{sup.owner_name || sup.supplier_name}</strong>
                      </div>
                    </div>
                    <span style={{
                      padding: '4px 12px',
                      borderRadius: 20,
                      fontSize: 11,
                      fontWeight: 700,
                      background: badgeStyle.bg,
                      color: badgeStyle.color,
                    }}>
                      {status}
                    </span>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12.5, color: '#666' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <MapPin size={13} color="var(--pb-rose)" />
                      <span>{sup.address ? `${sup.address}, ${sup.city}` : sup.city}</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Phone size={13} color="#888" />
                      <span>{sup.contact_number || '—'}</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Mail size={13} color="#888" />
                      <span>{sup.email || '—'}</span>
                    </div>
                  </div>

                  {/* Capacity & Registration Payment Verification Box */}
                  <div style={{
                    background: 'var(--pb-tint)',
                    border: '1px solid var(--pb-border)',
                    borderRadius: 12,
                    padding: '12px 14px',
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: 10,
                    fontSize: 12,
                  }}>
                    <div>
                      <div style={{ color: '#888' }}>Monthly Capacity</div>
                      <div style={{ fontWeight: 700, color: 'var(--pb-plum)' }}>
                        {Number(sup.monthly_capacity || 0).toLocaleString()} stems
                      </div>
                    </div>
                    <div>
                      <div style={{ color: '#888' }}>Declared Varieties</div>
                      <div style={{ fontWeight: 700, color: 'var(--pb-plum)' }}>
                        {sup.flower_variety_count || 0} ({Number(sup.declared_stems || 0).toLocaleString()} stems)
                      </div>
                    </div>
                    <div>
                      <div style={{ color: '#888', display: 'flex', alignItems: 'center', gap: 4 }}>
                        <CreditCard size={12} /> Reg Payment Ref
                      </div>
                      <div style={{ fontWeight: 700, fontFamily: 'monospace', color: sup.reg_payment_ref ? '#1d4ed8' : '#aaa' }}>
                        {sup.reg_payment_ref || 'Not submitted'}
                      </div>
                    </div>
                    <div>
                      <div style={{ color: '#888' }}>Reg Fee & Date</div>
                      <div style={{ fontWeight: 700, color: sup.reg_payment_amount ? '#059669' : '#aaa' }}>
                        {sup.reg_payment_amount
                          ? `Rs. ${Number(sup.reg_payment_amount).toLocaleString()} (${formatDate(sup.reg_payment_date)})`
                          : '—'}
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 6 }}>
                    <span style={{ fontSize: 11.5, color: '#999' }}>
                      Registered: {formatDate(sup.registered_date)}
                    </span>
                    <div style={{ display: 'flex', gap: 8 }}>
                      {status !== 'APPROVED' && (
                        <button
                          disabled={isBusy}
                          onClick={() => handleApproval(sup, 'APPROVE')}
                          style={{
                            padding: '6px 12px',
                            borderRadius: 8,
                            fontSize: 12,
                            fontWeight: 600,
                            cursor: isBusy ? 'wait' : 'pointer',
                            border: 'none',
                            background: '#059669',
                            color: '#fff',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 4,
                          }}
                        >
                          <CheckCircle size={13} /> Approve
                        </button>
                      )}
                      {status !== 'REJECTED' && (
                        <button
                          disabled={isBusy}
                          onClick={() => handleApproval(sup, 'DECLINE')}
                          style={{
                            padding: '6px 12px',
                            borderRadius: 8,
                            fontSize: 12,
                            fontWeight: 600,
                            cursor: isBusy ? 'wait' : 'pointer',
                            border: '1px solid rgba(220,38,38,0.35)',
                            background: 'rgba(220,38,38,0.06)',
                            color: '#dc2626',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 4,
                          }}
                        >
                          <XCircle size={13} /> Decline
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
