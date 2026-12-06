import React, { useEffect, useMemo, useState } from 'react';
import { Plus, Trash2, RefreshCw } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import Button from '../../components/common/Button';
import { api } from '../../api';
import { useAuth } from '../../context/AuthContext';

export default function OperationalExpenses() {
  const { user } = useAuth();
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState('');

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const loadExpenses = async () => {
    setLoading(true);
    const res = await api.getExpenses();
    if (res && res.success && Array.isArray(res.data)) {
      setExpenses(res.data);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadExpenses();
  }, []);

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!description.trim() || Number(amount) <= 0) {
      showToast('Enter a valid description and positive amount.');
      return;
    }
    setSaving(true);
    const res = await api.createExpense({
      officer_id: user?.user_id || user?.id || 2,
      description: description.trim(),
      amount: Number(amount)
    });
    setSaving(false);
    if (res && res.success) {
      setDescription('');
      setAmount('');
      showToast('Operational expense recorded.');
      loadExpenses();
    } else {
      showToast(res?.message || 'Failed to record expense.');
    }
  };

  const handleDelete = async (id) => {
    const res = await api.deleteExpense(id);
    if (res && res.success) {
      showToast('Expense removed.');
      loadExpenses();
    }
  };

  const totalSpent = useMemo(
    () => expenses.reduce((s, e) => s + Number(e.amount || 0), 0),
    [expenses]
  );

  return (
    <div style={{ minHeight: '100vh', background: 'var(--pb-tint)' }}>
      {toast && (
        <div style={{ position: 'fixed', bottom: 24, right: 24, zIndex: 9999, background: 'var(--pb-plum)', color: '#fff', padding: '12px 18px', borderRadius: 12, fontWeight: 600 }}>
          {toast}
        </div>
      )}

      <PageHeader
        title="Operational Expenses"
        subtitle="Track cold storage, floral preservatives, packaging, and delivery fuel costs"
        rightContent={
          <Button variant="outline" icon={RefreshCw} onClick={loadExpenses} disabled={loading}>
            Refresh
          </Button>
        }
      />

      <div style={{ padding: '24px 36px', maxWidth: 1320, margin: '0 auto' }}>
        <div className="stats-grid" style={{ marginBottom: 24 }}>
          <StatCard title="Total Recorded Expenses" value={`Rs. ${totalSpent.toLocaleString()}`} icon="AlertTriangle" isPositive={false} subtext={`${expenses.length} entries`} />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '340px 1fr', gap: 20, alignItems: 'start' }}>
          <form onSubmit={handleAdd} style={{ background: '#fff', borderRadius: 18, padding: 22, border: '1px solid var(--pb-border)', boxShadow: 'var(--pb-shadow)' }}>
            <h3 style={{ margin: '0 0 14px', color: 'var(--pb-plum)', fontFamily: 'var(--pb-font-heading)' }}>Record New Expense</h3>
            <div style={{ marginBottom: 12 }}>
              <label style={{ display: 'block', fontSize: 12.5, fontWeight: 600, marginBottom: 6 }}>Description</label>
              <input
                type="text"
                placeholder="e.g., Cold room electricity / Fuel"
                value={description}
                onChange={e => setDescription(e.target.value)}
                required
                style={{ width: '100%', padding: '10px 12px', borderRadius: 10, border: '1px solid var(--pb-border)', fontSize: 13.5 }}
              />
            </div>
            <div style={{ marginBottom: 16 }}>
              <label style={{ display: 'block', fontSize: 12.5, fontWeight: 600, marginBottom: 6 }}>Amount (LKR)</label>
              <input
                type="number"
                min="1"
                step="0.01"
                placeholder="e.g., 12500"
                value={amount}
                onChange={e => setAmount(e.target.value)}
                required
                style={{ width: '100%', padding: '10px 12px', borderRadius: 10, border: '1px solid var(--pb-border)', fontSize: 13.5 }}
              />
            </div>
            <Button type="submit" variant="primary" icon={Plus} disabled={saving} style={{ width: '100%', justifyContent: 'center', background: 'var(--pb-rose)', color: '#fff' }}>
              {saving ? 'Saving…' : 'Add Expense'}
            </Button>
          </form>

          <div style={{ background: '#fff', borderRadius: 18, padding: 24, border: '1px solid var(--pb-border)', boxShadow: 'var(--pb-shadow)' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13.5 }}>
              <thead>
                <tr style={{ background: 'var(--pb-tint)', color: 'var(--pb-plum)', textAlign: 'left' }}>
                  <th style={{ padding: '12px 14px' }}>Description</th>
                  <th style={{ padding: '12px 14px' }}>Logged By</th>
                  <th style={{ padding: '12px 14px' }}>Amount</th>
                  <th style={{ padding: '12px 14px' }}>Date</th>
                  <th style={{ padding: '12px 14px', textAlign: 'right' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={5} style={{ padding: 24, textAlign: 'center', color: '#888' }}>Loading expenses…</td></tr>
                ) : expenses.length === 0 ? (
                  <tr><td colSpan={5} style={{ padding: 24, textAlign: 'center', color: '#888' }}>No operational expenses recorded yet.</td></tr>
                ) : expenses.map(e => (
                  <tr key={e.expense_id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '12px 14px', fontWeight: 600, color: 'var(--pb-plum)' }}>{e.description}</td>
                    <td style={{ padding: '12px 14px', color: '#64748b' }}>{e.officer_name}</td>
                    <td style={{ padding: '12px 14px', fontWeight: 700, color: '#dc2626' }}>Rs. {Number(e.amount || 0).toLocaleString()}</td>
                    <td style={{ padding: '12px 14px', color: '#64748b' }}>
                      {e.expense_date ? new Date(e.expense_date).toLocaleDateString() : '-'}
                    </td>
                    <td style={{ padding: '12px 14px', textAlign: 'right' }}>
                      <button
                        onClick={() => handleDelete(e.expense_id)}
                        style={{ padding: '6px 10px', borderRadius: 8, border: '1px solid #fecaca', background: '#fef2f2', color: '#dc2626', cursor: 'pointer' }}
                        title="Delete expense"
                      >
                        <Trash2 size={14} />
                      </button>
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
