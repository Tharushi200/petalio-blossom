import React, { useEffect, useMemo, useState } from 'react';
import { RefreshCw, Search, Sprout, MapPin, CheckCircle2, Clock } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import Button from '../../components/common/Button';
import { api } from '../../api';

export default function SupplierCapacity() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const loadData = async () => {
    setLoading(true);
    const res = await api.getSupplierCapacity();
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
    if (!q) return rows;
    return rows.filter(r =>
      String(r.supplier_name || '').toLowerCase().includes(q) ||
      String(r.flower_name || '').toLowerCase().includes(q) ||
      String(r.farm_location || '').toLowerCase().includes(q)
    );
  }, [rows, search]);

  const totalDeclared = useMemo(
    () => rows.reduce((s, r) => s + Number(r.supply_capacity || 0), 0),
    [rows]
  );
  const uniqueSuppliers = useMemo(
    () => new Set(rows.map(r => r.supplier_id)).size,
    [rows]
  );

  return (
    <div style={{ minHeight: '100vh', background: 'var(--pb-tint)' }}>
      <PageHeader
        title="Supplier Harvest Capacity"
        subtitle="Real-time declared stem capacities from highland partner nurseries"
        rightContent={
          <Button variant="outline" icon={RefreshCw} onClick={loadData} disabled={loading}>
            {loading ? 'Refreshing…' : 'Refresh'}
          </Button>
        }
      />

      <div style={{ padding: '24px 36px', maxWidth: 1320, margin: '0 auto' }}>
        <div className="stats-grid" style={{ marginBottom: 24 }}>
          <StatCard title="Active Growers" value={uniqueSuppliers} icon="Users" subtext="With declared varieties" />
          <StatCard title="Declared Varieties" value={rows.length} icon="Flower2" subtext="Flower-supplier links" />
          <StatCard title="Total Supply Capacity" value={`${totalDeclared.toLocaleString()} stems`} icon="TrendingUp" subtext="Combined harvest pledge" />
        </div>

        <div style={{ background: '#fff', borderRadius: 18, padding: 24, border: '1px solid var(--pb-border)', boxShadow: 'var(--pb-shadow)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 12 }}>
            <h3 style={{ margin: 0, color: 'var(--pb-plum)', fontFamily: 'var(--pb-font-heading)' }}>
              Declared Farm Capacities
            </h3>
            <div style={{ position: 'relative', minWidth: 260 }}>
              <Search size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#888' }} />
              <input
                type="text"
                placeholder="Search farm, flower, or location…"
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
                  <th style={{ padding: '12px 14px' }}>Supplier</th>
                  <th style={{ padding: '12px 14px' }}>Location</th>
                  <th style={{ padding: '12px 14px' }}>Flower Variety</th>
                  <th style={{ padding: '12px 14px' }}>Declared Capacity</th>
                  <th style={{ padding: '12px 14px' }}>Warehouse Stock</th>
                  <th style={{ padding: '12px 14px' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={6} style={{ padding: 28, textAlign: 'center', color: '#888' }}>Loading supplier capacities…</td></tr>
                ) : filtered.length === 0 ? (
                  <tr><td colSpan={6} style={{ padding: 28, textAlign: 'center', color: '#888' }}>No supplier capacity records found.</td></tr>
                ) : filtered.map(r => (
                  <tr key={r.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '12px 14px', fontWeight: 700, color: 'var(--pb-plum)' }}>
                      {r.supplier_name}
                      <div style={{ fontSize: 11.5, color: '#888', fontWeight: 500 }}>{r.supplier_code}</div>
                    </td>
                    <td style={{ padding: '12px 14px', color: '#555' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                        <MapPin size={13} color="var(--pb-rose)" /> {r.farm_location}
                      </span>
                    </td>
                    <td style={{ padding: '12px 14px' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 600 }}>
                        <Sprout size={14} color="#059669" /> {r.flower_name}
                      </span>
                      <div style={{ fontSize: 11.5, color: '#888' }}>{r.category} • {r.color}</div>
                    </td>
                    <td style={{ padding: '12px 14px', fontWeight: 700, color: '#0284c7' }}>
                      {Number(r.supply_capacity || 0).toLocaleString()} stems
                    </td>
                    <td style={{ padding: '12px 14px', color: '#444' }}>
                      {Number(r.current_warehouse_stock || 0).toLocaleString()} stems
                    </td>
                    <td style={{ padding: '12px 14px' }}>
                      {r.is_approved ? (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '4px 10px', borderRadius: 20, background: '#ecfdf5', color: '#059669', fontSize: 12, fontWeight: 700 }}>
                          <CheckCircle2 size={13} /> Approved
                        </span>
                      ) : (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '4px 10px', borderRadius: 20, background: '#fffbeb', color: '#d97706', fontSize: 12, fontWeight: 700 }}>
                          <Clock size={13} /> Pending
                        </span>
                      )}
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
