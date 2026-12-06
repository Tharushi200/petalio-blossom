import React, { useEffect, useMemo, useState } from 'react';
import { RefreshCw, Star, MessageSquare } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import Button from '../../components/common/Button';
import { api } from '../../api';

export default function CustomerReviews() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadReviews = async () => {
    setLoading(true);
    const res = await api.getReviews();
    if (res && res.success && Array.isArray(res.data)) {
      setReviews(res.data);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadReviews();
  }, []);

  const avgRating = useMemo(() => {
    if (reviews.length === 0) return '0.0';
    const sum = reviews.reduce((s, r) => s + Number(r.rating || 0), 0);
    return (sum / reviews.length).toFixed(1);
  }, [reviews]);

  return (
    <div style={{ minHeight: '100vh', background: 'var(--pb-tint)' }}>
      <PageHeader
        title="Customer Reviews & Feedback"
        subtitle="Flower freshness ratings and delivery feedback submitted from the Android app"
        rightContent={
          <Button variant="outline" icon={RefreshCw} onClick={loadReviews} disabled={loading}>
            Refresh
          </Button>
        }
      />

      <div style={{ padding: '24px 36px', maxWidth: 1320, margin: '0 auto' }}>
        <div className="stats-grid" style={{ marginBottom: 24 }}>
          <StatCard title="Total Reviews" value={reviews.length} icon="Users" subtext="Verified order ratings" />
          <StatCard title="Average Rating" value={`${avgRating} / 5.0`} icon="CheckCircle2" subtext="Customer satisfaction" />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: 16 }}>
          {loading ? (
            <div style={{ padding: 24, color: '#888' }}>Loading customer reviews…</div>
          ) : reviews.length === 0 ? (
            <div style={{ background: '#fff', borderRadius: 18, padding: 32, border: '1px solid var(--pb-border)', color: '#888' }}>
              No customer reviews submitted yet.
            </div>
          ) : reviews.map(r => (
            <div key={r.review_id} style={{ background: '#fff', borderRadius: 18, padding: 20, border: '1px solid var(--pb-border)', boxShadow: 'var(--pb-shadow)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <div>
                  <div style={{ fontWeight: 700, color: 'var(--pb-plum)' }}>{r.customer_name || 'Customer'}</div>
                  <div style={{ fontSize: 12, color: '#888' }}>
                    {r.order_code || `ORD-${r.order_id}`} • {r.flower_name}
                  </div>
                </div>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, background: '#fffbeb', color: '#d97706', padding: '4px 10px', borderRadius: 20, fontWeight: 700, fontSize: 13 }}>
                  <Star size={14} fill="#d97706" /> {r.rating}/5
                </div>
              </div>
              <p style={{ margin: '8px 0 10px', fontSize: 13.5, color: '#334155', lineHeight: 1.5, display: 'flex', gap: 8 }}>
                <MessageSquare size={15} color="var(--pb-rose)" style={{ flexShrink: 0, marginTop: 2 }} />
                <span>{r.comment || 'No written comment provided.'}</span>
              </p>
              <div style={{ fontSize: 11.5, color: '#94a3b8' }}>
                {r.review_date ? new Date(r.review_date).toLocaleDateString() : ''}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
