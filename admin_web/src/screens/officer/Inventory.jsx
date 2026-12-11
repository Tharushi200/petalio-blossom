import React, { useState, useMemo, useEffect } from 'react';
import { api } from '../../api';
import {
  Search,
  Package,
  AlertTriangle,
  TrendingUp,
  CheckCircle2,
  DollarSign,
  Plus,
  Minus,
  Edit2,
  X,
  Flower2
} from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import Button from '../../components/common/Button';

// ─── Color palette map for flower dots ────────────────────────────────────────
const FLOWER_COLOR_HEX = {
  Red: '#E11D48',
  White: '#F8FAFC',
  Yellow: '#FBBF24',
  Pink: '#F472B6',
  Purple: '#A855F7',
  Orange: '#FB923C',
  Green: '#4ADE80',
  Blue: '#38BDF8',
  Crimson: '#BE123C'
};

// ─── Clean Preset Inventory Items (Cohesive with Catalogue F001–F019) ─────────
const INITIAL_INVENTORY = [
  {
    id: 1,
    code: 'F001',
    name: 'Red Naomi Rose',
    category: 'Rose',
    unitPrice: 350,
    color: 'Red',
    colorImages: {
      Red: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRb_tvdU2RR7rFV9ocrmcpiq_vWvZi4YghL6L5H_Tw6p39WwvwkUaxhyow&s=10',
      White: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcT9WplrCjweskxgoi8O7DP--3rRenFdyHiNgbqI1wSKV1PrLDtdW5w2xaM&s=10',
      Yellow: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRfuWNvNc0Dna8j1PQVqLW2ergG9Mg9igFr-KvfDUKU4tnYJ42p4DfFD4Kj&s=10',
      Pink: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRF8PFDR5srBBId2__xrwx7X0LGBkfiMttenTFZIq6xD9MnOnPu-pzPYFE&s=10'
    },
    stock: 185,
    reorderLevel: 50,
    image: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRb_tvdU2RR7rFV9ocrmcpiq_vWvZi4YghL6L5H_Tw6p39WwvwkUaxhyow&s=10',
    lastRestocked: '2026-11-04'
  },
  {
    id: 2,
    code: 'F002',
    name: 'Dendrobium Orchid',
    category: 'Orchid',
    unitPrice: 420,
    color: 'White',
    colorImages: {
      White: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRA1OMi69MtnnAVjiMaBEUBZrljQ5k8eszw6kwKcteJlecE0t9UgnR0uBvD&s=10',
      Purple: 'https://georgewood.com/cdn/shop/products/rouge-0000.jpg?v=1772724232',
      Pink: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRtr6jvL_B3Z9b4KtQkVHIib7kru_nlPn3UNaRZ6gpB7J0wB56XvyWeeSU&s=10'
    },
    stock: 95,
    reorderLevel: 40,
    image: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRA1OMi69MtnnAVjiMaBEUBZrljQ5k8eszw6kwKcteJlecE0t9UgnR0uBvD&s=10',
    lastRestocked: '2026-11-03'
  },
  {
    id: 3,
    code: 'F003',
    name: 'Casablanca White Lily',
    category: 'Lily',
    unitPrice: 830,
    color: 'White',
    colorImages: {
      White: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTsybGsp0VZnLWS3RLEba1KLQDJaPKo9zFVH9xpdeXvBJMBplAIgqJngoQ&s=10',
      Pink: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQw1LlpVG8v3iKwdHx5X4nHwgZjrlo-rZmOxfDpdGhSdhpK980mi1uII74&s=10',
      Yellow: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTTOPH384Y96czcSsc-4VYnZptTBGJmjicGBfbSpAIS5WLPP-ZE5OqoXKLc&s=10'
    },
    stock: 60,
    reorderLevel: 40,
    image: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTsybGsp0VZnLWS3RLEba1KLQDJaPKo9zFVH9xpdeXvBJMBplAIgqJngoQ&s=10',
    lastRestocked: '2026-11-02'
  },
  {
    id: 4,
    code: 'F004',
    name: 'Standard Pink Carnation',
    category: 'Carnation',
    unitPrice: 300,
    color: 'Red',
    colorImages: {
      Red: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQOL2BukndIVjerxnQBffIvDAzSxiNyW196fPWjdzMYO2uOFHZwbhWy2f1m&s=10',
      Pink: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTFYzTClxcqq1AGTwQkgvxuHcbsm2uomlC_bwKfvLZIIx5bxPlbQR4Ba5xW&s=10',
      White: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRLX0whgrBLGqL26TNILAQ3C8MYw6aUN3yXHEg5JKucIfwx6Nys8mg8bcNi&s=10'
    },
    stock: 220,
    reorderLevel: 60,
    image: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQOL2BukndIVjerxnQBffIvDAzSxiNyW196fPWjdzMYO2uOFHZwbhWy2f1m&s=10',
    lastRestocked: '2026-11-03'
  },
  {
    id: 5,
    code: 'F005',
    name: 'Golden Chrysanthemum',
    category: 'Chrysanthemum',
    unitPrice: 240,
    color: 'White',
    colorImages: {
      White: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTlAxqqHuoF68upnZFu2PPk8x6ZvJCXoiFJ7xTEUc2YXREasfiD8D8LLxLW&s=10',
      Yellow: 'https://www.rigasziedi.lv/files/products/images/big/dzeltenas_krizantemas-3.jpg',
      Pink: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcR9uIAsfhK3MaHDQ0HsXPfEXXDffNQbSSLjz6kxDU9saStu8nZrNOY__2KX&s=10'
    },
    stock: 140,
    reorderLevel: 50,
    image: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTlAxqqHuoF68upnZFu2PPk8x6ZvJCXoiFJ7xTEUc2YXREasfiD8D8LLxLW&s=10',
    lastRestocked: '2026-10-30'
  },
  {
    id: 6,
    code: 'F006',
    name: 'Sunshine Gerbera',
    category: 'Gerbera',
    unitPrice: 200,
    color: 'Yellow',
    colorImages: {
      Yellow: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTy1dUPHx8m71hPDTLGIi25Vi1D-obtPSIX2rfxzTXfZxG4UEeIJXoNZW0&s=10',
      Red: 'https://images.unsplash.com/photo-1596726919634-62947475f4d3?w=500&auto=format&fit=crop&q=80',
      Orange: 'https://images.unsplash.com/photo-1579783902614-a3fb3927b675?w=500&auto=format&fit=crop&q=80',
      Pink: 'https://images.unsplash.com/photo-1563241527-3004b7be0ffd?w=500&auto=format&fit=crop&q=80'
    },
    stock: 45, // Low Stock alert
    reorderLevel: 50,
    image: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTy1dUPHx8m71hPDTLGIi25Vi1D-obtPSIX2rfxzTXfZxG4UEeIJXoNZW0&s=10',
    lastRestocked: '2026-10-28'
  },
  {
    id: 7,
    code: 'F007',
    name: 'Lavender Lisianthus',
    category: 'Lisianthus',
    unitPrice: 510,
    color: 'White',
    stock: 130,
    reorderLevel: 50,
    image: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcR4wl-OmkBCXuQ0UEvSwByBgPAEO_Z7ejGCre1PJtqqaX_MEatY9qNqfwo&s=10',
    lastRestocked: '2026-11-02'
  },
  {
    id: 8,
    code: 'F008',
    name: 'English Blue Lavender',
    category: 'Lavender',
    unitPrice: 975,
    color: 'Purple',
    stock: 160,
    reorderLevel: 50,
    image: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQ-nzRRZzeoX2c4HXFB6JFZ0vwWPIPzMUpiCUYYVEigXZULRzJLSWak-jbb&s=10',
    lastRestocked: '2026-11-01'
  },
  {
    id: 9,
    code: 'F009',
    name: "Bridal Baby's Breath",
    category: "Baby's Breath",
    unitPrice: 1500,
    color: 'White',
    stock: 250,
    reorderLevel: 70,
    image: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSKIkjS2xPZj96SP_2idOSlVs98i-v3dyRggjNFySSzbCoQfSDxWm8lmgGu&s=10',
    lastRestocked: '2026-11-04'
  },
  {
    id: 10,
    code: 'F010',
    name: 'Ceylon Sunflower',
    category: 'Sunflower',
    unitPrice: 270,
    color: 'Yellow',
    stock: 90,
    reorderLevel: 30,
    image: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRvZYqnWOFk3qQGCBg9vWpXyBVS5nOQoN9Y1vc8jc0BMI--BieVhlvRgvbt&s=10',
    lastRestocked: '2026-11-05'
  },
  {
    id: 11,
    code: 'F011',
    name: 'Dutch Garden Tulip',
    category: 'Tulip',
    unitPrice: 710,
    color: 'Red',
    stock: 75,
    reorderLevel: 35,
    image: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRKRzETOSu44v07ceKy8SB1A37lzrbn1vsbpxrS6RUm8LxdNRw7qYuergow&s=10',
    lastRestocked: '2026-11-04'
  },
  {
    id: 12,
    code: 'F012',
    name: 'Highland Hydrangea',
    category: 'Hydrangea',
    unitPrice: 1000,
    color: 'White',
    stock: 50,
    reorderLevel: 25,
    image: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRehG9NIkBW-Mi9U3Tf7l3VBrODUtdc8mu-iqQdMoKAwHu1DUnTsCh0Wm4&s=10',
    lastRestocked: '2026-11-03'
  },
  {
    id: 13,
    code: 'F013',
    name: 'Royal Peony',
    category: 'Peony',
    unitPrice: 1760,
    color: 'Pink',
    stock: 35,
    reorderLevel: 20,
    image: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRK284b9Wj96yHD-8a1dMkU9RVF7yKBsBiXnX52GSBu_s_bcYkM-qDlKHXy&s=10',
    lastRestocked: '2026-11-02'
  },
  {
    id: 14,
    code: 'F014',
    name: 'Standard Freesia',
    category: 'Freesia',
    unitPrice: 420,
    color: 'White',
    stock: 80,
    reorderLevel: 35,
    image: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTrRmutoRtCK1O1ZG34UTNwDecCprzyEemTzmNL2doI8Wk3f2h-Gw5yf10Q&s=10',
    lastRestocked: '2026-11-03'
  },
  {
    id: 15,
    code: 'F015',
    name: 'Bird of Paradise',
    category: 'Bird of Paradise',
    unitPrice: 800,
    color: 'Orange',
    stock: 65,
    reorderLevel: 30,
    image: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRRlgOeGnEHAFtrnItaMWudRItsdmYgbRd7qAy9bpPp2jikU8n_I4y5IZM&s=10',
    lastRestocked: '2026-11-01'
  },
  {
    id: 16,
    code: 'F016',
    name: 'Ranunculus Buttercup',
    category: 'Ranunculus',
    unitPrice: 995,
    color: 'Orange',
    stock: 55,
    reorderLevel: 25,
    image: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSGJxZf8HeJkEIjdPYpUCJJ3SKEnQfWmHNTWqIDpHcRaUxWDMgzJMIyQSc&s=10',
    lastRestocked: '2026-11-04'
  },
  {
    id: 17,
    code: 'F017',
    name: 'Fragrant Tuberose',
    category: 'Tuberose',
    unitPrice: 265,
    color: 'White',
    stock: 120,
    reorderLevel: 45,
    image: 'https://www.dutchgrown.com/cdn/shop/articles/Tuberose_789x_crop_center.jpg?v=1671195538',
    lastRestocked: '2026-11-02'
  },
  {
    id: 18,
    code: 'F018',
    name: 'Baby Blue Eucalyptus',
    category: 'Eucalyptus',
    unitPrice: 250,
    color: 'Green',
    stock: 175,
    reorderLevel: 50,
    image: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTiDQYrVEtnLKPOpvCTVq0uC3laB5YpDyul0vb9q9nHBPjOCZwJPd8zyM3y&s=10',
    lastRestocked: '2026-11-05'
  },
  {
    id: 19,
    code: 'F019',
    name: 'Peruvian Alstroemeria',
    category: 'Alstroemeria',
    unitPrice: 280,
    color: 'Pink',
    stock: 140,
    reorderLevel: 45,
    image: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSKwKVN94UCsBokXKaWZ5aKjcgG8mYR8zOehmCmlIsWHTrUxd6Efkwje9Q&s=10',
    lastRestocked: '2026-11-03'
  }
];

