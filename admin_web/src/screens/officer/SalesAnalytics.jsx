import React, { useEffect, useMemo, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts';
import { RefreshCw } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import Button from '../../components/common/Button';
import { api } from '../../api';

export default function SalesAnalytics() {
  const [data, setData] = useState({ byCategory: [], byMonth: [], topFlowers: [] });
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    const res = await api.getSalesAnalytics();
    if (res && res.success && res.data) {
      setData(res.data);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  const totalRevenue = useMemo(
    () => (data.byCategory || []).reduce((s, c) => s + Number(c.revenue || 0), 0),
    [data]
  );
  const totalStems = useMemo(
    () => (data.byCategory || []).reduce((s, c) => s + Number(c.stems_sold || 0), 0),
    [data]
  );

  return (
    <div style={{ minHeight: '100vh', background: 'var(--pb-tint)' }}>
      <PageHeader
        title="Sales Analytics"
        subtitle="Wholesale floral revenue breakdown by variety, category, and monthly cycle"
        rightContent={
          <Button variant="outline" icon={RefreshCw} onClick={loadData} disabled={loading}>
            {loading ? 'Loading…' : 'Refresh'}
          </Button>
        }
      />

      <div style={{ padding: '24px 36px', maxWidth: 1320, margin: '0 auto' }}>
        <div className="stats-grid" style={{ marginBottom: 24 }}>
          <StatCard title="Total Sales Revenue" value={`Rs. ${totalRevenue.toLocaleString()}`} icon="TrendingUp" subtext="Non-cancelled orders" />
          <StatCard title="Total Stems Sold" value={totalStems.toLocaleString()} icon="Flower2" subtext="Across all categories" />
          <StatCard title="Top Categories" value={(data.byCategory || []).length} icon="Layers" subtext="Active flower segments" />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 24 }}>
          <div style={{ background: '#fff', borderRadius: 18, padding: 22, border: '1px solid var(--pb-border)', boxShadow: 'var(--pb-shadow)' }}>
            <h3 style={{ margin: '0 0 16px', color: 'var(--pb-plum)', fontFamily: 'var(--pb-font-heading)' }}>Revenue by Category</h3>
            <div style={{ width: '100%', height: 260 }}>
              <ResponsiveContainer>
                <BarChart data={data.byCategory || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="category" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="revenue" fill="#c0376b" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div style={{ background: '#fff', borderRadius: 18, padding: 22, border: '1px solid var(--pb-border)', boxShadow: 'var(--pb-shadow)' }}>
            <h3 style={{ margin: '0 0 16px', color: 'var(--pb-plum)', fontFamily: 'var(--pb-font-heading)' }}>Monthly Revenue Trend</h3>
            <div style={{ width: '100%', height: 260 }}>
              <ResponsiveContainer>
                <AreaChart data={data.byMonth || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="month_label" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Area type="monotone" dataKey="revenue" stroke="#5b1647" fill="rgba(91,22,71,0.16)" strokeWidth={2.5} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div style={{ background: '#fff', borderRadius: 18, padding: 24, border: '1px solid var(--pb-border)', boxShadow: 'var(--pb-shadow)' }}>
          <h3 style={{ margin: '0 0 14px', color: 'var(--pb-plum)', fontFamily: 'var(--pb-font-heading)' }}>Top Performing Flowers</h3>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13.5 }}>
            <thead>
              <tr style={{ background: 'var(--pb-tint)', color: 'var(--pb-plum)', textAlign: 'left' }}>
                <th style={{ padding: '12px 14px' }}>Flower</th>
                <th style={{ padding: '12px 14px' }}>Category</th>
                <th style={{ padding: '12px 14px' }}>Stems Sold</th>
                <th style={{ padding: '12px 14px' }}>Total Revenue</th>
              </tr>
            </thead>
            <tbody>
              {(data.topFlowers || []).length === 0 ? (
                <tr><td colSpan={4} style={{ padding: 24, textAlign: 'center', color: '#888' }}>No sales records yet.</td></tr>
              ) : (data.topFlowers || []).map(f => (
                <tr key={f.flower_id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                  <td style={{ padding: '12px 14px', fontWeight: 700, color: 'var(--pb-plum)' }}>{f.flower_name}</td>
                  <td style={{ padding: '12px 14px', color: '#64748b' }}>{f.category}</td>
                  <td style={{ padding: '12px 14px', fontWeight: 600 }}>{Number(f.total_qty || 0).toLocaleString()}</td>
                  <td style={{ padding: '12px 14px', fontWeight: 700, color: 'var(--pb-rose)' }}>
                    Rs. {Number(f.total_revenue || 0).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
