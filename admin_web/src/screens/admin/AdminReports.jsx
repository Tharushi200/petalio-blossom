import React, { useState, useEffect, useCallback } from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import {
  Download,
  TrendingUp,
  FileText,
  Users,
  ShoppingBag,
  RefreshCw,
  Flower2,
} from 'lucide-react';
import { api } from '../../api';
import PageHeader from '../../components/common/PageHeader';
import Button from '../../components/common/Button';
import { exportStyledPdfReport } from '../../utils/reportExport';

function formatCurrency(val) {
  const num = Number(val || 0);
  if (num >= 1000000) return `Rs ${(num / 1000000).toFixed(2)}M`;
  return `Rs ${Math.round(num).toLocaleString('en-US')}`;
}

function downloadCsv(filename, headers, rows) {
  const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function AdminReports() {
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadReports = useCallback(async () => {
    setLoading(true);
    const res = await api.getAdminOverview();
    if (res.success && res.data) {
      setOverview(res.data);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  const finance = overview?.finance || {};
  const users = overview?.users || {};
  const suppliers = overview?.suppliers || {};
  const orders = overview?.orders || {};
  const monthlySeries = overview?.monthlySeries || [];
  const topSuppliers = overview?.topSuppliers || [];
  const recentOrders = overview?.recentOrders || [];

  const netProfit =
    Number(finance.total_paid_revenue || 0) -
    Number(finance.total_expenses || 0) -
    Number(finance.total_supplier_payouts || 0);

  const handleExportFinancial = () => {
    downloadCsv(
      'petalio-financial-summary.csv',
      ['Metric', 'Amount (LKR)'],
      [
        ['Total Invoiced Revenue', Number(finance.total_invoiced || 0)],
        ['Total Paid Revenue', Number(finance.total_paid_revenue || 0)],
        ['Total Supplier Payouts', Number(finance.total_supplier_payouts || 0)],
        ['Total Operational Expenses', Number(finance.total_expenses || 0)],
        ['Net Balance', netProfit],
      ]
    );
  };

  const handleExportSuppliers = () => {
    downloadCsv(
      'petalio-supplier-performance.csv',
      ['Supplier ID', 'Farm Name', 'City', 'Monthly Capacity', 'Varieties', 'Total Payout (LKR)', 'Approved'],
      topSuppliers.map(s => [
        s.supplier_id,
        `"${String(s.supplier_name || '').replace(/"/g, '""')}"`,
        `"${String(s.city || '').replace(/"/g, '""')}"`,
        s.monthly_capacity || 0,
        s.variety_count || 0,
        Number(s.total_payout || 0),
        s.is_approved ? 'YES' : 'NO',
      ])
    );
  };

  const handleExportMonthly = () => {
    downloadCsv(
      'petalio-monthly-revenue.csv',
      ['Month', 'Orders', 'Revenue (LKR)'],
      monthlySeries.map(m => [`"${m.month_label}"`, m.orders || 0, m.revenue || 0])
    );
  };

  const handleExportFinancialPdf = () => {
    exportStyledPdfReport({
      filename: 'petalio-admin-financial-summary.pdf',
      title: 'Financial Summary Report',
      subtitle: 'Invoiced revenue, paid settlements, supplier payouts, and net balance',
      category: 'Admin Finance Audit',
      preparedBy: 'Petalio System Admin',
      summaryCards: [
        { label: 'Invoiced Revenue', value: formatCurrency(finance.total_invoiced) },
        { label: 'Paid Revenue', value: formatCurrency(finance.total_paid_revenue) },
        { label: 'Supplier Payouts', value: formatCurrency(finance.total_supplier_payouts) },
        { label: 'Net Balance', value: formatCurrency(netProfit) }
      ],
      sections: [
        {
          heading: 'Financial Reconciliation',
          headers: ['Metric', 'Amount (LKR)'],
          rows: [
            ['Total Invoiced Revenue', `Rs. ${Math.round(Number(finance.total_invoiced || 0)).toLocaleString('en-US')}`],
            ['Total Paid Revenue', `Rs. ${Math.round(Number(finance.total_paid_revenue || 0)).toLocaleString('en-US')}`],
            ['Total Supplier Payouts', `Rs. ${Math.round(Number(finance.total_supplier_payouts || 0)).toLocaleString('en-US')}`],
            ['Total Operational Expenses', `Rs. ${Math.round(Number(finance.total_expenses || 0)).toLocaleString('en-US')}`],
            ['Net Balance', `Rs. ${Math.round(netProfit).toLocaleString('en-US')}`]
          ]
        }
      ]
    });
  };

  const handleExportSuppliersPdf = () => {
    exportStyledPdfReport({
      filename: 'petalio-admin-supplier-performance.pdf',
      title: 'Supplier Performance Report',
      subtitle: 'Grower capacities, declared varieties, approval status, and total payouts',
      category: 'Admin Supplier Audit',
      preparedBy: 'Petalio System Admin',
      summaryCards: [
        { label: 'Total Suppliers', value: `${suppliers.total_suppliers ?? topSuppliers.length}` },
        { label: 'Approved Farms', value: `${suppliers.approved_suppliers ?? topSuppliers.filter(s => s.is_approved).length}` },
        { label: 'Total Payouts', value: formatCurrency(finance.total_supplier_payouts) }
      ],
      sections: [
        {
          heading: 'Supplier Network Breakdown',
          headers: ['Supplier ID', 'Farm Name', 'City', 'Monthly Capacity', 'Varieties', 'Total Payout (LKR)', 'Approved'],
          rows: topSuppliers.map(s => [
            s.supplier_id,
            s.supplier_name || 'Partner Farm',
            s.city || 'Sri Lanka',
            Number(s.monthly_capacity || 0).toLocaleString('en-US'),
            s.variety_count || 0,
            `Rs. ${Math.round(Number(s.total_payout || 0)).toLocaleString('en-US')}`,
            s.is_approved ? 'YES' : 'NO'
          ])
        }
      ]
    });
  };

  const handleExportMonthlyPdf = () => {
    exportStyledPdfReport({
      filename: 'petalio-admin-monthly-revenue.pdf',
      title: 'Monthly Orders & Revenue Report',
      subtitle: 'Month-by-month order volume and invoiced revenue breakdown',
      category: 'Admin Revenue Analytics',
      preparedBy: 'Petalio System Admin',
      summaryCards: [
        { label: 'Total Orders', value: `${orders.total_orders ?? 0}` },
        { label: 'Active Users', value: `${users.total_users ?? 0}` },
        { label: 'Paid Revenue', value: formatCurrency(finance.total_paid_revenue) }
      ],
      sections: [
        {
          heading: 'Monthly Revenue Trend',
          headers: ['Month', 'Orders', 'Revenue (LKR)'],
          rows: monthlySeries.map(m => [
            m.month_label || 'Month',
            m.orders || 0,
            `Rs. ${Math.round(Number(m.revenue || 0)).toLocaleString('en-US')}`
          ])
        }
      ]
    });
  };

  return (
    <div style={{ minHeight: '100vh', background: 'var(--pb-tint)', fontFamily: 'var(--pb-font-body)' }}>
      <PageHeader
        title="Admin Reports & Analytics"
        subtitle="Live financial, supplier, and platform reports generated from database records"
        rightContent={
          <Button variant="outline" icon={<RefreshCw size={15} />} onClick={loadReports}>
            Refresh
          </Button>
        }
      />

      <div style={{ padding: '28px 36px', maxWidth: 1320, margin: '0 auto' }}>
        {loading && !overview ? (
          <div style={{ textAlign: 'center', padding: '80px 24px', color: '#888' }}>
            Loading live report data…
          </div>
        ) : (
          <>
            {/* KPI Row */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 18, marginBottom: 28 }}>
              <div style={{ background: 'var(--pb-surface)', border: '1px solid var(--pb-border)', borderRadius: 16, padding: '20px 22px', boxShadow: 'var(--pb-shadow)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                  <span style={{ fontSize: 12.5, color: '#888' }}>Paid Revenue</span>
                  <TrendingUp size={18} color="var(--pb-rose)" />
                </div>
                <div style={{ fontSize: 24, fontWeight: 700, fontFamily: 'var(--pb-font-heading)', color: 'var(--pb-plum)' }}>
                  {formatCurrency(finance.total_paid_revenue)}
                </div>
                <div style={{ fontSize: 12, color: '#666', marginTop: 4 }}>
                  Invoiced: {formatCurrency(finance.total_invoiced)}
                </div>
              </div>

              <div style={{ background: 'var(--pb-surface)', border: '1px solid var(--pb-border)', borderRadius: 16, padding: '20px 22px', boxShadow: 'var(--pb-shadow)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                  <span style={{ fontSize: 12.5, color: '#888' }}>Payouts & Expenses</span>
                  <FileText size={18} color="#d97706" />
                </div>
                <div style={{ fontSize: 24, fontWeight: 700, fontFamily: 'var(--pb-font-heading)', color: 'var(--pb-plum)' }}>
                  {formatCurrency(Number(finance.total_supplier_payouts || 0) + Number(finance.total_expenses || 0))}
                </div>
                <div style={{ fontSize: 12, color: '#666', marginTop: 4 }}>
                  Payouts: {formatCurrency(finance.total_supplier_payouts)}
                </div>
              </div>

              <div style={{ background: 'var(--pb-surface)', border: '1px solid var(--pb-border)', borderRadius: 16, padding: '20px 22px', boxShadow: 'var(--pb-shadow)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                  <span style={{ fontSize: 12.5, color: '#888' }}>Total Orders</span>
                  <ShoppingBag size={18} color="#059669" />
                </div>
                <div style={{ fontSize: 24, fontWeight: 700, fontFamily: 'var(--pb-font-heading)', color: 'var(--pb-plum)' }}>
                  {Number(orders.total_orders || 0).toLocaleString()}
                </div>
                <div style={{ fontSize: 12, color: '#059669', marginTop: 4 }}>
                  Delivered: {orders.delivered_orders || 0} • Pending: {orders.pending_orders || 0}
                </div>
              </div>

              <div style={{ background: 'var(--pb-surface)', border: '1px solid var(--pb-border)', borderRadius: 16, padding: '20px 22px', boxShadow: 'var(--pb-shadow)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                  <span style={{ fontSize: 12.5, color: '#888' }}>Users & Growers</span>
                  <Users size={18} color="#7c3aed" />
                </div>
                <div style={{ fontSize: 24, fontWeight: 700, fontFamily: 'var(--pb-font-heading)', color: 'var(--pb-plum)' }}>
                  {users.total_users || 0} Users
                </div>
                <div style={{ fontSize: 12, color: '#666', marginTop: 4 }}>
                  {suppliers.approved_suppliers || 0} Approved Growers
                </div>
              </div>
            </div>

            {/* Revenue Trend Chart */}
            <div style={{ background: 'var(--pb-surface)', border: '1px solid var(--pb-border)', borderRadius: 18, padding: 24, boxShadow: 'var(--pb-shadow)', marginBottom: 26 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <div>
                  <h3 style={{ margin: 0, fontFamily: 'var(--pb-font-heading)', color: 'var(--pb-plum)' }}>
                    Monthly Revenue Trend
                  </h3>
                  <span style={{ fontSize: 12, color: '#888' }}>Live from MySQL `orders` & `invoices`</span>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <Button variant="outline" icon={<Download size={14} />} onClick={handleExportMonthly}>
                    Export CSV
                  </Button>
                  <Button variant="primary" icon={<Download size={14} />} onClick={handleExportMonthlyPdf} style={{ background: 'var(--pb-rose)', color: '#fff' }}>
                    Download PDF
                  </Button>
                </div>
              </div>
              {monthlySeries.length === 0 ? (
                <div style={{ height: 240, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#999' }}>
                  No monthly invoice data available yet.
                </div>
              ) : (
                <div style={{ width: '100%', height: 240 }}>
                  <ResponsiveContainer>
                    <AreaChart data={monthlySeries}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                      <XAxis dataKey="month_label" tick={{ fontSize: 12, fill: '#64748b' }} />
                      <YAxis tick={{ fontSize: 12, fill: '#64748b' }} />
                      <Tooltip />
                      <Area type="monotone" dataKey="revenue" stroke="#c0376b" fill="rgba(192,55,107,0.16)" strokeWidth={2.5} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            {/* Downloadable Live Reports */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 20, marginBottom: 26 }}>
              <div style={{ background: 'var(--pb-surface)', border: '1px solid var(--pb-border)', borderRadius: 16, padding: 22, boxShadow: 'var(--pb-shadow)' }}>
                <h4 style={{ margin: '0 0 6px', fontFamily: 'var(--pb-font-heading)', color: 'var(--pb-plum)' }}>Financial Summary</h4>
                <p style={{ margin: '0 0 16px', fontSize: 13, color: '#666' }}>
                  Invoiced, paid revenue, supplier payouts, and expenses from the database.
                </p>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <Button variant="primary" icon={<Download size={14} />} onClick={handleExportFinancialPdf} style={{ background: 'var(--pb-rose)', color: '#fff' }}>
                    Download PDF
                  </Button>
                  <Button variant="outline" icon={<Download size={14} />} onClick={handleExportFinancial}>
                    CSV
                  </Button>
                </div>
              </div>

              <div style={{ background: 'var(--pb-surface)', border: '1px solid var(--pb-border)', borderRadius: 16, padding: 22, boxShadow: 'var(--pb-shadow)' }}>
                <h4 style={{ margin: '0 0 6px', fontFamily: 'var(--pb-font-heading)', color: 'var(--pb-plum)' }}>Supplier Performance</h4>
                <p style={{ margin: '0 0 16px', fontSize: 13, color: '#666' }}>
                  Grower capacities, declared varieties, approval status, and total payouts.
                </p>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <Button variant="primary" icon={<Download size={14} />} onClick={handleExportSuppliersPdf} style={{ background: 'var(--pb-rose)', color: '#fff' }}>
                    Download PDF
                  </Button>
                  <Button variant="outline" icon={<Download size={14} />} onClick={handleExportSuppliers}>
                    CSV
                  </Button>
                </div>
              </div>

              <div style={{ background: 'var(--pb-surface)', border: '1px solid var(--pb-border)', borderRadius: 16, padding: 22, boxShadow: 'var(--pb-shadow)' }}>
                <h4 style={{ margin: '0 0 6px', fontFamily: 'var(--pb-font-heading)', color: 'var(--pb-plum)' }}>Monthly Orders & Sales</h4>
                <p style={{ margin: '0 0 16px', fontSize: 13, color: '#666' }}>
                  Month-by-month order volume and invoiced revenue breakdown.
                </p>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <Button variant="primary" icon={<Download size={14} />} onClick={handleExportMonthlyPdf} style={{ background: 'var(--pb-rose)', color: '#fff' }}>
                    Download PDF
                  </Button>
                  <Button variant="outline" icon={<Download size={14} />} onClick={handleExportMonthly}>
                    CSV
                  </Button>
                </div>
              </div>
            </div>

            {/* Top Suppliers Table */}
            <div style={{ background: 'var(--pb-surface)', border: '1px solid var(--pb-border)', borderRadius: 18, padding: 24, boxShadow: 'var(--pb-shadow)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
                <Flower2 size={18} color="var(--pb-rose)" />
                <h3 style={{ margin: 0, fontFamily: 'var(--pb-font-heading)', color: 'var(--pb-plum)' }}>
                  Supplier Network Breakdown
                </h3>
              </div>
              {topSuppliers.length === 0 ? (
                <div style={{ color: '#999', padding: 20 }}>No suppliers found in database.</div>
              ) : (
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13.5 }}>
                    <thead>
                      <tr style={{ borderBottom: '1px solid var(--pb-border)', textAlign: 'left', color: '#888' }}>
                        <th style={{ padding: '10px 8px' }}>Farm Name</th>
                        <th style={{ padding: '10px 8px' }}>City</th>
                        <th style={{ padding: '10px 8px' }}>Monthly Capacity</th>
                        <th style={{ padding: '10px 8px' }}>Varieties</th>
                        <th style={{ padding: '10px 8px' }}>Total Payout</th>
                        <th style={{ padding: '10px 8px' }}>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {topSuppliers.map(sup => (
                        <tr key={sup.supplier_id} style={{ borderBottom: '1px solid var(--pb-border)' }}>
                          <td style={{ padding: '12px 8px', fontWeight: 600, color: 'var(--pb-plum)' }}>{sup.supplier_name}</td>
                          <td style={{ padding: '12px 8px', color: '#666' }}>{sup.city}</td>
                          <td style={{ padding: '12px 8px' }}>{Number(sup.monthly_capacity || 0).toLocaleString()} stems</td>
                          <td style={{ padding: '12px 8px' }}>{sup.variety_count || 0}</td>
                          <td style={{ padding: '12px 8px', fontWeight: 600, color: '#059669' }}>Rs. {Math.round(Number(sup.total_payout || 0)).toLocaleString()}</td>
                          <td style={{ padding: '12px 8px' }}>
                            <span style={{
                              padding: '3px 10px',
                              borderRadius: 12,
                              fontSize: 11.5,
                              fontWeight: 700,
                              background: sup.is_approved ? 'rgba(5,150,105,0.1)' : 'rgba(217,119,6,0.12)',
                              color: sup.is_approved ? '#059669' : '#d97706',
                            }}>
                              {sup.is_approved ? 'APPROVED' : 'PENDING'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              {recentOrders.length > 0 && (
                <div style={{ marginTop: 12, fontSize: 12, color: '#888' }}>
                  Showing {topSuppliers.length} suppliers and {recentOrders.length} recent orders from live database.
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