export default function Inventory() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isLiveConnected, setIsLiveConnected] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL'); // 'ALL' | 'IN_STOCK' | 'LOW_STOCK'
  const [toastMessage, setToastMessage] = useState(null);

  // Stock Adjustment Modal State
  const [adjustItem, setAdjustItem] = useState(null);
  const [adjustAmount, setAdjustAmount] = useState('');
  const [adjustAction, setAdjustAction] = useState('ADD'); // 'ADD' | 'SET'
  const [newReorderLevel, setNewReorderLevel] = useState('');

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // ── Fetch Live Inventory from MySQL ─────────────────────────────────────────
  useEffect(() => {
    let isMounted = true;
    const presetById = new Map(INITIAL_INVENTORY.map((p) => [p.id, p]));
    const fallbackImg = INITIAL_INVENTORY[0].image;

    const resolveImgUrl = (url, flowerId) => {
      if (url && typeof url === 'string' && url.trim()) {
        const trimmed = url.trim()
          .replace(/^http:\/\/(localhost|127\.0\.0\.1):5000\b/, 'http://localhost:5001');
        if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) return trimmed;
        return `http://localhost:5001${trimmed.startsWith('/') ? '' : '/'}${trimmed}`;
      }
      return presetById.get(flowerId)?.image || fallbackImg;
    };

    Promise.all([
      api.getInventory(),
      api.getFlowers().catch(() => null)
    ])
      .then(([invRes, flowersRes]) => {
        if (!isMounted) return;
        const rawList = Array.isArray(invRes?.data)
          ? invRes.data
          : Array.isArray(invRes?.inventory)
            ? invRes.inventory
            : [];

        const flowerList = Array.isArray(flowersRes?.flowers)
          ? flowersRes.flowers
          : Array.isArray(flowersRes?.data)
            ? flowersRes.data
            : [];
        const flowerMap = new Map(flowerList.map((f) => [f.flower_id ?? f.id, f]));

        if (invRes && invRes.success) {
          setIsLiveConnected(true);
          const mapped = rawList.map((d) => {
            const fid = Number(d.flower_id);
            const flowerInfo = flowerMap.get(fid);
            return {
              id: fid,
              inventoryId: d.inventory_id,
              code: `F${String(fid).padStart(3, '0')}`,
              name: d.flower_name || d.name || flowerInfo?.name || `Flower #${fid}`,
              category: d.category || flowerInfo?.category || 'General',
              unitPrice: Number(d.unit_price ?? flowerInfo?.unit_price ?? 0),
              color: d.color || flowerInfo?.color || 'Red',
              stock: Number(d.stock_quantity ?? 0),
              reorderLevel: Number(d.reorder_level ?? 50),
              lastRestocked: d.last_restocked ? String(d.last_restocked).slice(0, 10) : '—',
              supplierName: d.supplier_name || '—',
              image: resolveImgUrl(d.image_url || flowerInfo?.image_url, fid)
            };
          });
          setItems(mapped);
        }
      })
      .catch(() => {
        if (isMounted) {
          setIsLiveConnected(false);
          showToast('Failed to load live inventory from MySQL.');
        }
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => { isMounted = false; };
  }, []);

  // ── KPI Summary Calculations ────────────────────────────────────────────────
  const totalItems = items.length;
  const totalStockStems = items.reduce((acc, it) => acc + it.stock, 0);
  const lowStockCount = items.filter((it) => it.stock <= it.reorderLevel).length;
  const totalValuation = items.reduce((acc, it) => acc + it.stock * it.unitPrice, 0);

  // ── Filter & Search Logic ───────────────────────────────────────────────────
  const filteredItems = useMemo(() => {
    let list = [...items];

    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (it) =>
          it.name.toLowerCase().includes(q) ||
          it.category.toLowerCase().includes(q) ||
          it.code.toLowerCase().includes(q)
      );
    }

    if (statusFilter === 'LOW_STOCK') {
      list = list.filter((it) => it.stock <= it.reorderLevel);
    } else if (statusFilter === 'IN_STOCK') {
      list = list.filter((it) => it.stock > it.reorderLevel);
    }

    return list;
  }, [items, search, statusFilter]);

  // ── Open Adjust Modal ───────────────────────────────────────────────────────
  const handleOpenAdjust = (item) => {
    setAdjustItem(item);
    setAdjustAmount(50);
    setAdjustAction('ADD');
    setNewReorderLevel(item.reorderLevel);
  };

  // ── Save Stock Adjustment ───────────────────────────────────────────────────
  const handleSaveAdjustment = async (e) => {
    e.preventDefault();
    if (!adjustItem) return;

    const amount = parseInt(adjustAmount) || 0;
    const reorder = parseInt(newReorderLevel) || adjustItem.reorderLevel;
    let newQty = adjustItem.stock;

    if (adjustAction === 'ADD') {
      newQty = adjustItem.stock + amount;
    } else if (adjustAction === 'REDUCE') {
      newQty = Math.max(0, adjustItem.stock - amount);
    } else {
      newQty = Math.max(0, amount);
    }

    // Update MySQL Database
    try {
      await api.updateInventory(adjustItem.id, newQty, reorder);
      const today = new Date().toISOString().slice(0, 10);
      setItems((prev) =>
        prev.map((it) =>
          it.id === adjustItem.id
            ? { ...it, stock: newQty, reorderLevel: reorder, lastRestocked: today }
            : it
        )
      );
      showToast(`📦 Stock for "${adjustItem.name}" updated in MySQL Database!`);
    } catch {
      showToast(`⚠️ Failed to update "${adjustItem.name}" in MySQL Database.`);
    }

    setAdjustItem(null);
  };

  return (
    <div style={{ maxWidth: '1400px', margin: '0 auto', paddingBottom: '3rem' }}>
      {/* Toast Alert */}
      {toastMessage && (
        <div
          style={{
            position: 'fixed',
            top: '20px',
            right: '20px',
            zIndex: 9999,
            background: 'var(--pb-plum)',
            color: '#fff',
            padding: '0.8rem 1.25rem',
            borderRadius: '10px',
            boxShadow: '0 8px 24px rgba(0,0,0,0.18)',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            fontSize: '0.88rem',
            fontWeight: 600
          }}
        >
          <CheckCircle2 size={18} color="var(--pb-leaf)" />
          {toastMessage}
        </div>
      )}

      {/* ── Page Header ─────────────────────────────────────────── */}
      <PageHeader
        title="Inventory Management"
        subtitle="Track floriculture warehouse stock levels, reorder thresholds, and valuations"
      />

      {/* ── 4 Simple KPI Cards ──────────────────────────────────── */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '1rem',
          margin: '1.25rem 0 1.5rem 0'
        }}
      >
        <div
          style={{
            background: 'var(--pb-surface)',
            padding: '1.1rem 1.25rem',
            borderRadius: '12px',
            border: '1px solid var(--pb-border)',
            display: 'flex',
            alignItems: 'center',
            gap: '1rem'
          }}
        >
          <div
            style={{
              width: '44px',
              height: '44px',
              borderRadius: '10px',
              background: 'var(--pb-blush)',
              color: 'var(--pb-rose)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <Flower2 size={22} />
          </div>
          <div>
            <div style={{ fontSize: '0.75rem', color: 'var(--pb-text-muted)', fontWeight: 600 }}>Tracked Flowers</div>
            <div style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--pb-plum)' }}>{totalItems} Varieties</div>
          </div>
        </div>

        <div
          style={{
            background: 'var(--pb-surface)',
            padding: '1.1rem 1.25rem',
            borderRadius: '12px',
            border: '1px solid var(--pb-border)',
            display: 'flex',
            alignItems: 'center',
            gap: '1rem'
          }}
        >
          <div
            style={{
              width: '44px',
              height: '44px',
              borderRadius: '10px',
              background: '#DCFCE7',
              color: '#15803D',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <Package size={22} />
          </div>
          <div>
            <div style={{ fontSize: '0.75rem', color: 'var(--pb-text-muted)', fontWeight: 600 }}>Total Warehouse Stock</div>
            <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#15803D' }}>{totalStockStems.toLocaleString()} <span style={{ fontSize: '0.75rem', fontWeight: 500 }}>stems</span></div>
          </div>
        </div>

        <div
          style={{
            background: 'var(--pb-surface)',
            padding: '1.1rem 1.25rem',
            borderRadius: '12px',
            border: '1px solid var(--pb-border)',
            display: 'flex',
            alignItems: 'center',
            gap: '1rem'
          }}
        >
          <div
            style={{
              width: '44px',
              height: '44px',
              borderRadius: '10px',
              background: lowStockCount > 0 ? '#FEE2E2' : '#DCFCE7',
              color: lowStockCount > 0 ? '#DC2626' : '#15803D',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <AlertTriangle size={22} />
          </div>
          <div>
            <div style={{ fontSize: '0.75rem', color: 'var(--pb-text-muted)', fontWeight: 600 }}>Low Stock Alert</div>
            <div style={{ fontSize: '1.4rem', fontWeight: 800, color: lowStockCount > 0 ? '#DC2626' : '#15803D' }}>
              {lowStockCount} <span style={{ fontSize: '0.75rem', fontWeight: 500 }}>varieties</span>
            </div>
          </div>
        </div>

        <div
          style={{
            background: 'var(--pb-surface)',
            padding: '1.1rem 1.25rem',
            borderRadius: '12px',
            border: '1px solid var(--pb-border)',
            display: 'flex',
            alignItems: 'center',
            gap: '1rem'
          }}
        >
          <div
            style={{
              width: '44px',
              height: '44px',
              borderRadius: '10px',
              background: '#EFF6FF',
              color: '#2563EB',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <DollarSign size={22} />
          </div>
          <div>
            <div style={{ fontSize: '0.75rem', color: 'var(--pb-text-muted)', fontWeight: 600 }}>Total Inventory Value</div>
            <div style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--pb-plum)' }}>
              Rs. {(totalValuation / 1000).toFixed(1)}k
            </div>
          </div>
        </div>
      </div>

      {/* ── Search & Filter Controls ────────────────────────────── */}
      <div
        style={{
          background: 'var(--pb-surface)',
          padding: '0.85rem 1.15rem',
          borderRadius: '12px',
          border: '1px solid var(--pb-border)',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.85rem',
          marginBottom: '1.25rem'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flex: 1, minWidth: '240px' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              background: 'var(--pb-blush)',
              borderRadius: '8px',
              padding: '0.45rem 0.75rem',
              width: '100%',
              maxWidth: '320px'
            }}
          >
            <Search size={16} color="var(--pb-text-muted)" />
            <input
              type="text"
              placeholder="Search by flower name, code..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{
                border: 'none',
                background: 'transparent',
                outline: 'none',
                fontSize: '0.85rem',
                width: '100%',
                color: 'var(--pb-plum)'
              }}
            />
            {search && (
              <X
                size={14}
                style={{ cursor: 'pointer', color: 'var(--pb-text-muted)' }}
                onClick={() => setSearch('')}
              />
            )}
          </div>

          <span style={{ fontSize: '0.8rem', color: 'var(--pb-text-muted)', fontWeight: 600 }}>
            {filteredItems.length} items shown
          </span>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button
            type="button"
            onClick={() => setStatusFilter('ALL')}
            style={{
              padding: '0.4rem 0.8rem',
              borderRadius: '8px',
              border: statusFilter === 'ALL' ? '1.5px solid var(--pb-rose)' : '1px solid var(--pb-border)',
              background: statusFilter === 'ALL' ? 'var(--pb-blush)' : 'var(--pb-surface)',
              color: statusFilter === 'ALL' ? 'var(--pb-rose)' : 'var(--pb-text-body)',
              fontSize: '0.8rem',
              fontWeight: 700,
              cursor: 'pointer'
            }}
          >
            All Stock
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter('IN_STOCK')}
            style={{
              padding: '0.4rem 0.8rem',
              borderRadius: '8px',
              border: statusFilter === 'IN_STOCK' ? '1.5px solid #16A34A' : '1px solid var(--pb-border)',
              background: statusFilter === 'IN_STOCK' ? '#DCFCE7' : 'var(--pb-surface)',
              color: statusFilter === 'IN_STOCK' ? '#15803D' : 'var(--pb-text-body)',
              fontSize: '0.8rem',
              fontWeight: 700,
              cursor: 'pointer'
            }}
          >
            In Stock
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter('LOW_STOCK')}
            style={{
              padding: '0.4rem 0.8rem',
              borderRadius: '8px',
              border: statusFilter === 'LOW_STOCK' ? '1.5px solid #DC2626' : '1px solid var(--pb-border)',
              background: statusFilter === 'LOW_STOCK' ? '#FEE2E2' : 'var(--pb-surface)',
              color: statusFilter === 'LOW_STOCK' ? '#DC2626' : 'var(--pb-text-body)',
              fontSize: '0.8rem',
              fontWeight: 700,
              cursor: 'pointer'
            }}
          >
            Low Stock Alerts ({lowStockCount})
          </button>
        </div>
      </div>

      {/* ── Clean Inventory Table ───────────────────────────────── */}
      <div
        style={{
          background: 'var(--pb-surface)',
          borderRadius: '14px',
          border: '1px solid var(--pb-border)',
          overflow: 'hidden',
          boxShadow: '0 2px 8px rgba(0,0,0,0.03)'
        }}
      >
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.86rem' }}>
          <thead>
            <tr style={{ background: 'var(--pb-blush)', borderBottom: '1px solid var(--pb-border)', color: 'var(--pb-plum)' }}>
              <th style={{ padding: '0.85rem 1rem', fontWeight: 800 }}>Flower Variety</th>
              <th style={{ padding: '0.85rem 1rem', fontWeight: 800 }}>Category</th>
              <th style={{ padding: '0.85rem 1rem', fontWeight: 800 }}>Unit Price</th>
              <th style={{ padding: '0.85rem 1rem', fontWeight: 800 }}>Current Stock</th>
              <th style={{ padding: '0.85rem 1rem', fontWeight: 800 }}>Reorder Alert</th>
              <th style={{ padding: '0.85rem 1rem', fontWeight: 800 }}>Status</th>
              <th style={{ padding: '0.85rem 1rem', fontWeight: 800, textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan={7} style={{ padding: '2rem', textAlign: 'center', color: 'var(--pb-text-muted)', fontWeight: 600 }}>
                  Loading live inventory from MySQL...
                </td>
              </tr>
            )}
            {!loading && filteredItems.length === 0 && (
              <tr>
                <td colSpan={7} style={{ padding: '2rem', textAlign: 'center', color: 'var(--pb-text-muted)', fontWeight: 600 }}>
                  No inventory records found.
                </td>
              </tr>
            )}
            {filteredItems.map((item) => {
              const isLow = item.stock <= item.reorderLevel;
              const displayImg = item.image;

              return (
                <tr
                  key={item.id}
                  style={{
                    borderBottom: '1px solid var(--pb-border)',
                    background: isLow ? '#FFFBFB' : 'transparent',
                    transition: 'background 0.15s ease'
                  }}
                >
                  {/* Flower Name with round thumbnail */}
                  <td style={{ padding: '0.75rem 1rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <img
                        src={displayImg}
                        alt={item.name}
                        style={{ width: '42px', height: '42px', borderRadius: '8px', objectFit: 'cover', border: '1px solid var(--pb-border)', transition: 'opacity 0.2s ease' }}
                        onError={(e) => { e.target.src = 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRb_tvdU2RR7rFV9ocrmcpiq_vWvZi4YghL6L5H_Tw6p39WwvwkUaxhyow&s=10'; }}
                      />
                      <div>
                        <div style={{ fontWeight: 800, color: 'var(--pb-plum)' }}>{item.name}</div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '3px' }}>
                          <span style={{ fontSize: '0.72rem', color: 'var(--pb-text-muted)' }}>Code: {item.code}</span>
                        </div>
                      </div>
                    </div>
                  </td>

                  <td style={{ padding: '0.75rem 1rem', color: 'var(--pb-text-body)', fontWeight: 600 }}>
                    {item.category}
                  </td>

                  <td style={{ padding: '0.75rem 1rem', color: 'var(--pb-rose)', fontWeight: 800 }}>
                    Rs. {item.unitPrice}
                  </td>

                  <td style={{ padding: '0.75rem 1rem' }}>
                    <span style={{ fontSize: '1rem', fontWeight: 800, color: isLow ? '#DC2626' : '#15803D' }}>
                      {item.stock}
                    </span>
                    <span style={{ fontSize: '0.75rem', color: 'var(--pb-text-muted)' }}> stems</span>
                  </td>

                  <td style={{ padding: '0.75rem 1rem', color: 'var(--pb-text-muted)', fontWeight: 600 }}>
                    {item.reorderLevel} stems
                  </td>

                  <td style={{ padding: '0.75rem 1rem' }}>
                    <span
                      style={{
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        padding: '3px 8px',
                        borderRadius: '6px',
                        background: isLow ? '#FEE2E2' : '#DCFCE7',
                        color: isLow ? '#DC2626' : '#15803D'
                      }}
                    >
                      {isLow ? '⚠️ Low Stock' : '✓ Sufficient'}
                    </span>
                  </td>

                  <td style={{ padding: '0.75rem 1rem', textAlign: 'right' }}>
                    <button
                      type="button"
                      onClick={() => handleOpenAdjust(item)}
                      style={{
                        padding: '0.45rem 0.8rem',
                        background: 'var(--pb-blush)',
                        border: '1px solid var(--pb-border)',
                        borderRadius: '8px',
                        fontSize: '0.78rem',
                        fontWeight: 700,
                        color: 'var(--pb-plum)',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px'
                      }}
                    >
                      <Edit2 size={13} color="var(--pb-rose)" /> Adjust Stock
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* ── Adjust Stock Modal ──────────────────────────────────── */}
      {adjustItem && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.5)',
            zIndex: 9999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
            backdropFilter: 'blur(3px)'
          }}
          onClick={() => setAdjustItem(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: 'var(--pb-surface)',
              borderRadius: '16px',
              width: '100%',
              maxWidth: '420px',
              padding: '1.5rem',
              boxShadow: '0 20px 40px rgba(0,0,0,0.2)',
              border: '1.5px solid var(--pb-border)'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Package size={22} color="var(--pb-rose)" />
                <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--pb-plum)', margin: 0 }}>
                  Adjust Stock: {adjustItem.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setAdjustItem(null)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--pb-text-muted)' }}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveAdjustment} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <div
                style={{
                  background: 'var(--pb-blush)',
                  padding: '0.75rem',
                  borderRadius: '8px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}
              >
                <span style={{ fontSize: '0.82rem', color: 'var(--pb-text-muted)', fontWeight: 600 }}>Current Available Stock:</span>
                <span style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--pb-plum)' }}>{adjustItem.stock} stems</span>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: 'var(--pb-plum)', marginBottom: '4px' }}>
                  Adjustment Action
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '6px' }}>
                  <button
                    type="button"
                    onClick={() => setAdjustAction('ADD')}
                    style={{
                      padding: '0.5rem',
                      borderRadius: '8px',
                      border: adjustAction === 'ADD' ? '2px solid #16A34A' : '1px solid var(--pb-border)',
                      background: adjustAction === 'ADD' ? '#DCFCE7' : 'var(--pb-surface)',
                      color: adjustAction === 'ADD' ? '#15803D' : 'var(--pb-text-body)',
                      fontSize: '0.78rem',
                      fontWeight: 700,
                      cursor: 'pointer'
                    }}
                  >
                    + Restock
                  </button>

                  <button
                    type="button"
                    onClick={() => setAdjustAction('REDUCE')}
                    style={{
                      padding: '0.5rem',
                      borderRadius: '8px',
                      border: adjustAction === 'REDUCE' ? '2px solid #DC2626' : '1px solid var(--pb-border)',
                      background: adjustAction === 'REDUCE' ? '#FEE2E2' : 'var(--pb-surface)',
                      color: adjustAction === 'REDUCE' ? '#DC2626' : 'var(--pb-text-body)',
                      fontSize: '0.78rem',
                      fontWeight: 700,
                      cursor: 'pointer'
                    }}
                  >
                    - Waste/Loss
                  </button>

                  <button
                    type="button"
                    onClick={() => setAdjustAction('SET')}
                    style={{
                      padding: '0.5rem',
                      borderRadius: '8px',
                      border: adjustAction === 'SET' ? '2px solid var(--pb-rose)' : '1px solid var(--pb-border)',
                      background: adjustAction === 'SET' ? 'var(--pb-blush)' : 'var(--pb-surface)',
                      color: adjustAction === 'SET' ? 'var(--pb-rose)' : 'var(--pb-text-body)',
                      fontSize: '0.78rem',
                      fontWeight: 700,
                      cursor: 'pointer'
                    }}
                  >
                    = Set Exact
                  </button>
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: 'var(--pb-plum)', marginBottom: '4px' }}>
                  {adjustAction === 'ADD' ? 'Quantity to Add (Stems) *' : adjustAction === 'REDUCE' ? 'Quantity to Deduct (Stems) *' : 'New Exact Quantity (Stems) *'}
                </label>
                <input
                  type="number"
                  required
                  min="0"
                  value={adjustAmount}
                  onChange={(e) => setAdjustAmount(e.target.value)}
                  style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '8px', border: '1px solid var(--pb-border)', fontSize: '0.9rem', fontWeight: 700 }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: 'var(--pb-plum)', marginBottom: '4px' }}>
                  Reorder Alert Threshold (Stems)
                </label>
                <input
                  type="number"
                  min="10"
                  value={newReorderLevel}
                  onChange={(e) => setNewReorderLevel(e.target.value)}
                  style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '8px', border: '1px solid var(--pb-border)', fontSize: '0.85rem' }}
                />
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.5rem' }}>
                <Button variant="outline" size="sm" onClick={() => setAdjustItem(null)} style={{ flex: 1 }}>
                  Cancel
                </Button>
                <Button variant="primary" size="sm" type="submit" style={{ flex: 1 }}>
                  Save to Database
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
