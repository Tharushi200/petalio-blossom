import React, { useState, useEffect, useMemo, useCallback } from 'react';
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
  Brain,
  AlertTriangle,
  CheckCircle2,
  Sparkles,
  RefreshCw,
  Search,
  Package,
  Flame,
  Send,
  Calendar,
  Download
} from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import Button from '../../components/common/Button';
import { api } from '../../api';

const SEASONS_CATALOG = [
  {
    id: 'wedding-season',
    apiSeason: 'Wedding Season',
    emoji: '💍',
    title: 'Wedding Season',
    dates: 'Nov 15 – Dec 30',
    defaultDate: '2026-12-05',
    surgeLabel: '+65% Peak',
    color: 'var(--pb-rose)',
    bg: '#FFF1F5',
    tip: 'Heavy wedding ballroom bookings in Colombo & Galle Fort.'
  },
  {
    id: 'christmas-newyear',
    apiSeason: 'Christmas & Banquets',
    emoji: '🎄',
    title: 'Christmas & New Year',
    dates: 'Dec 18 – Jan 05',
    defaultDate: '2026-12-22',
    surgeLabel: '+45% Peak',
    color: '#0284C7',
    bg: '#F0F9FF',
    tip: 'Year-end corporate dinners and luxury hotel dining displays.'
  },
  {
    id: 'valentines-rush',
    apiSeason: "Valentine's Day",
    emoji: '🌹',
    title: "Valentine's Rush",
    dates: 'Feb 01 – Feb 15',
    defaultDate: '2026-02-14',
    surgeLabel: '+120% Massive',
    color: '#B91C1C',
    bg: '#FEF2F2',
    tip: 'Highest single peak of the year. Florists pre-order 3 weeks ahead.'
  },
  {
    id: 'sinhala-tamil-newyear',
    apiSeason: 'New Year',
    emoji: '🌞',
    title: 'Sinhala & Tamil Avurudu',
    dates: 'Apr 05 – Apr 20',
    defaultDate: '2026-04-13',
    surgeLabel: '+35% Peak',
    color: '#D97706',
    bg: '#FFFBEB',
    tip: 'Traditional floral arrangements, table centerpieces, and temple offerings.'
  },
  {
    id: 'vesak-poson',
    apiSeason: 'Vesak & Poson',
    emoji: '🪔',
    title: 'Vesak & Poson Full Moon',
    dates: 'May 10 – Jun 15',
    defaultDate: '2026-05-20',
    surgeLabel: '+80% Peak',
    color: '#7C3AED',
    bg: '#FAF5FF',
    tip: 'Massive devotional offerings across Kelaniya, Kandy, and Anuradhapura.'
  },
  {
    id: 'current',
    apiSeason: 'Normal',
    emoji: '📅',
    title: 'Custom / Normal Period',
    dates: 'Any Date of Year',
    defaultDate: new Date().toISOString().slice(0, 10),
    surgeLabel: 'Any Date',
    color: 'var(--pb-plum)',
    bg: 'var(--pb-blush)',
    tip: 'Pick any date or month of the year to forecast baseline wholesale demand.'
  }
];

