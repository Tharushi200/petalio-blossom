import React, { useState, useEffect, useCallback } from 'react';
import {
  Users,
  Award,
  Wallet,
  Star,
  Search,
  MapPin,
  Phone,
  Mail,
  MessageSquare,
  RefreshCw,
  CheckCircle,
  AlertCircle,
  ShoppingBag,
} from 'lucide-react';
import { api } from '../../api';
import PageHeader from '../../components/common/PageHeader';
import Button from '../../components/common/Button';

function formatDate(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-LK', { year: 'numeric', month: 'short', day: 'numeric' });
}

function StarRow({ rating }) {
  const count = Math.min(5, Math.max(0, Number(rating || 0)));
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
      {[1, 2, 3, 4, 5].map(n => (
        <Star
          key={n}
          size={14}
          fill={n <= count ? '#f59e0b' : 'none'}
          color={n <= count ? '#f59e0b' : '#d1d5db'}
        />
      ))}
    </div>
  );
}

export default function CustomerRegistry() {
  const [activeTab, setActiveTab] = useState('customers');
  const [customers, setCustomers] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [search, setSearch] = useState('');
  const [ratingFilter, setRatingFilter] = useState('ALL');
  const [toast, setToast] = useState(null);

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    const [custRes, revRes] = await Promise.all([api.getCustomers(), api.getReviews()]);
    if (custRes.success && Array.isArray(custRes.data)) {
      setCustomers(custRes.data);
    } else {
      showToast(custRes.message || 'Failed to load customers', 'error');
    }
    if (revRes.success && Array.isArray(revRes.data)) {
      setReviews(revRes.data);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleToggleStatus = async (cust) => {
    const nextStatus = String(cust.status).toUpperCase() === 'ACTIVE' ? 'REJECTED' : 'ACTIVE';
    setBusyId(cust.customer_id);
    const res = await api.updateUserStatus(cust.customer_id, nextStatus);
    setBusyId(null);
    if (res.success) {
      setCustomers(prev => prev.map(c => (c.customer_id === cust.customer_id ? { ...c, status: nextStatus } : c)));
      showToast(`${cust.customer_name} updated to ${nextStatus}`);
    } else {
      showToast(res.message || 'Failed to update customer status', 'error');
    }
  };

  const filteredCustomers = customers.filter(c => {
    const term = search.toLowerCase();
    return (
      !term ||
      String(c.customer_name || '').toLowerCase().includes(term) ||
      String(c.email || '').toLowerCase().includes(term) ||
      String(c.city || '').toLowerCase().includes(term) ||
      String(c.contact_number || '').toLowerCase().includes(term)
    );
  });

  const filteredReviews = reviews.filter(r => {
    const ratingNum = Number(r.rating || 0);
    const matchRating =
      ratingFilter === 'ALL' ||
      (ratingFilter === 'LOW' ? ratingNum <= 2 : ratingNum === Number(ratingFilter));
    const term = search.toLowerCase();
    const matchSearch =
      !term ||
      String(r.customer_name || '').toLowerCase().includes(term) ||
      String(r.flower_name || '').toLowerCase().includes(term) ||
      String(r.order_code || '').toLowerCase().includes(term) ||
      String(r.comment || '').toLowerCase().includes(term);
    return matchRating && matchSearch;
  });

  const totalPoints = customers.reduce((s, c) => s + Number(c.redeemed_points || 0), 0);
  const totalWallet = customers.reduce((s, c) => s + Number(c.bonus_wallet || 0), 0);
  const avgRating =
    reviews.length > 0
      ? (reviews.reduce((s, r) => s + Number(r.rating || 0), 0) / reviews.length).toFixed(1)
      : '—';

  return (
    <div style={{ minHeight: '100vh', background: 'var(--pb-tint)', fontFamily: 'var(--pb-font-body)' }}>
      <PageHeader
        title="Customer Registry & Reviews"
        subtitle="Mobile app customer accounts, loyalty points, bonus wallets, and ratings oversight"
        rightContent={
          <Button variant="outline" icon={<RefreshCw size={15} />} onClick={loadData}>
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
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 18, marginBottom: 28 }}>
          <div style={{ background: 'var(--pb-surface)', border: '1px solid var(--pb-border)', borderRadius: 16, padding: '20px 22px', display: 'flex', alignItems: 'center', gap: 14, boxShadow: 'var(--pb-shadow)' }}>
            <div style={{ width: 46, height: 46, borderRadius: 12, background: 'rgba(192,55,107,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Users size={22} color="var(--pb-rose)" />
            </div>
            <div>
              <div style={{ fontSize: 12, color: '#888' }}>Registered Customers</div>
              <div style={{ fontSize: 26, fontWeight: 700, fontFamily: 'var(--pb-font-heading)', color: 'var(--pb-plum)' }}>{customers.length}</div>
            </div>
          </div>
          <div style={{ background: 'var(--pb-surface)', border: '1px solid var(--pb-border)', borderRadius: 16, padding: '20px 22px', display: 'flex', alignItems: 'center', gap: 14, boxShadow: 'var(--pb-shadow)' }}>
            <div style={{ width: 46, height: 46, borderRadius: 12, background: 'rgba(217,119,6,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Award size={22} color="#d97706" />
            </div>
            <div>
              <div style={{ fontSize: 12, color: '#888' }}>Total Loyalty Points</div>
              <div style={{ fontSize: 26, fontWeight: 700, fontFamily: 'var(--pb-font-heading)', color: 'var(--pb-plum)' }}>{totalPoints.toLocaleString()}</div>
            </div>
          </div>
          <div style={{ background: 'var(--pb-surface)', border: '1px solid var(--pb-border)', borderRadius: 16, padding: '20px 22px', display: 'flex', alignItems: 'center', gap: 14, boxShadow: 'var(--pb-shadow)' }}>
            <div style={{ width: 46, height: 46, borderRadius: 12, background: 'rgba(5,150,105,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Wallet size={22} color="#059669" />
            </div>
            <div>
              <div style={{ fontSize: 12, color: '#888' }}>Total Bonus Wallet</div>
              <div style={{ fontSize: 26, fontWeight: 700, fontFamily: 'var(--pb-font-heading)', color: '#059669' }}>Rs. {totalWallet.toLocaleString()}</div>
            </div>
          </div>
          <div style={{ background: 'var(--pb-surface)', border: '1px solid var(--pb-border)', borderRadius: 16, padding: '20px 22px', display: 'flex', alignItems: 'center', gap: 14, boxShadow: 'var(--pb-shadow)' }}>
            <div style={{ width: 46, height: 46, borderRadius: 12, background: 'rgba(245,158,11,0.14)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Star size={22} color="#f59e0b" />
            </div>
            <div>
              <div style={{ fontSize: 12, color: '#888' }}>Reviews ({reviews.length})</div>
              <div style={{ fontSize: 26, fontWeight: 700, fontFamily: 'var(--pb-font-heading)', color: 'var(--pb-plum)' }}>{avgRating} ★</div>
            </div>
          </div>
        </div>

        {/* Tab & Search Bar */}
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
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                onClick={() => setActiveTab('customers')}
                style={{
                  padding: '8px 18px',
                  borderRadius: 10,
                  fontWeight: 700,
                  fontSize: 13,
                  cursor: 'pointer',
                  border: activeTab === 'customers' ? '1.5px solid var(--pb-rose)' : '1.5px solid var(--pb-border)',
                  background: activeTab === 'customers' ? 'var(--pb-rose)' : 'transparent',
                  color: activeTab === 'customers' ? '#fff' : '#666',
                }}
              >
                Customers ({customers.length})
              </button>
              <button
                onClick={() => setActiveTab('reviews')}
                style={{
                  padding: '8px 18px',
                  borderRadius: 10,
                  fontWeight: 700,
                  fontSize: 13,
                  cursor: 'pointer',
                  border: activeTab === 'reviews' ? '1.5px solid var(--pb-rose)' : '1.5px solid var(--pb-border)',
                  background: activeTab === 'reviews' ? 'var(--pb-rose)' : 'transparent',
                  color: activeTab === 'reviews' ? '#fff' : '#666',
                }}
              >
                Reviews & Ratings ({reviews.length})
              </button>
            </div>

            {activeTab === 'reviews' && (
              <div style={{ display: 'flex', gap: 6 }}>
                {[
                  { key: 'ALL', label: 'All' },
                  { key: '5', label: '5 ★' },
                  { key: '4', label: '4 ★' },
                  { key: '3', label: '3 ★' },
                  { key: 'LOW', label: '≤ 2 ★' },
                ].map(r => (
                  <button
                    key={r.key}
                    onClick={() => setRatingFilter(r.key)}
                    style={{
                      padding: '5px 12px',
                      borderRadius: 20,
                      fontSize: 12,
                      fontWeight: ratingFilter === r.key ? 700 : 500,
                      cursor: 'pointer',
                      border: ratingFilter === r.key ? '1px solid var(--pb-plum)' : '1px solid var(--pb-border)',
                      background: ratingFilter === r.key ? 'var(--pb-plum)' : 'transparent',
                      color: ratingFilter === r.key ? '#fff' : '#666',
                    }}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div style={{ position: 'relative' }}>
            <Search size={16} color="#aaa" style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)' }} />
            <input
              type="text"
              placeholder={
                activeTab === 'customers'
                  ? 'Search customers by name, email, city, or phone…'
                  : 'Search reviews by customer, flower, order code, or comment…'
              }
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
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '64px 24px', color: '#888' }}>Loading data…</div>
        ) : activeTab === 'customers' ? (
          filteredCustomers.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '64px 24px', color: '#aaa' }}>No customers found.</div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))', gap: 20 }}>
              {filteredCustomers.map(cust => {
                const isActive = String(cust.status || 'ACTIVE').toUpperCase() === 'ACTIVE';
                const isBusy = busyId === cust.customer_id;
                return (
                  <div
                    key={cust.customer_id}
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
                        <div style={{ fontSize: 17, fontWeight: 700, fontFamily: 'var(--pb-font-heading)', color: 'var(--pb-plum)' }}>
                          {cust.customer_name}
                        </div>
                        <div style={{ fontSize: 12.5, color: '#666', display: 'flex', alignItems: 'center', gap: 6, marginTop: 4 }}>
                          <Mail size={12} color="#999" /> {cust.email}
                        </div>
                        <div style={{ fontSize: 12.5, color: '#666', display: 'flex', alignItems: 'center', gap: 6, marginTop: 2 }}>
                          <Phone size={12} color="#999" /> {cust.contact_number || '—'}
                        </div>
                        <div style={{ fontSize: 12.5, color: '#666', display: 'flex', alignItems: 'center', gap: 6, marginTop: 2 }}>
                          <MapPin size={12} color="var(--pb-rose)" /> {cust.address ? `${cust.address}, ${cust.city}` : cust.city}
                        </div>
                      </div>
                      <span style={{
                        padding: '4px 10px',
                        borderRadius: 20,
                        fontSize: 11,
                        fontWeight: 700,
                        background: isActive ? 'rgba(5,150,105,0.1)' : 'rgba(220,38,38,0.1)',
                        color: isActive ? '#059669' : '#dc2626',
                      }}>
                        {cust.status || 'ACTIVE'}
                      </span>
                    </div>

                    {/* Loyalty, Wallet, Orders */}
                    <div style={{
                      background: 'var(--pb-tint)',
                      border: '1px solid var(--pb-border)',
                      borderRadius: 12,
                      padding: '12px 14px',
                      display: 'grid',
                      gridTemplateColumns: 'repeat(3, 1fr)',
                      gap: 8,
                      fontSize: 12,
                    }}>
                      <div>
                        <div style={{ color: '#888' }}>Loyalty Points</div>
                        <div style={{ fontWeight: 700, color: '#d97706' }}>{Number(cust.redeemed_points || 0).toLocaleString()} pts</div>
                      </div>
                      <div>
                        <div style={{ color: '#888' }}>Bonus Wallet</div>
                        <div style={{ fontWeight: 700, color: '#059669' }}>Rs. {Number(cust.bonus_wallet || 0).toLocaleString()}</div>
                      </div>
                      <div>
                        <div style={{ color: '#888', display: 'flex', alignItems: 'center', gap: 3 }}>
                          <ShoppingBag size={11} /> Orders
                        </div>
                        <div style={{ fontWeight: 700, color: 'var(--pb-plum)' }}>
                          {cust.total_orders || 0} (Rs. {Math.round(Number(cust.total_spent || 0)).toLocaleString()})
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 4 }}>
                      <div style={{ fontSize: 12, color: '#888', display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span>Joined {formatDate(cust.registered_date)}</span>
                        {cust.review_count > 0 && (
                          <span style={{ color: '#d97706', fontWeight: 600 }}>
                            • {cust.avg_rating} ★ ({cust.review_count})
                          </span>
                        )}
                      </div>
                      <button
                        disabled={isBusy}
                        onClick={() => handleToggleStatus(cust)}
                        style={{
                          padding: '5px 12px',
                          borderRadius: 8,
                          fontSize: 12,
                          fontWeight: 600,
                          cursor: isBusy ? 'wait' : 'pointer',
                          border: isActive ? '1px solid rgba(220,38,38,0.35)' : '1px solid rgba(5,150,105,0.35)',
                          background: isActive ? 'rgba(220,38,38,0.06)' : 'rgba(5,150,105,0.06)',
                          color: isActive ? '#dc2626' : '#059669',
                        }}
                      >
                        {isActive ? 'Disable' : 'Activate'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )
        ) : filteredReviews.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '64px 24px', color: '#aaa' }}>
            <MessageSquare size={42} color="#ddd" style={{ marginBottom: 10 }} />
            <div>No customer reviews found.</div>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(380px, 1fr))', gap: 18 }}>
            {filteredReviews.map(rev => (
              <div
                key={rev.review_id}
                style={{
                  background: 'var(--pb-surface)',
                  border: '1px solid var(--pb-border)',
                  borderRadius: 16,
                  padding: '20px 22px',
                  boxShadow: 'var(--pb-shadow)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontWeight: 700, color: 'var(--pb-plum)', fontSize: 15 }}>
                      {rev.customer_name}
                    </div>
                    <div style={{ fontSize: 12, color: '#888' }}>
                      {rev.flower_name} • Order {rev.order_code || `#${rev.order_id}`}
                    </div>
                  </div>
                  <StarRow rating={rev.rating} />
                </div>
                <p style={{ margin: 0, fontSize: 13.5, color: '#374151', lineHeight: 1.5, background: 'var(--pb-tint)', padding: '10px 12px', borderRadius: 10 }}>
                  "{rev.comment}"
                </p>
                <div style={{ fontSize: 11.5, color: '#999', textAlign: 'right' }}>
                  {formatDate(rev.review_date)}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
