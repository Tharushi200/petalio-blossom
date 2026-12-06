import React, { useEffect, useMemo, useState } from 'react';
import { RefreshCw, CheckCircle2, Plus } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import Button from '../../components/common/Button';
import { api } from '../../api';

export default function SupplierPayments() {
  const [payments, setPayments] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [supplierId, setSupplierId] = useState('');
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState('BANK_TRANSFER');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState('');

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const loadData = async () => {
    setLoading(true);
    const [pRes, sRes] = await Promise.all([api.getSupplierPayments(), api.getSuppliers()]);
    if (pRes && pRes.success && Array.isArray(pRes.data)) setPayments(pRes.data);
    if (sRes && sRes.success && Array.isArray(sRes.data)) {
      setSuppliers(sRes.data);
      if (sRes.data.length > 0 && !supplierId) {
        setSupplierId(String(sRes.data[0].supplier_id));
      }
    }
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleRecordPayout = async (e) => {
    e.preventDefault();
    if (!supplierId || Number(amount) <= 0) {
      showToast('Select a supplier and enter a valid amount.');
      return;
    }
    setSaving(true);
    const res = await api.recordSupplierPayment({
      supplier_id: Number(supplierId),
      amount: Number(amount),
      payment_method: method,
      reference_note: note.trim() || 'Direct Farm Settlement'
    });
    setSaving(false);
    if (res && res.success) {
      setAmount('');
      setNote('');
      showToast('Supplier payout recorded and grower notified!');
      loadData();
    } else {
      showToast(res?.message || 'Failed to record supplier payout.');
    }
  };

  const totalDisbursed = useMemo(
    () => payments.reduce((s, p) => s + Number(p.amount || 0), 0),
    [payments]
  );

  return (
    <div style={{ minHeight: '100vh', background: 'var(--pb-tint)' }}>
      {toast && (
        <div style={{ position: 'fixed', bottom: 24, right: 24, zIndex: 9999, background: 'var(--pb-plum)', color: '#fff', padding: '12px 18px', borderRadius: 12, fontWeight: 600 }}>
          {toast}
        </div>
      )}

      <PageHeader
        title="Supplier Payments"
        subtitle="Disbursements and bank settlements to partner highland flower growers"
        rightContent={
          <Button variant="outline" icon={RefreshCw} onClick={loadData} disabled={loading}>
            Refresh
          </Button>
        }
      />

      <div style={{ padding: '24px 36px', maxWidth: 1320, margin: '0 auto' }}>
        <div className="stats-grid" style={{ marginBottom: 24 }}>
          <StatCard title="Total Disbursed" value={`Rs. ${totalDisbursed.toLocaleString()}`} icon="CheckCircle2" subtext={`${payments.length} payouts`} />
          <StatCard title="Registered Suppliers" value={suppliers.length} icon="Users" subtext="Eligible growers" />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '340px 1fr', gap: 20, alignItems: 'start' }}>
          <form onSubmit={handleRecordPayout} style={{ background: '#fff', borderRadius: 18, padding: 22, border: '1px solid var(--pb-border)', boxShadow: 'var(--pb-shadow)' }}>
            <h3 style={{ margin: '0 0 14px', color: 'var(--pb-plum)', fontFamily: 'var(--pb-font-heading)' }}>Record Supplier Payout</h3>
            <div style={{ marginBottom: 12 }}>
              <label style={{ display: 'block', fontSize: 12.5, fontWeight: 600, marginBottom: 6 }}>Supplier</label>
              <select
                value={supplierId}
                onChange={e => setSupplierId(e.target.value)}
                style={{ width: '100%', padding: '10px 12px', borderRadius: 10, border: '1px solid var(--pb-border)', fontSize: 13.5 }}
              >
                {suppliers.map(s => (
                  <option key={s.supplier_id} value={s.supplier_id}>
                    {s.supplier_name || s.name} ({s.supplier_code || `SUP-${s.supplier_id}`})
                  </option>
                ))}
              </select>
            </div>
            <div style={{ marginBottom: 12 }}>
              <label style={{ display: 'block', fontSize: 12.5, fontWeight: 600, marginBottom: 6 }}>Amount (LKR)</label>
              <input
                type="number"
                min="1"
                step="0.01"
                value={amount}
                onChange={e => setAmount(e.target.value)}
                placeholder="e.g., 45000"
                required
                style={{ width: '100%', padding: '10px 12px', borderRadius: 10, border: '1px solid var(--pb-border)', fontSize: 13.5 }}
              />
            </div>
            <div style={{ marginBottom: 12 }}>
              <label style={{ display: 'block', fontSize: 12.5, fontWeight: 600, marginBottom: 6 }}>Method</label>
              <select
                value={method}
                onChange={e => setMethod(e.target.value)}
                style={{ width: '100%', padding: '10px 12px', borderRadius: 10, border: '1px solid var(--pb-border)', fontSize: 13.5 }}
              >
                <option value="BANK_TRANSFER">Bank Transfer</option>
                <option value="CASH">Cash</option>
              </select>
            </div>
            <div style={{ marginBottom: 16 }}>
              <label style={{ display: 'block', fontSize: 12.5, fontWeight: 600, marginBottom: 6 }}>Reference Note</label>
              <input
                type="text"
                value={note}
                onChange={e => setNote(e.target.value)}
                placeholder="e.g., Batch #42 settlement"
                style={{ width: '100%', padding: '10px 12px', borderRadius: 10, border: '1px solid var(--pb-border)', fontSize: 13.5 }}
              />
            </div>
            <Button type="submit" variant="primary" icon={Plus} disabled={saving} style={{ width: '100%', justifyContent: 'center', background: 'var(--pb-rose)', color: '#fff' }}>
              {saving ? 'Recording…' : 'Settle Payment'}
            </Button>
          </form>

          <div style={{ background: '#fff', borderRadius: 18, padding: 24, border: '1px solid var(--pb-border)', boxShadow: 'var(--pb-shadow)' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13.5 }}>
              <thead>
                <tr style={{ background: 'var(--pb-tint)', color: 'var(--pb-plum)', textAlign: 'left' }}>
                  <th style={{ padding: '12px 14px' }}>Supplier</th>
                  <th style={{ padding: '12px 14px' }}>Order / Ref</th>
                  <th style={{ padding: '12px 14px' }}>Method</th>
                  <th style={{ padding: '12px 14px' }}>Amount</th>
                  <th style={{ padding: '12px 14px' }}>Status</th>
                  <th style={{ padding: '12px 14px' }}>Date</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={6} style={{ padding: 24, textAlign: 'center', color: '#888' }}>Loading payouts…</td></tr>
                ) : payments.length === 0 ? (
                  <tr><td colSpan={6} style={{ padding: 24, textAlign: 'center', color: '#888' }}>No supplier payouts recorded yet.</td></tr>
                ) : payments.map(p => (
                  <tr key={p.supplier_payment_id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '12px 14px', fontWeight: 700, color: 'var(--pb-plum)' }}>
                      {p.supplier_name}
                      <div style={{ fontSize: 11.5, color: '#888', fontWeight: 500 }}>{p.supplier_code}</div>
                    </td>
                    <td style={{ padding: '12px 14px', color: '#555' }}>
                      {p.order_code || p.reference_note || 'Procurement Batch'}
                    </td>
                    <td style={{ padding: '12px 14px', fontSize: 12, fontWeight: 600 }}>{p.payment_method}</td>
                    <td style={{ padding: '12px 14px', fontWeight: 700, color: '#059669' }}>Rs. {Number(p.amount || 0).toLocaleString()}</td>
                    <td style={{ padding: '12px 14px' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '4px 10px', borderRadius: 20, background: '#ecfdf5', color: '#059669', fontSize: 12, fontWeight: 700 }}>
                        <CheckCircle2 size={12} /> {p.status || 'COMPLETED'}
                      </span>
                    </td>
                    <td style={{ padding: '12px 14px', color: '#64748b' }}>
                      {p.payment_date ? new Date(p.payment_date).toLocaleDateString() : '-'}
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
