import React, { useEffect, useMemo, useState } from 'react';
import { RefreshCw, ArrowDownLeft, ArrowUpRight, Search } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import Button from '../../components/common/Button';
import { api } from '../../api';

export default function StockHistory() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState('ALL');
  const [search, setSearch] = useState('');

  const loadData = async () => {
    setLoading(true);
    const res = await api.getStockHistory();
    if (res && res.success && Array.isArray(res.data)) {
      setRows(res.data);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter(r => {
      if (filterType !== 'ALL' && r.movement_type !== filterType) return false;
      if (!q) return true;
      return (
        String(r.ref_code || '').toLowerCase().includes(q) ||
        String(r.flower_name || '').toLowerCase().includes(q) ||
        String(r.party_name || '').toLowerCase().includes(q)
      );
    });
  }, [rows, filterType, search]);

  const inboundStems = useMemo(
    () => rows.filter(r => r.movement_type === 'INBOUND').reduce((s, r) => s + Number(r.quantity || 0), 0),
    [rows]
  );
  const outboundStems = useMemo(
    () => rows.filter(r => r.movement_type === 'OUTBOUND').reduce((s, r) => s + Number(r.quantity || 0), 0),
    [rows]
  );

  return (
    <div style={{ minHeight: '100vh', background: 'var(--pb-tint)' }}>
      <PageHeader
        title="Stock Movement History"
        subtitle="Ledger of inbound farm procurement batches and outbound wholesale dispatches"
        rightContent={
          <Button variant="outline" icon={RefreshCw} onClick={loadData} disabled={loading}>
            {loading ? 'Refreshing…' : 'Refresh'}
          </Button>
        }
      />

      <div style={{ padding: '24px 36px', maxWidth: 1320, margin: '0 auto' }}>
        <div className="stats-grid" style={{ marginBottom: 24 }}>
          <StatCard title="Total Ledger Entries" value={rows.length} icon="Layers" subtext="Inbound & outbound records" />
          <StatCard title="Inbound Procurement" value={`+${inboundStems.toLocaleString()} stems`} icon="TrendingUp" subtext="From partner farms" />
          <StatCard title="Outbound Sales" value={`-${outboundStems.toLocaleString()} stems`} icon="ShoppingBag" isPositive={false} subtext="Wholesale customer orders" />
        </div>

        <div style={{ background: '#fff', borderRadius: 18, padding: 24, border: '1px solid var(--pb-border)', boxShadow: 'var(--pb-shadow)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 16 }}>
            <div style={{ display: 'flex', gap: 8 }}>
              {['ALL', 'INBOUND', 'OUTBOUND'].map(t => (
                <button
                  key={t}
                  onClick={() => setFilterType(t)}
                  style={{
                    padding: '7px 14px',
                    borderRadius: 10,
                    border: 'none',
                    cursor: 'pointer',
                    fontSize: 12.5,
                    fontWeight: 700,
                    background: filterType === t ? 'var(--pb-plum)' : 'var(--pb-tint)',
                    color: filterType === t ? '#fff' : '#666'
                  }}
                >
                  {t === 'ALL' ? 'All Movements' : t === 'INBOUND' ? 'Inbound (+)' : 'Outbound (-)'}
                </button>
              ))}
            </div>

            <div style={{ position: 'relative', minWidth: 250 }}>
              <Search size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#888' }} />
              <input
                type="text"
                placeholder="Search reference, flower, or party…"
                value={search}
                onChange={e => setSearch(e.target.value)}
                style={{ width: '100%', padding: '8px 12px 8px 34px', borderRadius: 10, border: '1px solid var(--pb-border)', fontSize: 13 }}
              />
            </div>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13.5 }}>
              <thead>
                <tr style={{ background: 'var(--pb-tint)', color: 'var(--pb-plum)', textAlign: 'left' }}>
                  <th style={{ padding: '12px 14px' }}>Reference</th>
                  <th style={{ padding: '12px 14px' }}>Direction</th>
                  <th style={{ padding: '12px 14px' }}>Flower</th>
                  <th style={{ padding: '12px 14px' }}>Quantity</th>
                  <th style={{ padding: '12px 14px' }}>Supplier / Customer</th>
                  <th style={{ padding: '12px 14px' }}>Status</th>
                  <th style={{ padding: '12px 14px' }}>Date</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={7} style={{ padding: 28, textAlign: 'center', color: '#888' }}>Loading stock ledger…</td></tr>
                ) : filtered.length === 0 ? (
                  <tr><td colSpan={7} style={{ padding: 28, textAlign: 'center', color: '#888' }}>No stock movement records found.</td></tr>
                ) : filtered.map((r, idx) => (
                  <tr key={`${r.ref_code}-${idx}`} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '12px 14px', fontWeight: 700, color: 'var(--pb-plum)' }}>{r.ref_code}</td>
                    <td style={{ padding: '12px 14px' }}>
                      {r.movement_type === 'INBOUND' ? (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '4px 10px', borderRadius: 20, background: '#ecfdf5', color: '#059669', fontSize: 12, fontWeight: 700 }}>
                          <ArrowDownLeft size={13} /> INBOUND
                        </span>
                      ) : (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '4px 10px', borderRadius: 20, background: '#fef2f2', color: '#dc2626', fontSize: 12, fontWeight: 700 }}>
                          <ArrowUpRight size={13} /> OUTBOUND
                        </span>
                      )}
                    </td>
                    <td style={{ padding: '12px 14px', fontWeight: 600 }}>{r.flower_name}</td>
                    <td style={{ padding: '12px 14px', fontWeight: 700, color: r.movement_type === 'INBOUND' ? '#059669' : '#dc2626' }}>
                      {r.movement_type === 'INBOUND' ? '+' : '-'}{Number(r.quantity || 0).toLocaleString()} stems
                    </td>
                    <td style={{ padding: '12px 14px', color: '#555' }}>{r.party_name}</td>
                    <td style={{ padding: '12px 14px', fontSize: 12, fontWeight: 700, color: '#64748b' }}>{r.status}</td>
                    <td style={{ padding: '12px 14px', color: '#64748b', fontSize: 12.5 }}>
                      {r.movement_date ? new Date(r.movement_date).toLocaleDateString() : '-'}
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