export default function DemandForecasting() {
  const [selectedSeasonId, setSelectedSeasonId] = useState('wedding-season');
  const [targetDate, setTargetDate] = useState(new Date().toISOString().slice(0, 10));
  const [horizon, setHorizon] = useState(7);
  const [selectedFlowerId, setSelectedFlowerId] = useState('');
  const [flowerSearch, setFlowerSearch] = useState('');
  const [activeTab, setActiveTab] = useState('SHORTAGE');
  const [loading, setLoading] = useState(true);
  const [retraining, setRetraining] = useState(false);
  const [creatingPoId, setCreatingPoId] = useState(null);
  const [publishingId, setPublishingId] = useState(null);
  const [items, setItems] = useState([]);
  const [mlSummary, setMlSummary] = useState(null);
  const [savedForecasts, setSavedForecasts] = useState([]);
  const [toast, setToast] = useState(null);

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  const selectedSeason = useMemo(
    () => SEASONS_CATALOG.find(s => s.id === selectedSeasonId) || SEASONS_CATALOG[0],
    [selectedSeasonId]
  );

  const handleSelectSeason = (season) => {
    setSelectedSeasonId(season.id);
    if (season.defaultDate) {
      setTargetDate(season.defaultDate);
    }
  };

  const runLiveForecast = useCallback(async (silentArg = false) => {
    const silent = silentArg === true;
    if (!silent) setLoading(true);
    const [predRes, savedRes] = await Promise.all([
      api.predictDemand({
        flower_type: 'Rose',
        season_event: selectedSeason.apiSeason,
        price_per_unit: 320,
        date: targetDate,
        horizon,
        include_all_flowers: true
      }),
      api.getForecasts()
    ]);

    if (predRes && predRes.success) {
      setMlSummary(predRes.data || null);
      const list = Array.isArray(predRes.items) ? predRes.items : [];
      setItems(list);
      setSelectedFlowerId(prev => prev || (list.length > 0 ? String(list[0].flower_id) : ''));
    } else if (!silent) {
      showToast(predRes?.message || 'ML Service is offline. Start ml_service/app.py on port 5002.', 'error');
    }

    if (savedRes && savedRes.success && Array.isArray(savedRes.data)) {
      setSavedForecasts(savedRes.data);
    }
    if (!silent) setLoading(false);
  }, [selectedSeason.apiSeason, targetDate, horizon]);

  useEffect(() => {
    runLiveForecast();
  }, [runLiveForecast]);

  // Keep current stock & "Needs Restock" tab live when suppliers restock from mobile app
  useEffect(() => {
    const handleFocusRefresh = () => {
      if (document.visibilityState === 'visible') {
        runLiveForecast(true);
      }
    };
    window.addEventListener('focus', handleFocusRefresh);
    document.addEventListener('visibilitychange', handleFocusRefresh);
    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') {
        runLiveForecast(true);
      }
    }, 12000);
    return () => {
      window.removeEventListener('focus', handleFocusRefresh);
      document.removeEventListener('visibilitychange', handleFocusRefresh);
      clearInterval(interval);
    };
  }, [runLiveForecast]);

  const selectedFlower = useMemo(
    () => items.find(i => String(i.flower_id) === String(selectedFlowerId)) || items[0] || null,
    [items, selectedFlowerId]
  );

  const handleSendSingleToSupplier = async (item) => {
    if (!item) return;
    setPublishingId(item.flower_id);
    const res = await api.saveForecast({
      season_event: selectedSeason.apiSeason,
      items: [{ ...item, forecast_date: targetDate }]
    });
    setPublishingId(null);
    if (res && res.success) {
      showToast(`Sent ${item.name} forecast to ${item.supplier_name}!`);
      const savedRes = await api.getForecasts();
      if (savedRes && savedRes.success && Array.isArray(savedRes.data)) {
        setSavedForecasts(savedRes.data);
      }
    } else {
      showToast(res?.message || 'Failed to send forecast', 'error');
    }
  };

  const handlePublishAll = async () => {
    if (items.length === 0) return;
    setPublishingId('ALL');
    const res = await api.saveForecast({
      season_event: selectedSeason.apiSeason,
      items: items.map(it => ({ ...it, forecast_date: targetDate }))
    });
    setPublishingId(null);
    if (res && res.success) {
      showToast(`Published ${res.saved_count} forecasts & notified owning suppliers!`);
      const savedRes = await api.getForecasts();
      if (savedRes && savedRes.success && Array.isArray(savedRes.data)) {
        setSavedForecasts(savedRes.data);
      }
    } else {
      showToast(res?.message || 'Failed to publish forecasts', 'error');
    }
  };

  const handleRetrainModel = async () => {
    setRetraining(true);
    const res = await api.retrainForecastModel();
    setRetraining(false);
    if (res && res.success) {
      showToast(res.message || 'ML model retrained with live DB orders!');
      runLiveForecast();
    } else {
      showToast(res?.message || 'Failed to retrain ML model', 'error');
    }
  };

  const handleCreatePurchaseOrder = async (item) => {
    if (!item || !item.supplier_id) {
      showToast('No owning supplier assigned to this flower.', 'error');
      return;
    }
    const orderQty = Math.max(1, Number(item.deficit || item.recommended_stock || item.predicted_demand || 50));
    setCreatingPoId(item.flower_id);
    const res = await api.createPurchaseOrder({
      flower_id: item.flower_id,
      flower_name: item.name,
      supplier_id: item.supplier_id,
      quantity: orderQty,
      unit_price: item.unit_price,
      season_event: selectedSeason.apiSeason
    });
    setCreatingPoId(null);
    if (res && res.success) {
      showToast(res.message || `Purchase Order #PO-${res.place_order_id} created for ${item.supplier_name}!`);
    } else {
      showToast(res?.message || 'Failed to create purchase order', 'error');
    }
  };

  const handleExportCsv = () => {
    const headers = ['Flower ID', 'Flower Name', 'Supplier', 'Target Date', 'Expected Sales', 'Recommended Stock', 'Current Stock', 'Restock Needed'];
    const rows = items.map(it => [
      it.flower_id,
      `"${String(it.name || '').replace(/"/g, '""')}"`,
      `"${String(it.supplier_name || '').replace(/"/g, '""')}"`,
      targetDate,
      it.predicted_demand,
      it.recommended_stock || it.predicted_demand,
      it.current_stock,
      it.deficit
    ]);
    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `petalio-ml-forecast-${targetDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const totalPredictedStems = useMemo(
    () => items.reduce((s, f) => s + Number(f.predicted_demand || 0), 0),
    [items]
  );
  const totalRecommendedStock = useMemo(
    () => items.reduce((s, f) => s + Number(f.recommended_stock || f.predicted_demand || 0), 0),
    [items]
  );
  const totalCurrentStock = useMemo(
    () => items.reduce((s, f) => s + Number(f.current_stock || 0), 0),
    [items]
  );
  const totalDeficitStems = useMemo(
    () => items.reduce((s, f) => s + Number(f.deficit || 0), 0),
    [items]
  );
  const deficitVarietiesCount = useMemo(
    () => items.filter(f => f.has_deficit).length,
    [items]
  );

  const filteredFlowers = useMemo(() => {
    return items
      .filter(it => {
        if (activeTab === 'SHORTAGE' && !it.has_deficit) return false;
        if (!flowerSearch) return true;
        const q = flowerSearch.toLowerCase();
        return (
          String(it.name || '').toLowerCase().includes(q) ||
          String(it.category || '').toLowerCase().includes(q) ||
          String(it.supplier_name || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => Number(b.deficit || 0) - Number(a.deficit || 0));
  }, [items, activeTab, flowerSearch]);

  const chartData = useMemo(() => {
    const breakdown = selectedFlower?.forecastBreakdown?.length
      ? selectedFlower.forecastBreakdown
      : (mlSummary?.forecastBreakdown || []);
    return breakdown.map(b => ({ day: b.day, stems: b.val }));
  }, [selectedFlower, mlSummary]);

  return (
    <div style={{ minHeight: '100vh', paddingBottom: '3rem', background: 'var(--pb-tint)', fontFamily: 'var(--pb-font-body)' }}>
      {toast && (
        <div style={{
          position: 'fixed',
          bottom: 24,
          right: 24,
          zIndex: 9999,
          background: toast.type === 'error' ? '#fef2f2' : 'var(--pb-plum)',
          color: toast.type === 'error' ? '#b91c1c' : '#FFFFFF',
          border: toast.type === 'error' ? '1px solid #fecaca' : 'none',
          padding: '0.85rem 1.25rem',
          borderRadius: 12,
          boxShadow: '0 8px 24px rgba(0,0,0,0.16)',
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
          fontSize: '0.86rem',
          fontWeight: 600
        }}>
          <Sparkles size={16} />
          <span>{toast.msg}</span>
        </div>
      )}

      <PageHeader
        title="ML Demand Forecasting"
        subtitle="Forecast any time of the year per flower variety & send required stock to owning suppliers"
        rightContent={
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            <input
              type="date"
              value={targetDate}
              onChange={e => setTargetDate(e.target.value)}
              title="Select any target date of the year"
              style={{
                padding: '7px 12px',
                borderRadius: 10,
                border: '1px solid var(--pb-border)',
                background: '#fff',
                fontSize: 13,
                fontWeight: 600,
                color: 'var(--pb-plum)',
              }}
            />
            <select
              value={horizon}
              onChange={e => setHorizon(Number(e.target.value))}
              style={{
                padding: '8px 12px',
                borderRadius: 10,
                border: '1px solid var(--pb-border)',
                background: '#fff',
                fontSize: 13,
                fontWeight: 600,
                color: 'var(--pb-plum)',
              }}
            >
              <option value={7}>7-Day Period</option>
              <option value={14}>14-Day Period</option>
              <option value={30}>30-Day Period</option>
            </select>
            <Button variant="outline" icon={Download} onClick={handleExportCsv}>
              Export CSV
            </Button>
            <Button variant="outline" icon={Brain} onClick={handleRetrainModel} disabled={retraining}>
              {retraining ? 'Retraining…' : 'Retrain ML'}
            </Button>
            <Button variant="outline" icon={RefreshCw} onClick={runLiveForecast} disabled={loading}>
              {loading ? 'Predicting…' : 'Run Forecast'}
            </Button>
            <Button
              variant="primary"
              icon={Send}
              onClick={handlePublishAll}
              disabled={publishingId === 'ALL' || items.length === 0}
              style={{ background: 'var(--pb-rose)', color: '#fff' }}
            >
              {publishingId === 'ALL' ? 'Sending…' : 'Save & Notify All'}
            </Button>
          </div>
        }
      />

      <div style={{ padding: '24px 36px', maxWidth: 1320, margin: '0 auto' }}>
        {/* Season Preset Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(195px, 1fr))', gap: 14, marginBottom: 24 }}>
          {SEASONS_CATALOG.map(season => {
            const active = season.id === selectedSeasonId;
            return (
              <button
                key={season.id}
                onClick={() => handleSelectSeason(season)}
                style={{
                  textAlign: 'left',
                  padding: '14px 16px',
                  borderRadius: 14,
                  cursor: 'pointer',
                  background: active ? season.bg : '#fff',
                  border: active ? `2px solid ${season.color}` : '1px solid var(--pb-border)',
                  boxShadow: 'var(--pb-shadow)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <span style={{ fontSize: 22 }}>{season.emoji}</span>
                  <span style={{ fontSize: 11, fontWeight: 700, color: season.color }}>{season.surgeLabel}</span>
                </div>
                <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--pb-plum)' }}>{season.title}</div>
                <div style={{ fontSize: 11.5, color: '#777', marginTop: 2 }}>{season.dates}</div>
              </button>
            );
          })}
        </div>

        {/* KPI Row */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 18, marginBottom: 24 }}>
          <div style={{ background: '#fff', borderRadius: 16, padding: '18px 22px', border: '1px solid var(--pb-border)', boxShadow: 'var(--pb-shadow)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: '#888', fontSize: 12.5 }}>
              <span>Expected Sales ({horizon}d)</span>
              <Brain size={17} color="var(--pb-rose)" />
            </div>
            <div style={{ fontSize: 26, fontWeight: 700, fontFamily: 'var(--pb-font-heading)', color: 'var(--pb-plum)', marginTop: 6 }}>
              {totalPredictedStems.toLocaleString()} <span style={{ fontSize: 13, fontWeight: 500 }}>stems</span>
            </div>
            <div style={{ fontSize: 12, color: '#059669', marginTop: 4 }}>
              From {targetDate} • Acc: {mlSummary?.accuracy || 'N/A'}
            </div>
          </div>

          <div style={{ background: '#fff', borderRadius: 16, padding: '18px 22px', border: '1px solid var(--pb-border)', boxShadow: 'var(--pb-shadow)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: '#888', fontSize: 12.5 }}>
              <span>Recommended Stock (+15%)</span>
              <Flame size={17} color="#d97706" />
            </div>
            <div style={{ fontSize: 26, fontWeight: 700, fontFamily: 'var(--pb-font-heading)', color: 'var(--pb-plum)', marginTop: 6 }}>
              {totalRecommendedStock.toLocaleString()} <span style={{ fontSize: 13, fontWeight: 500 }}>stems</span>
            </div>
            <div style={{ fontSize: 12, color: '#666', marginTop: 4 }}>Includes 15% safety buffer</div>
          </div>

          <div style={{ background: '#fff', borderRadius: 16, padding: '18px 22px', border: '1px solid var(--pb-border)', boxShadow: 'var(--pb-shadow)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: '#888', fontSize: 12.5 }}>
              <span>Current Stock</span>
              <Package size={17} color="#0284c7" />
            </div>
            <div style={{ fontSize: 26, fontWeight: 700, fontFamily: 'var(--pb-font-heading)', color: 'var(--pb-plum)', marginTop: 6 }}>
              {totalCurrentStock.toLocaleString()} <span style={{ fontSize: 13, fontWeight: 500 }}>stems</span>
            </div>
            <div style={{ fontSize: 12, color: '#666', marginTop: 4 }}>Across {items.length} flowers</div>
          </div>

          <div style={{ background: '#fff', borderRadius: 16, padding: '18px 22px', border: '1px solid var(--pb-border)', boxShadow: 'var(--pb-shadow)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: '#888', fontSize: 12.5 }}>
              <span>Restock Needed</span>
              <AlertTriangle size={17} color="#dc2626" />
            </div>
            <div style={{ fontSize: 26, fontWeight: 700, fontFamily: 'var(--pb-font-heading)', color: totalDeficitStems > 0 ? '#dc2626' : '#059669', marginTop: 6 }}>
              {totalDeficitStems.toLocaleString()} <span style={{ fontSize: 13, fontWeight: 500 }}>stems</span>
            </div>
            <div style={{ fontSize: 12, color: '#dc2626', marginTop: 4 }}>
              {deficitVarietiesCount} varieties below target
            </div>
          </div>
        </div>

        {/* Per-Flower Predictor + Daily Chart */}
        <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: 20, marginBottom: 24 }}>
          <div style={{ background: '#fff', borderRadius: 18, padding: 22, border: '1px solid var(--pb-border)', boxShadow: 'var(--pb-shadow)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 14, flexWrap: 'wrap' }}>
              <div>
                <h3 style={{ margin: 0, fontFamily: 'var(--pb-font-heading)', color: 'var(--pb-plum)' }}>
                  Per-Flower Daily Projection
                </h3>
                <span style={{ fontSize: 12, color: '#888' }}>
                  {selectedFlower ? `${selectedFlower.name} (${selectedFlower.supplier_name})` : 'Select a flower'} • Starting {targetDate}
                </span>
              </div>
              <select
                value={selectedFlowerId}
                onChange={e => setSelectedFlowerId(e.target.value)}
                style={{
                  padding: '7px 12px',
                  borderRadius: 10,
                  border: '1px solid var(--pb-border)',
                  fontSize: 13,
                  fontWeight: 600,
                  color: 'var(--pb-plum)',
                  maxWidth: 240,
                }}
              >
                {items.map(fl => (
                  <option key={fl.flower_id} value={fl.flower_id}>
                    {fl.name} ({fl.supplier_name})
                  </option>
                ))}
              </select>
            </div>

            {chartData.length === 0 ? (
              <div style={{ height: 220, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#999' }}>
                {loading ? 'Running ML model…' : 'No ML curve data available.'}
              </div>
            ) : (
              <div style={{ width: '100%', height: 220 }}>
                <ResponsiveContainer>
                  <AreaChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#64748b' }} />
                    <YAxis tick={{ fontSize: 12, fill: '#64748b' }} />
                    <Tooltip />
                    <Area type="monotone" dataKey="stems" stroke="#c0376b" fill="rgba(192,55,107,0.16)" strokeWidth={2.5} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* Selected Flower Summary & Direct Send to Owning Supplier */}
          <div style={{ background: '#fff', borderRadius: 18, padding: 22, border: '1px solid var(--pb-border)', boxShadow: 'var(--pb-shadow)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            {selectedFlower ? (
              <>
                <div>
                  <div style={{ fontSize: 12, color: 'var(--pb-rose)', fontWeight: 700 }}>INDIVIDUAL FLOWER FORECAST</div>
                  <h3 style={{ margin: '4px 0 4px', fontFamily: 'var(--pb-font-heading)', color: 'var(--pb-plum)' }}>
                    {selectedFlower.name}
                  </h3>
                  <div style={{ fontSize: 12.5, color: '#666', marginBottom: 14 }}>
                    Owning Supplier: <strong>{selectedFlower.supplier_name}</strong>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, background: 'var(--pb-tint)', padding: 14, borderRadius: 12, border: '1px solid var(--pb-border)', fontSize: 13 }}>
                    <div>
                      <div style={{ color: '#888', fontSize: 11.5 }}>Expected Sales ({horizon}d)</div>
                      <strong style={{ color: 'var(--pb-plum)', fontSize: 16 }}>{Number(selectedFlower.predicted_demand).toLocaleString()} stems</strong>
                    </div>
                    <div>
                      <div style={{ color: '#888', fontSize: 11.5 }}>Recommended Stock</div>
                      <strong style={{ color: '#d97706', fontSize: 16 }}>{Number(selectedFlower.recommended_stock || selectedFlower.predicted_demand).toLocaleString()} stems</strong>
                    </div>
                    <div>
                      <div style={{ color: '#888', fontSize: 11.5 }}>Current Stock</div>
                      <strong style={{ color: '#0284c7', fontSize: 16 }}>{Number(selectedFlower.current_stock).toLocaleString()} stems</strong>
                    </div>
                    <div>
                      <div style={{ color: '#888', fontSize: 11.5 }}>To Restock</div>
                      <strong style={{ color: selectedFlower.has_deficit ? '#dc2626' : '#059669', fontSize: 16 }}>
                        {selectedFlower.has_deficit ? `${Number(selectedFlower.deficit).toLocaleString()} stems` : 'Sufficient'}
                      </strong>
                    </div>
                  </div>
                </div>

                <div style={{ marginTop: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <Button
                    variant="primary"
                    icon={Send}
                    disabled={publishingId === selectedFlower.flower_id}
                    onClick={() => handleSendSingleToSupplier(selectedFlower)}
                    style={{ background: 'var(--pb-rose)', color: '#fff', width: '100%', justifyContent: 'center' }}
                  >
                    {publishingId === selectedFlower.flower_id
                      ? 'Sending…'
                      : `Send Forecast to ${selectedFlower.supplier_name}`}
                  </Button>
                  <div style={{ fontSize: 11.5, color: '#888', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, flexWrap: 'wrap' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <Calendar size={13} /> Saved forecasts in DB: <strong>{savedForecasts.length}</strong>
                    </span>
                    {mlSummary?.accuracy && (
                      <span>
                        Model R²: <strong>{mlSummary.accuracy}</strong>
                        {mlSummary?.metrics?.mae ? ` (MAE ${mlSummary.metrics.mae})` : ''}
                      </span>
                    )}
                  </div>
                </div>
              </>
            ) : (
              <div style={{ color: '#999', padding: 24 }}>Select a flower to view individual ML prediction.</div>
            )}
          </div>
        </div>

        {/* Flower-by-Flower Table with Per-Row Send to Supplier */}
        <div style={{ background: '#fff', borderRadius: 18, padding: 24, border: '1px solid var(--pb-border)', boxShadow: 'var(--pb-shadow)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                onClick={() => setActiveTab('SHORTAGE')}
                style={{
                  padding: '7px 16px',
                  borderRadius: 10,
                  fontWeight: 700,
                  fontSize: 13,
                  cursor: 'pointer',
                  border: activeTab === 'SHORTAGE' ? '1.5px solid var(--pb-rose)' : '1.5px solid var(--pb-border)',
                  background: activeTab === 'SHORTAGE' ? 'var(--pb-rose)' : 'transparent',
                  color: activeTab === 'SHORTAGE' ? '#fff' : '#666',
                }}
              >
                Needs Restock ({deficitVarietiesCount})
              </button>
              <button
                onClick={() => setActiveTab('ALL')}
                style={{
                  padding: '7px 16px',
                  borderRadius: 10,
                  fontWeight: 700,
                  fontSize: 13,
                  cursor: 'pointer',
                  border: activeTab === 'ALL' ? '1.5px solid var(--pb-rose)' : '1.5px solid var(--pb-border)',
                  background: activeTab === 'ALL' ? 'var(--pb-rose)' : 'transparent',
                  color: activeTab === 'ALL' ? '#fff' : '#666',
                }}
              >
                All Flowers ({items.length})
              </button>
            </div>

            <div style={{ position: 'relative', minWidth: 260 }}>
              <Search size={15} color="#aaa" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }} />
              <input
                type="text"
                placeholder="Search flower, category, or supplier…"
                value={flowerSearch}
                onChange={e => setFlowerSearch(e.target.value)}
                style={{
                  width: '100%',
                  boxSizing: 'border-box',
                  padding: '8px 12px 8px 34px',
                  borderRadius: 10,
                  border: '1px solid var(--pb-border)',
                  fontSize: 13,
                }}
              />
            </div>
          </div>

          {loading ? (
            <div style={{ textAlign: 'center', padding: 40, color: '#888' }}>Running ML forecasts for catalogue…</div>
          ) : filteredFlowers.length === 0 ? (
            <div style={{ textAlign: 'center', padding: 40, color: '#888' }}>
              <CheckCircle2 size={36} color="#059669" style={{ marginBottom: 8 }} />
              <div>All flowers have sufficient stock for {selectedSeason.title} ({targetDate}).</div>
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--pb-border)', textAlign: 'left', color: '#888' }}>
                    <th style={{ padding: '10px 8px' }}>Flower</th>
                    <th style={{ padding: '10px 8px' }}>Owning Supplier</th>
                    <th style={{ padding: '10px 8px' }}>Expected Sales</th>
                    <th style={{ padding: '10px 8px' }}>Rec. Stock (+15%)</th>
                    <th style={{ padding: '10px 8px' }}>Current Stock</th>
                    <th style={{ padding: '10px 8px' }}>To Restock</th>
                    <th style={{ padding: '10px 8px' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredFlowers.map(item => (
                    <tr
                      key={item.flower_id}
                      onClick={() => setSelectedFlowerId(String(item.flower_id))}
                      style={{
                        borderBottom: '1px solid var(--pb-border)',
                        cursor: 'pointer',
                        background: String(selectedFlowerId) === String(item.flower_id) ? 'rgba(192,55,107,0.04)' : 'transparent',
                      }}
                    >
                      <td style={{ padding: '11px 8px' }}>
                        <strong style={{ color: 'var(--pb-plum)' }}>{item.name}</strong>
                        <div style={{ fontSize: 11.5, color: '#888' }}>{item.category} • {item.color}</div>
                      </td>
                      <td style={{ padding: '11px 8px', color: '#555' }}>{item.supplier_name}</td>
                      <td style={{ padding: '11px 8px', fontWeight: 700, color: 'var(--pb-plum)' }}>
                        {Number(item.predicted_demand).toLocaleString()}
                      </td>
                      <td style={{ padding: '11px 8px', fontWeight: 700, color: '#d97706' }}>
                        {Number(item.recommended_stock || item.predicted_demand).toLocaleString()}
                      </td>
                      <td style={{ padding: '11px 8px' }}>{Number(item.current_stock).toLocaleString()}</td>
                      <td style={{ padding: '11px 8px', fontWeight: 700, color: item.has_deficit ? '#dc2626' : '#059669' }}>
                        {item.has_deficit ? `-${Number(item.deficit).toLocaleString()}` : '0'}
                      </td>
                      <td style={{ padding: '11px 8px' }} onClick={e => e.stopPropagation()}>
                        <button
                          disabled={publishingId === item.flower_id}
                          onClick={() => handleSendSingleToSupplier(item)}
                          style={{
                            padding: '5px 10px',
                            borderRadius: 8,
                            border: 'none',
                            background: 'var(--pb-rose)',
                            color: '#fff',
                            fontSize: 11.5,
                            fontWeight: 600,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 4,
                          }}
                        >
                          <Send size={11} />
                          {publishingId === item.flower_id ? 'Sending…' : 'Send to Supplier'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
