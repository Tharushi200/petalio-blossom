import React, { useEffect, useMemo, useState } from 'react';
import { RefreshCw, Sparkles, Package, AlertTriangle, CheckCircle2 } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import Button from '../../components/common/Button';
import { api } from '../../api';

export default function SupplierMatching() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [creatingId, setCreatingId] = useState(null);
  const [onlyShortage, setOnlyShortage] = useState(false);
  const [toast, setToast] = useState('');

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const loadData = async () => {
    setLoading(true);
    const res = await api.getSupplierMatching();
    if (res && res.success && Array.isArray(res.data)) {
      setRows(res.data);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleDispatchPO = async (row) => {
    if (!row.recommended_supplier_id) {
      showToast('No approved supplier matched for this flower.');
      return;
    }
    const qty = Math.max(25, Number(row.shortage || row.target_need || 50));
    setCreatingId(row.flower_id);
    const res = await api.createPurchaseOrder({
      flower_id: row.flower_id,
      flower_name: row.flower_name,
      supplier_id: row.recommended_supplier_id,
      quantity: qty,
      unit_price: row.unit_price,
      season_event: 'Supplier Matching Procurement'
    });
    setCreatingId(null);
    if (res && res.success) {
      showToast(res.message || `Purchase Order #PO-${res.place_order_id} dispatched!`);
    } else {
      showToast(res?.message || 'Failed to create purchase order.');
    }
  };

  const shortageRows = useMemo(() => rows.filter(r => Number(r.shortage || 0) > 0), [rows]);
  const visibleRows = onlyShortage ? shortageRows : rows;

  return (
    <div style={{ minHeight: '100vh', background: 'var(--pb-tint)' }}>
      {toast && (
        <div style={{ position: 'fixed', bottom: 24, right: 24, zIndex: 9999, background: 'var(--pb-plum)', color: '#fff', padding: '12px 18px', borderRadius: 12, fontWeight: 600 }}>
          {toast}
        </div>
      )}

      <PageHeader
        title="Supplier Matching Engine"
        subtitle="Automatically match flower stock shortages & ML demand with approved highland growers"
        rightContent={
          <Button variant="outline" icon={RefreshCw} onClick={loadData} disabled={loading}>
            {loading ? 'Matching…' : 'Refresh Matches'}
          </Button>
        }
      />

      <div style={{ padding: '24px 36px', maxWidth: 1320, margin: '0 auto' }}>
        <div className="stats-grid" style={{ marginBottom: 24 }}>
          <StatCard title="Evaluated Varieties" value={rows.length} icon="Flower2" subtext="Catalogue coverage" />
          <StatCard title="Varieties With Shortage" value={shortageRows.length} icon="AlertTriangle" isPositive={false} subtext="Need farm procurement" />
          <StatCard title="Matched Growers" value={rows.filter(r => r.recommended_supplier_id).length} icon="CheckCircle2" subtext="Ready for PO dispatch" />
        </div>

        <div style={{ background: '#fff', borderRadius: 18, padding: 24, border: '1px solid var(--pb-border)', boxShadow: 'var(--pb-shadow)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h3 style={{ margin: 0, color: 'var(--pb-plum)', fontFamily: 'var(--pb-font-heading)', display: 'flex', alignItems: 'center', gap: 8 }}>
              <Sparkles size={18} color="var(--pb-rose)" /> Recommended Grower Allocations
            </h3>
            <button
              onClick={() => setOnlyShortage(!onlyShortage)}
              style={{
                padding: '7px 14px',
                borderRadius: 10,
                border: 'none',
                cursor: 'pointer',
                fontWeight: 700,
                fontSize: 12.5,
                background: onlyShortage ? 'var(--pb-rose)' : 'var(--pb-tint)',
                color: onlyShortage ? '#fff' : 'var(--pb-plum)'
              }}
            >
              {onlyShortage ? 'Showing Shortages Only' : 'Filter: Shortages Only'}
            </button>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13.5 }}>
              <thead>
                <tr style={{ background: 'var(--pb-tint)', color: 'var(--pb-plum)', textAlign: 'left' }}>
                  <th style={{ padding: '12px 14px' }}>Flower</th>
                  <th style={{ padding: '12px 14px' }}>Current Stock</th>
                  <th style={{ padding: '12px 14px' }}>Target / ML Need</th>
                  <th style={{ padding: '12px 14px' }}>Shortage</th>
                  <th style={{ padding: '12px 14px' }}>Best Matched Supplier</th>
                  <th style={{ padding: '12px 14px', textAlign: 'right' }}>Procurement Action</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={6} style={{ padding: 28, textAlign: 'center', color: '#888' }}>Running supplier matching…</td></tr>
                ) : visibleRows.length === 0 ? (
                  <tr><td colSpan={6} style={{ padding: 28, textAlign: 'center', color: '#888' }}>No matching records found.</td></tr>
                ) : visibleRows.map(r => (
                  <tr key={r.flower_id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '12px 14px', fontWeight: 700, color: 'var(--pb-plum)' }}>
                      {r.flower_name}
                      <div style={{ fontSize: 11.5, color: '#888', fontWeight: 500 }}>{r.category} • {r.color}</div>
                    </td>
                    <td style={{ padding: '12px 14px' }}>{Number(r.current_stock || 0).toLocaleString()} stems</td>
                    <td style={{ padding: '12px 14px', fontWeight: 600 }}>{Number(r.target_need || 0).toLocaleString()} stems</td>
                    <td style={{ padding: '12px 14px' }}>
                      {r.shortage > 0 ? (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#dc2626', fontWeight: 700 }}>
                          <AlertTriangle size={13} /> {Number(r.shortage).toLocaleString()} stems
                        </span>
                      ) : (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#059669', fontWeight: 700 }}>
                          <CheckCircle2 size={13} /> Balanced
                        </span>
                      )}
                    </td>
                    <td style={{ padding: '12px 14px' }}>
                      <div style={{ fontWeight: 600, color: '#1e293b' }}>{r.recommended_supplier_name}</div>
                      <div style={{ fontSize: 11.5, color: '#64748b' }}>{r.farm_location} • Cap: {Number(r.supplier_capacity || 0).toLocaleString()}</div>
                    </td>
                    <td style={{ padding: '12px 14px', textAlign: 'right' }}>
                      <button
                        disabled={creatingId === r.flower_id || !r.recommended_supplier_id}
                        onClick={() => handleDispatchPO(r)}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 6,
                          padding: '6px 12px',
                          borderRadius: 8,
                          border: 'none',
                          background: r.shortage > 0 ? 'var(--pb-rose)' : 'var(--pb-plum)',
                          color: '#fff',
                          fontSize: 12,
                          fontWeight: 600,
                          cursor: 'pointer'
                        }}
                      >
                        <Package size={13} />
                        {creatingId === r.flower_id ? 'Creating…' : 'Create PO'}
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
