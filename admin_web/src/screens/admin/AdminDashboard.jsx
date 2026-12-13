import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts';
import {
  Users,
  ShieldCheck,
  TrendingUp,
  CheckCircle,
  XCircle,
  UserPlus,
  Flower2,
  Clock,
  RefreshCw,
  X,
  Star
} from 'lucide-react';
import { api } from '../../api';
import PageHeader from '../../components/common/PageHeader';
import Button from '../../components/common/Button';
import PendingFlowerApprovals from '../../components/common/PendingFlowerApprovals';

function formatCurrency(val) {
  const num = Number(val || 0);
  if (num >= 1000000) return `Rs ${(num / 1000000).toFixed(2)}M`;
  return `Rs ${Math.round(num).toLocaleString('en-US')}`;
}

function formatDate(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-LK', { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function AdminDashboard() {
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [metricView, setMetricView] = useState('revenue');
  const [busySupplierId, setBusySupplierId] = useState(null);
  const [showAddAdminModal, setShowAddAdminModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newAdmin, setNewAdmin] = useState({ name: '', email: '', phone: '', password: '' });
  const [toast, setToast] = useState(null);

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  const loadOverview = useCallback(async () => {
    setLoading(true);
    const res = await api.getAdminOverview();
    if (res.success && res.data) {
      setOverview(res.data);
    } else {
      showToast(res.message || 'Failed to load dashboard data', 'error');
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const handleSupplierAction = async (sup, action) => {
    setBusySupplierId(sup.supplier_id);
    const res = await api.updateSupplierApproval(sup.supplier_id, action);
    setBusySupplierId(null);
    if (res.success) {
      showToast(`${sup.supplier_name} ${action === 'APPROVE' ? 'approved' : 'declined'}`);
      loadOverview();
    } else {
      showToast(res.message || 'Failed to update supplier', 'error');
    }
  };

  const handleCreateAdmin = async (e) => {
    e.preventDefault();
    setCreating(true);
    const res = await api.createUser({ ...newAdmin, role: 'ADMIN' });
    setCreating(false);
    if (res.success) {
      showToast('Admin account created');
      setShowAddAdminModal(false);
      setNewAdmin({ name: '', email: '', phone: '', password: '' });
      loadOverview();
    } else {
      showToast(res.message || 'Failed to create Admin', 'error');
    }
  };

  const users = overview?.users || {};
  const suppliers = overview?.suppliers || {};
  const orders = overview?.orders || {};
  const finance = overview?.finance || {};
  const reviews = overview?.reviews || {};
  const monthlySeries = overview?.monthlySeries || [];
  const pendingSuppliers = overview?.pendingSuppliers || [];
  const recentOrders = overview?.recentOrders || [];

  return (
    <div style={{ minHeight: '100vh', background: 'var(--pb-tint)', fontFamily: 'var(--pb-font-body)' }}>
      <PageHeader
        title="Admin Governance Dashboard"
        subtitle="Real-time platform overview across users, suppliers, orders, and revenue"
        rightContent={
          <div style={{ display: 'flex', gap: 10 }}>
            <Button variant="outline" icon={<RefreshCw size={15} />} onClick={loadOverview}>
              Refresh
            </Button>
            <Button
              variant="primary"
              icon={<UserPlus size={15} />}
              style={{ background: 'var(--pb-rose)', color: '#fff' }}
              onClick={() => setShowAddAdminModal(true)}
            >
              Add Admin
            </Button>
          </div>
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
          fontWeight: 600,
          fontSize: 13,
        }}>
          {toast.msg}
        </div>
      )}

      <div style={{ padding: '28px 36px', maxWidth: 1320, margin: '0 auto' }}>
        {loading && !overview ? (
          <div style={{ textAlign: 'center', padding: '80px 24px', color: '#888' }}>
            Loading live database metrics…
          </div>
        ) : (
          <>
            {/* Top KPI Cards */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 18, marginBottom: 26 }}>
              <div style={{ background: 'var(--pb-surface)', border: '1px solid var(--pb-border)', borderRadius: 16, padding: '20px 22px', boxShadow: 'var(--pb-shadow)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                  <span style={{ fontSize: 13, color: '#888' }}>Total Invoiced Revenue</span>
                  <TrendingUp size={18} color="var(--pb-rose)" />
                </div>
                <div style={{ fontSize: 26, fontWeight: 700, fontFamily: 'var(--pb-font-heading)', color: 'var(--pb-plum)' }}>
                  {formatCurrency(finance.total_invoiced)}
                </div>
                <div style={{ fontSize: 12, color: '#059669', marginTop: 4 }}>
                  Paid: {formatCurrency(finance.total_paid_revenue)}
                </div>
              </div>

              <div style={{ background: 'var(--pb-surface)', border: '1px solid var(--pb-border)', borderRadius: 16, padding: '20px 22px', boxShadow: 'var(--pb-shadow)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                  <span style={{ fontSize: 13, color: '#888' }}>Registered Users</span>
                  <Users size={18} color="#7c3aed" />
                </div>
                <div style={{ fontSize: 26, fontWeight: 700, fontFamily: 'var(--pb-font-heading)', color: 'var(--pb-plum)' }}>
                  {Number(users.total_users || 0).toLocaleString()}
                </div>
                <div style={{ fontSize: 12, color: '#666', marginTop: 4 }}>
                  {users.customer_count || 0} Customers • {users.staff_count || 0} Staff
                </div>
              </div>

              <div style={{ background: 'var(--pb-surface)', border: '1px solid var(--pb-border)', borderRadius: 16, padding: '20px 22px', boxShadow: 'var(--pb-shadow)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                  <span style={{ fontSize: 13, color: '#888' }}>Partner Farms</span>
                  <Flower2 size={18} color="#059669" />
                </div>
                <div style={{ fontSize: 26, fontWeight: 700, fontFamily: 'var(--pb-font-heading)', color: 'var(--pb-plum)' }}>
                  {Number(suppliers.approved_suppliers || 0)} / {Number(suppliers.total_suppliers || 0)}
                </div>
                <div style={{ fontSize: 12, color: '#d97706', marginTop: 4 }}>
                  {suppliers.pending_suppliers || 0} pending approval
                </div>
              </div>

              <div style={{ background: 'var(--pb-surface)', border: '1px solid var(--pb-border)', borderRadius: 16, padding: '20px 22px', boxShadow: 'var(--pb-shadow)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                  <span style={{ fontSize: 13, color: '#888' }}>Orders & Reviews</span>
                  <Star size={18} color="#f59e0b" />
                </div>
                <div style={{ fontSize: 26, fontWeight: 700, fontFamily: 'var(--pb-font-heading)', color: 'var(--pb-plum)' }}>
                  {Number(orders.total_orders || 0).toLocaleString()} Orders
                </div>
                <div style={{ fontSize: 12, color: '#666', marginTop: 4 }}>
                  {reviews.avg_rating ? `${reviews.avg_rating} ★ (${reviews.review_count} reviews)` : 'No reviews yet'}
                </div>
              </div>
            </div>

            {/* Chart + Pending Supplier Approvals */}
            <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: 22, marginBottom: 26 }}>
              <div style={{ background: 'var(--pb-surface)', border: '1px solid var(--pb-border)', borderRadius: 18, padding: 24, boxShadow: 'var(--pb-shadow)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
                  <div>
                    <h3 style={{ margin: 0, fontFamily: 'var(--pb-font-heading)', color: 'var(--pb-plum)' }}>
                      Monthly Performance
                    </h3>
                    <span style={{ fontSize: 12, color: '#888' }}>Aggregated from orders & invoices</span>
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    {['revenue', 'orders'].map(v => (
                      <button
                        key={v}
                        onClick={() => setMetricView(v)}
                        style={{
                          padding: '6px 14px',
                          borderRadius: 8,
                          fontSize: 12,
                          fontWeight: 600,
                          cursor: 'pointer',
                          border: metricView === v ? '1px solid var(--pb-rose)' : '1px solid var(--pb-border)',
                          background: metricView === v ? 'var(--pb-rose)' : 'transparent',
                          color: metricView === v ? '#fff' : '#666',
                        }}
                      >
                        {v === 'revenue' ? 'Revenue (Rs)' : 'Orders'}
                      </button>
                    ))}
                  </div>
                </div>

                {monthlySeries.length === 0 ? (
                  <div style={{ height: 260, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#999' }}>
                    No monthly order data in database yet.
                  </div>
                ) : (
                  <div style={{ width: '100%', height: 260 }}>
                    <ResponsiveContainer>
                      <AreaChart data={monthlySeries}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                        <XAxis dataKey="month_label" tick={{ fontSize: 12, fill: '#64748b' }} />
                        <YAxis tick={{ fontSize: 12, fill: '#64748b' }} />
                        <Tooltip />
                        <Area
                          type="monotone"
                          dataKey={metricView}
                          stroke="#c0376b"
                          fill="rgba(192,55,107,0.16)"
                          strokeWidth={2.5}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>

              {/* Pending Supplier Approvals */}
              <div style={{ background: 'var(--pb-surface)', border: '1px solid var(--pb-border)', borderRadius: 18, padding: 24, boxShadow: 'var(--pb-shadow)', display: 'flex', flexDirection: 'column' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                  <h3 style={{ margin: 0, fontFamily: 'var(--pb-font-heading)', color: 'var(--pb-plum)' }}>
                    Pending Supplier Approvals
                  </h3>
                  <Link to="/admin/suppliers" style={{ fontSize: 12, color: 'var(--pb-rose)', fontWeight: 600, textDecoration: 'none' }}>
                    View All →
                  </Link>
                </div>

                {pendingSuppliers.length === 0 ? (
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: '#999', padding: 24 }}>
                    <ShieldCheck size={36} color="#10b981" style={{ marginBottom: 8 }} />
                    <div style={{ fontSize: 13 }}>No pending supplier applications</div>
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    {pendingSuppliers.map(sup => {
                      const busy = busySupplierId === sup.supplier_id;
                      return (
                        <div key={sup.supplier_id} style={{ padding: 12, borderRadius: 12, background: 'var(--pb-tint)', border: '1px solid var(--pb-border)' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <strong style={{ color: 'var(--pb-plum)', fontSize: 14 }}>{sup.supplier_name}</strong>
                            <span style={{ fontSize: 11, color: '#888' }}>{sup.city}</span>
                          </div>
                          <div style={{ fontSize: 12, color: '#666', marginTop: 2 }}>
                            {sup.owner_name} • {Number(sup.monthly_capacity || 0).toLocaleString()} stems/mo
                          </div>
                          <div style={{ fontSize: 11.5, color: '#1d4ed8', fontFamily: 'monospace', marginTop: 4 }}>
                            Ref: {sup.reg_payment_ref || 'Not provided'}
                            {sup.reg_payment_amount ? ` (Rs. ${Number(sup.reg_payment_amount).toLocaleString()})` : ''}
                          </div>
                          <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                            <button
                              disabled={busy}
                              onClick={() => handleSupplierAction(sup, 'APPROVE')}
                              style={{ padding: '4px 10px', borderRadius: 6, border: 'none', background: '#059669', color: '#fff', fontSize: 11.5, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4 }}
                            >
                              <CheckCircle size={12} /> Approve
                            </button>
                            <button
                              disabled={busy}
                              onClick={() => handleSupplierAction(sup, 'DECLINE')}
                              style={{ padding: '4px 10px', borderRadius: 6, border: '1px solid rgba(220,38,38,0.3)', background: '#fff', color: '#dc2626', fontSize: 11.5, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4 }}
                            >
                              <XCircle size={12} /> Decline
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Supplier New Flower Approval Requests */}
            <PendingFlowerApprovals showToast={showToast} />

            {/* Recent Orders Feed */}
            <div style={{ background: 'var(--pb-surface)', border: '1px solid var(--pb-border)', borderRadius: 18, padding: 24, boxShadow: 'var(--pb-shadow)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                <h3 style={{ margin: 0, fontFamily: 'var(--pb-font-heading)', color: 'var(--pb-plum)' }}>
                  Recent Platform Orders
                </h3>
                <span style={{ fontSize: 12, color: '#888', display: 'flex', alignItems: 'center', gap: 5 }}>
                  <Clock size={13} /> Live from database
                </span>
              </div>

              {recentOrders.length === 0 ? (
                <div style={{ color: '#999', padding: 20, textAlign: 'center' }}>No orders recorded yet.</div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 12 }}>
                  {recentOrders.map(ord => (
                    <div key={ord.order_id} style={{ padding: 14, borderRadius: 12, background: 'var(--pb-tint)', border: '1px solid var(--pb-border)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <strong style={{ color: 'var(--pb-plum)' }}>{ord.order_code}</strong>
                        <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 12, background: 'rgba(192,55,107,0.1)', color: 'var(--pb-rose)' }}>
                          {ord.status}
                        </span>
                      </div>
                      <div style={{ fontSize: 13, color: '#555', marginTop: 4 }}>{ord.customer_name}</div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: '#888', marginTop: 6 }}>
                        <span>{formatDate(ord.order_date)}</span>
                        <strong style={{ color: '#059669' }}>Rs. {Math.round(Number(ord.total_amount || 0)).toLocaleString()}</strong>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {/* Add Admin Modal */}
      {showAddAdminModal && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(15,23,42,0.45)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9998,
          padding: 16,
        }}>
          <div style={{ background: '#fff', borderRadius: 18, width: '100%', maxWidth: 420, padding: 28, boxShadow: '0 20px 50px rgba(0,0,0,0.2)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h3 style={{ margin: 0, fontFamily: 'var(--pb-font-heading)', color: 'var(--pb-plum)' }}>Add Administrator</h3>
              <button onClick={() => setShowAddAdminModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#666' }}>
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleCreateAdmin} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <input required placeholder="Full Name" value={newAdmin.name} onChange={e => setNewAdmin(s => ({ ...s, name: e.target.value }))} style={{ padding: '10px 14px', borderRadius: 10, border: '1px solid var(--pb-border)' }} />
              <input required type="email" placeholder="Email Address" value={newAdmin.email} onChange={e => setNewAdmin(s => ({ ...s, email: e.target.value }))} style={{ padding: '10px 14px', borderRadius: 10, border: '1px solid var(--pb-border)' }} />
              <input placeholder="Phone" value={newAdmin.phone} onChange={e => setNewAdmin(s => ({ ...s, phone: e.target.value }))} style={{ padding: '10px 14px', borderRadius: 10, border: '1px solid var(--pb-border)' }} />
              <input required type="password" minLength={6} placeholder="Password (min 6 chars)" value={newAdmin.password} onChange={e => setNewAdmin(s => ({ ...s, password: e.target.value }))} style={{ padding: '10px 14px', borderRadius: 10, border: '1px solid var(--pb-border)' }} />
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 6 }}>
                <Button type="button" variant="outline" onClick={() => setShowAddAdminModal(false)}>Cancel</Button>
                <Button type="submit" variant="primary" disabled={creating} style={{ background: 'var(--pb-rose)', color: '#fff' }}>
                  {creating ? 'Saving…' : 'Create Admin'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
