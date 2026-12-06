import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  AreaChart,
  Area,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts';
import {
  ShoppingBag,
  Flower2,
  AlertTriangle,
  TrendingUp,
  Truck,
  Sparkles,
  Download,
  Plus
} from 'lucide-react';
import { api } from '../../api';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import Button from '../../components/common/Button';
import ConfirmDialog from '../../components/common/ConfirmDialog';

const PIE_COLORS = ['#C0376B', '#4D365E', '#D98DA6', '#D97706', '#059669', '#0284C7', '#7C3AED'];

function formatDate(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return String(dateStr);
  return d.toISOString().split('T')[0];
}

function formatRevenueShort(val) {
  const num = Number(val || 0);
  if (num >= 1000000) return `Rs ${(num / 1000000).toFixed(2)}M`;
  return `Rs ${Math.round(num).toLocaleString('en-US')}`;
}

export default function OfficerDashboard() {
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [deliveries, setDeliveries] = useState([]);
  const [lowStockList, setLowStockList] = useState([]);
  const [inventoryItems, setInventoryItems] = useState([]);
  const [monthlySeries, setMonthlySeries] = useState([]);
  const [totalRevenue, setTotalRevenue] = useState(0);
  const [selectedLowStock, setSelectedLowStock] = useState(null);
  const [selectedOrderForAction, setSelectedOrderForAction] = useState(null);
  const [toastMessage, setToastMessage] = useState(null);
  const [activeTab, setActiveTab] = useState('orders'); // 'orders' | 'deliveries'

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const loadDashboardData = useCallback(async () => {
    const [ordRes, invRes, delRes, ovRes] = await Promise.all([
      api.getOrders(),
      api.getInventory(),
      api.getDeliveries(),
      api.getAdminOverview()
    ]);

    const rawOrders = Array.isArray(ordRes?.orders)
      ? ordRes.orders
      : (Array.isArray(ordRes?.data) ? ordRes.data : []);
    const mappedOrders = rawOrders.map((o) => {
      const itemsList = Array.isArray(o.items) ? o.items : [];
      const totalQty = itemsList.reduce((sum, it) => sum + Number(it.quantity || 0), 0) || Number(o.total_quantity || o.quantity || 0);
      const flowerSummary = itemsList.length > 0
        ? itemsList.map((it) => it.flower_name || it.name).filter(Boolean).join(', ')
        : (o.flower_name || o.items_summary || 'Cut Flowers');
      const rawAmt = Number(o.total_amount || 0);
      return {
        orderId: o.order_id,
        id: o.order_code || `ORD-${o.order_id}`,
        customer: o.customer_name || 'Customer',
        flower: flowerSummary,
        quantity: `${totalQty.toLocaleString()} stems`,
        rawQuantity: totalQty,
        amount: `Rs ${Math.round(rawAmt).toLocaleString()}`,
        rawAmount: rawAmt,
        deliveryDate: formatDate(o.order_date),
        status: String(o.status || 'PENDING').toUpperCase()
      };
    });
    setOrders(mappedOrders);

    const rawInv = Array.isArray(invRes?.inventory)
      ? invRes.inventory
      : (Array.isArray(invRes?.data) ? invRes.data : []);
    setInventoryItems(rawInv);

    const lowItems = rawInv
      .filter((item) => {
        const stock = Number(item.stock_quantity ?? item.stock ?? 0);
        const threshold = Number(item.reorder_level ?? 50);
        return stock <= threshold || stock < 50;
      })
      .map((item) => {
        const stock = Number(item.stock_quantity ?? item.stock ?? 0);
        const threshold = Number(item.reorder_level ?? 50);
        const deficit = Math.max(50, threshold * 2 - stock);
        return {
          id: item.inventory_id || item.flower_id,
          flowerId: item.flower_id,
          flower: item.flower_name || item.name || 'Flower',
          currentStock: stock,
          currentStems: stock,
          reorderThreshold: threshold,
          minThreshold: threshold,
          deficit,
          preferredSupplier: item.supplier_name || 'Partner Farm'
        };
      });
    setLowStockList(lowItems);

    const rawDel = Array.isArray(delRes?.deliveries)
      ? delRes.deliveries
      : (Array.isArray(delRes?.data) ? delRes.data : []);
    const mappedDel = rawDel.map((d) => ({
      id: d.delivery_id || d.order_id,
      client: d.customer_name || d.order_code || `Order #${d.order_id}`,
      destination: d.destination_address || d.delivery_city || 'Colombo',
      driver: d.driver_name || 'Assigned Fleet',
      eta: formatDate(d.delivery_date || d.created_at),
      status: String(d.status || 'SCHEDULED').toUpperCase()
    }));
    setDeliveries(mappedDel);

    if (ovRes?.success && ovRes?.data) {
      const fin = ovRes.data.finance || {};
      setTotalRevenue(Number(fin.total_invoiced || fin.total_paid_revenue || 0));
      const mSeries = (ovRes.data.monthlySeries || []).map((m) => {
        const salesM = Number((Number(m.revenue || 0) / 1000000).toFixed(2));
        return {
          month: m.month_label,
          sales: salesM,
          target: Number((salesM * 0.9 || 0.1).toFixed(2))
        };
      });
      setMonthlySeries(mSeries);
    }
  }, []);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  const totalStockCount = useMemo(
    () => inventoryItems.reduce((sum, item) => sum + Number(item.stock_quantity ?? item.stock ?? 0), 0),
    [inventoryItems]
  );

  const inventoryDistribution = useMemo(() => {
    const map = new Map();
    inventoryItems.forEach((item) => {
      const cat = item.category || item.flower_name || item.name || 'Other';
      const qty = Number(item.stock_quantity ?? item.stock ?? 0);
      map.set(cat, (map.get(cat) || 0) + qty);
    });
    return Array.from(map.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([name, value], idx) => ({
        name,
        value,
        color: PIE_COLORS[idx % PIE_COLORS.length]
      }));
  }, [inventoryItems]);

  const statsData = useMemo(() => [
    {
      id: 'total_orders',
      title: 'Total Orders',
      value: orders.length.toLocaleString(),
      change: `${orders.filter((o) => o.status === 'PENDING').length} pending`,
      isPositive: true,
      subtext: 'Live in system',
      icon: ShoppingBag
    },
    {
      id: 'available_stock',
      title: 'Available Flower Stock',
      value: totalStockCount.toLocaleString(),
      change: 'In Warehouse',
      isPositive: true,
      subtext: 'Fresh stems',
      icon: Flower2
    },
    {
      id: 'low_stock',
      title: 'Low Stock Items',
      value: `${lowStockList.length} Varieties`,
      change: lowStockList.length > 0 ? 'Action Required' : 'Healthy',
      isPositive: lowStockList.length === 0,
      subtext: 'Below threshold',
      icon: AlertTriangle
    },
    {
      id: 'total_sales',
      title: 'Total Revenue',
      value: formatRevenueShort(totalRevenue),
      change: 'Invoiced',
      isPositive: true,
      subtext: 'From MySQL invoices',
      icon: TrendingUp
    }
  ], [orders, totalStockCount, lowStockList.length, totalRevenue]);

  const handleOrderStock = (item) => {
    setSelectedLowStock(item);
  };

  const handleConfirmOrder = async () => {
    if (!selectedLowStock) return;
    const newStock = Number(selectedLowStock.currentStock || 0) + Number(selectedLowStock.deficit || 0);
    const res = await api.updateInventory(selectedLowStock.flowerId, newStock, selectedLowStock.reorderThreshold);
    if (res?.success) {
      showToast(`Restocked ${selectedLowStock.flower} (+${selectedLowStock.deficit} stems) from ${selectedLowStock.preferredSupplier}.`);
      setSelectedLowStock(null);
      loadDashboardData();
    } else {
      showToast(res?.message || 'Failed to restock item.');
      setSelectedLowStock(null);
    }
  };

  const handleDispatchOrder = (order) => {
    setSelectedOrderForAction(order);
  };

  const handleExportReport = () => {
    try {
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });

      const today = new Date().toISOString().split('T')[0];
      const formattedDate = new Date().toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });

      doc.setFillColor(77, 54, 94);
      doc.rect(0, 0, 210, 28, 'F');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(18);
      doc.setTextColor(255, 255, 255);
      doc.text('PETALIO BLOSSOM', 14, 12);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(217, 141, 166);
      doc.text('Commercial Floriculture Farm Management System', 14, 18);
      doc.setTextColor(240, 240, 240);
      doc.text('Executive Operations & Sales Report', 14, 23);

      doc.setFontSize(8);
      doc.setTextColor(230, 230, 230);
      doc.text(`Generated: ${formattedDate}`, 196, 12, { align: 'right' });
      doc.text('Portal: Commercial Operations', 196, 17, { align: 'right' });
      doc.text('Officer: Anuki Perera', 196, 22, { align: 'right' });

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.setTextColor(77, 54, 94);
      doc.text('1. Operations KPI Summary', 14, 38);

      const kpiData = statsData.map((stat) => [
        stat.title,
        stat.value,
        `${stat.change} (${stat.subtext})`
      ]);

      autoTable(doc, {
        startY: 42,
        head: [['Performance Metric', 'Current Value', 'Benchmark / Trend']],
        body: kpiData,
        theme: 'grid',
        headStyles: { fillColor: [118, 81, 143], textColor: 255, fontStyle: 'bold' },
        styles: { fontSize: 8.5, cellPadding: 2.5 },
        alternateRowStyles: { fillColor: [250, 245, 248] },
        margin: { left: 14, right: 14 }
      });

      const currentYAfterKpi = (doc.lastAutoTable?.finalY || 80) + 10;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.setTextColor(77, 54, 94);
      doc.text('2. Recent Commercial Orders', 14, currentYAfterKpi);

      const ordersData = orders.slice(0, 15).map((o) => [
        o.id,
        o.customer,
        o.flower,
        o.quantity,
        o.amount,
        o.status
      ]);

      autoTable(doc, {
        startY: currentYAfterKpi + 4,
        head: [['Order Ref', 'Billed Client', 'Flower Variety', 'Quantity', 'Amount', 'Fulfillment Status']],
        body: ordersData,
        theme: 'grid',
        headStyles: { fillColor: [77, 54, 94], textColor: 255, fontStyle: 'bold' },
        styles: { fontSize: 8, cellPadding: 2.5 },
        alternateRowStyles: { fillColor: [250, 245, 248] },
        margin: { left: 14, right: 14 }
      });

      const currentYAfterOrders = (doc.lastAutoTable?.finalY || 150) + 10;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.setTextColor(77, 54, 94);
      doc.text('3. Warehouse Low Stock Alerts & Procurement Queue', 14, currentYAfterOrders);

      const stockData = lowStockList.map((s) => [
        s.flower,
        `${s.currentStock} stems`,
        `${s.reorderThreshold} stems`,
        `-${s.deficit} stems`,
        s.preferredSupplier
      ]);

      autoTable(doc, {
        startY: currentYAfterOrders + 4,
        head: [['Flower Variety', 'Current Stock', 'Safety Threshold', 'Deficit', 'Allocated Highland Grower']],
        body: stockData,
        theme: 'grid',
        headStyles: { fillColor: [180, 83, 9], textColor: 255, fontStyle: 'bold' },
        styles: { fontSize: 8, cellPadding: 2.5 },
        alternateRowStyles: { fillColor: [255, 251, 235] },
        margin: { left: 14, right: 14 }
      });

      const pageCount = doc.internal.getNumberOfPages();
      for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.5);
        doc.setTextColor(140, 140, 140);
        doc.text(
          'Petalio Blossom Floriculture LK | Nuwara Eliya & Colombo Operations | Confidential Internal Report',
          14,
          290
        );
        doc.text(`Page ${i} of ${pageCount}`, 196, 290, { align: 'right' });
      }

      doc.save(`Petalio_Operations_Report_${today}.pdf`);
      showToast('Operations Report downloaded as PDF successfully.');
    } catch (err) {
      console.error('PDF generation error:', err);
      showToast('Error generating PDF report.');
    }
  };

  const handleConfirmDispatch = async () => {
    if (!selectedOrderForAction) return;
    const res = await api.updateOrderStatus(selectedOrderForAction.orderId, 'SHIPPED');
    if (res?.success) {
      showToast(`Order #${selectedOrderForAction.id} sent for delivery.`);
      setSelectedOrderForAction(null);
      loadDashboardData();
    } else {
      showToast(res?.message || 'Could not update order status.');
      setSelectedOrderForAction(null);
    }
  };

  const orderColumns = [
    {
      key: 'id',
      header: 'Order Ref',
      render: (row) => (
        <span style={{ fontWeight: 700, color: 'var(--pb-rose)' }}>
          {row.id}
        </span>
      )
    },
    {
      key: 'customer',
      header: 'Customer / Client',
      render: (row) => (
        <span style={{ fontWeight: 600, color: 'var(--pb-plum)' }}>
          {row.customer}
        </span>
      )
    },
    {
      key: 'flower',
      header: 'Flower Variety',
      render: (row) => (
        <span style={{ fontSize: '0.82rem', color: 'var(--pb-text-body)' }}>
          {row.flower}
        </span>
      )
    },
    {
      key: 'quantity',
      header: 'Quantity',
      render: (row) => (
        <span style={{ fontWeight: 600, color: 'var(--pb-plum)' }}>
          {row.quantity}
        </span>
      )
    },
    {
      key: 'amount',
      header: 'Total Value',
      render: (row) => (
        <span style={{ fontWeight: 700, color: 'var(--pb-plum)' }}>
          {row.amount}
        </span>
      )
    },
    {
      key: 'deliveryDate',
      header: 'Order Date',
      render: (row) => (
        <span style={{ fontSize: '0.78rem', color: 'var(--pb-text-muted)' }}>
          {row.deliveryDate}
        </span>
      )
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <StatusBadge status={row.status} />
    },
    {
      key: 'action',
      header: 'Action',
      align: 'right',
      render: (row) => (
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.4rem' }}>
          {row.status === 'PENDING' || row.status === 'CONFIRMED' ? (
            <button
              type="button"
              onClick={() => handleDispatchOrder(row)}
              className="btn btn-sm btn-primary"
              style={{ padding: '0.25rem 0.65rem', fontSize: '0.75rem' }}
            >
              Dispatch
            </button>
          ) : (
            <button
              type="button"
              onClick={() => navigate('/officer/orders')}
              className="btn btn-sm btn-outline"
              style={{ padding: '0.25rem 0.65rem', fontSize: '0.75rem' }}
            >
              View
            </button>
          )}
        </div>
      )
    }
  ];

  return (
    <div>
      {toastMessage && (
        <div
          style={{
            position: 'fixed',
            top: '20px',
            right: '20px',
            zIndex: 999,
            background: 'var(--pb-plum)',
            color: 'var(--pb-surface)',
            padding: '0.85rem 1.25rem',
            borderRadius: 'var(--pb-radius-md)',
            boxShadow: 'var(--pb-shadow)',
            display: 'flex',
            alignItems: 'center',
            gap: '0.65rem',
            fontSize: '0.86rem',
            animation: 'fadeInDown 0.2s ease'
          }}
        >
          <Sparkles size={16} style={{ color: 'var(--pb-rose-soft)' }} />
          <span>{toastMessage}</span>
        </div>
      )}

      <PageHeader
        title="Dashboard"
        subtitle="Track customer orders, flower stock levels, and deliveries."
        actions={
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <Button
              variant="outline"
              size="sm"
              icon={Download}
              onClick={handleExportReport}
            >
              Export Report (PDF)
            </Button>
            <Button
              variant="primary"
              size="sm"
              icon={Plus}
              onClick={() => navigate('/officer/orders')}
            >
              Manage Orders
            </Button>
          </div>
        }
      />

      <div className="stat-grid" style={{ marginBottom: '1.5rem' }}>
        {statsData.map((stat) => (
          <StatCard
            key={stat.id}
            title={stat.title}
            value={stat.value}
            change={stat.change}
            isPositive={stat.isPositive}
            subtext={stat.subtext}
            icon={stat.icon}
          />
        ))}
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1.4fr) minmax(0, 1fr)',
          gap: '1.5rem',
          marginBottom: '1.5rem',
          alignItems: 'stretch'
        }}
        className="officer-mid-grid"
      >
        {/* Chart 1: Monthly Sales vs Target */}
        <div className="royal-card" style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '0.75rem'
            }}
          >
            <div>
              <h3 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--pb-plum)', margin: 0 }}>
                Monthly Sales Overview
              </h3>
              <p style={{ fontSize: '0.76rem', color: 'var(--pb-text-muted)', margin: '0.15rem 0 0 0' }}>
                Monthly sales from live orders & invoices (Million LKR)
              </p>
            </div>
            <span
              style={{
                fontSize: '0.72rem',
                padding: '0.2rem 0.55rem',
                borderRadius: 'var(--pb-radius-sm)',
                background: 'var(--pb-tint)',
                color: 'var(--pb-rose)',
                fontWeight: 600
              }}
            >
              {formatRevenueShort(totalRevenue)} Total
            </span>
          </div>

          <div style={{ height: '230px', width: '100%', flex: 1 }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlySeries} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="salesGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--pb-rose)" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="var(--pb-rose)" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--pb-border)" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: 'var(--pb-text-muted)' }} stroke="var(--pb-border)" />
                <YAxis tick={{ fontSize: 11, fill: 'var(--pb-text-muted)' }} stroke="var(--pb-border)" />
                <Tooltip
                  formatter={(val) => [`Rs ${val} Million`, 'Sales']}
                  contentStyle={{
                    backgroundColor: 'var(--pb-surface)',
                    borderRadius: '8px',
                    border: '1px solid var(--pb-border)',
                    boxShadow: 'var(--pb-shadow)',
                    fontSize: '0.78rem'
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="sales"
                  name="Monthly Sales"
                  stroke="var(--pb-rose)"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#salesGrad)"
                />
                <Line
                  type="monotone"
                  dataKey="target"
                  name="Baseline"
                  stroke="var(--pb-gold)"
                  strokeWidth={2}
                  strokeDasharray="4 4"
                  dot={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: Inventory Distribution by Variety */}
        <div className="royal-card" style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div style={{ marginBottom: '0.5rem' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--pb-plum)', margin: 0 }}>
              Inventory by Flower Variety
            </h3>
            <p style={{ fontSize: '0.76rem', color: 'var(--pb-text-muted)', margin: '0.15rem 0 0 0' }}>
              Breakdown of {totalStockCount.toLocaleString()} total fresh stems in stock
            </p>
          </div>

          <div style={{ height: '175px', width: '100%' }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={inventoryDistribution}
                  cx="50%"
                  cy="50%"
                  innerRadius={45}
                  outerRadius={70}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {inventoryDistribution.map((entry, index) => (
                    <Cell key={`dist-cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(val) => [`${val} stems`, 'In Stock']}
                  contentStyle={{
                    backgroundColor: 'var(--pb-surface)',
                    borderRadius: '8px',
                    border: '1px solid var(--pb-border)',
                    fontSize: '0.75rem'
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(2, 1fr)',
              gap: '0.35rem 0.75rem',
              paddingTop: '0.4rem',
              borderTop: '1px solid var(--pb-border)'
            }}
          >
            {inventoryDistribution.slice(0, 4).map((item) => (
              <div
                key={item.name}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  fontSize: '0.74rem'
                }}
              >
                <span
                  style={{
                    width: '8px',
                    height: '8px',
                    borderRadius: '50%',
                    backgroundColor: item.color,
                    flexShrink: 0
                  }}
                />
                <span style={{ color: 'var(--pb-text-body)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {item.name}
                </span>
                <strong style={{ marginLeft: 'auto', color: 'var(--pb-plum)', fontSize: '0.74rem' }}>
                  {item.value}
                </strong>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Actionable Low Stock Notice */}
      {lowStockList.length > 0 && (
        <div
          style={{
            background: 'var(--pb-surface)',
            border: '1px solid var(--pb-border)',
            borderLeft: '4px solid var(--pb-gold)',
            borderRadius: 'var(--pb-radius-md)',
            padding: '0.9rem 1.25rem',
            marginBottom: '1.5rem',
            boxShadow: 'var(--pb-shadow)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '0.75rem'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '8px',
                background: 'var(--pb-gold-tint)',
                color: 'var(--pb-gold)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}
            >
              <AlertTriangle size={16} />
            </div>
            <div>
              <div style={{ fontWeight: 700, fontSize: '0.86rem', color: 'var(--pb-plum)' }}>
                Low Stock Alert ({lowStockList.length} Varieties)
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--pb-text-muted)' }}>
                {lowStockList.map((i) => `${i.flower} (${i.currentStock} left)`).join(' • ')}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '0.5rem' }}>
            {lowStockList.slice(0, 2).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleOrderStock(item)}
                className="btn btn-sm btn-outline"
                style={{ fontSize: '0.75rem', padding: '0.3rem 0.75rem' }}
              >
                Order {item.flower.split(' ')[0]}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Bottom Section: Clean Tabbed Table (Orders & Deliveries) */}
      <div className="table-container">
        <div className="table-header-bar" style={{ padding: '0.85rem 1.25rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div
              style={{
                display: 'inline-flex',
                background: 'var(--pb-tint)',
                padding: '3px',
                borderRadius: '8px'
              }}
            >
              <button
                type="button"
                onClick={() => setActiveTab('orders')}
                style={{
                  border: 'none',
                  padding: '0.35rem 0.85rem',
                  borderRadius: '6px',
                  fontSize: '0.78rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  background: activeTab === 'orders' ? 'var(--pb-surface)' : 'transparent',
                  color: activeTab === 'orders' ? 'var(--pb-rose)' : 'var(--pb-text-body)',
                  boxShadow: activeTab === 'orders' ? 'var(--pb-shadow)' : 'none',
                  transition: 'all 0.15s ease'
                }}
              >
                Commercial Orders ({orders.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('deliveries')}
                style={{
                  border: 'none',
                  padding: '0.35rem 0.85rem',
                  borderRadius: '6px',
                  fontSize: '0.78rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  background: activeTab === 'deliveries' ? 'var(--pb-surface)' : 'transparent',
                  color: activeTab === 'deliveries' ? 'var(--pb-rose)' : 'var(--pb-text-body)',
                  boxShadow: activeTab === 'deliveries' ? 'var(--pb-shadow)' : 'none',
                  transition: 'all 0.15s ease'
                }}
              >
                Scheduled Deliveries ({deliveries.length})
              </button>
            </div>
          </div>

          <span style={{ fontSize: '0.75rem', color: 'var(--pb-text-muted)' }}>
            Real-time Logistics Sync
          </span>
        </div>

        {activeTab === 'orders' ? (
          <DataTable
            columns={orderColumns}
            data={orders.slice(0, 10)}
            keyField="id"
          />
        ) : (
          <div style={{ padding: '1.25rem', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1rem' }}>
            {deliveries.map((del) => (
              <div
                key={del.id}
                style={{
                  padding: '1rem 1.15rem',
                  borderRadius: 'var(--pb-radius-md)',
                  background: 'var(--pb-blush)',
                  border: '1px solid var(--pb-border)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between'
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', marginBottom: '0.25rem' }}>
                    <Truck size={15} style={{ color: 'var(--pb-rose)' }} />
                    <strong style={{ fontSize: '0.88rem', color: 'var(--pb-plum)' }}>{del.client}</strong>
                  </div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--pb-text-muted)' }}>
                    Destination: {del.destination} • Driver: {del.driver}
                  </div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--pb-text-body)', marginTop: '0.3rem', fontWeight: 500 }}>
                    Date: {del.eta}
                  </div>
                </div>

                <div style={{ textAlign: 'right' }}>
                  <StatusBadge status={del.status} />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Confirmation Dialog for Procuring Stock */}
      <ConfirmDialog
        isOpen={!!selectedLowStock}
        title="Restock Low Inventory"
        message={
          selectedLowStock ? (
            <div>
              <p style={{ marginBottom: '0.75rem' }}>
                Restock{' '}
                <strong>{selectedLowStock.deficit} stems</strong> of{' '}
                <strong>{selectedLowStock.flower}</strong> from grower{' '}
                <strong>{selectedLowStock.preferredSupplier}</strong>?
              </p>
              <div
                style={{
                  background: 'var(--pb-tint)',
                  padding: '0.75rem',
                  borderRadius: 'var(--pb-radius-sm)',
                  fontSize: '0.8rem',
                  border: '1px solid var(--pb-border)'
                }}
              >
                <div>Current Stock: {selectedLowStock.currentStems} flowers</div>
                <div>Minimum Stock: {selectedLowStock.minThreshold} flowers</div>
              </div>
            </div>
          ) : null
        }
        confirmText="Restock Now"
        variant="primary"
        onConfirm={handleConfirmOrder}
        onCancel={() => setSelectedLowStock(null)}
      />

      {/* Confirmation Dialog for Dispatching Order */}
      <ConfirmDialog
        isOpen={!!selectedOrderForAction}
        title="Dispatch Flower Order"
        message={
          selectedOrderForAction ? (
            <div>
              <p style={{ marginBottom: '0.75rem' }}>
                Mark order <strong>#{selectedOrderForAction.id}</strong> for{' '}
                <strong>{selectedOrderForAction.customer}</strong> as SHIPPED?
              </p>
              <div
                style={{
                  background: 'var(--pb-tint)',
                  padding: '0.75rem',
                  borderRadius: 'var(--pb-radius-sm)',
                  fontSize: '0.8rem',
                  border: '1px solid var(--pb-border)'
                }}
              >
                <div>Flower: {selectedOrderForAction.flower}</div>
                <div>Quantity: {selectedOrderForAction.quantity}</div>
                <div>Amount: {selectedOrderForAction.amount}</div>
              </div>
            </div>
          ) : null
        }
        confirmText="Dispatch Order"
        variant="primary"
        onConfirm={handleConfirmDispatch}
        onCancel={() => setSelectedOrderForAction(null)}
      />
    </div>
  );
}
