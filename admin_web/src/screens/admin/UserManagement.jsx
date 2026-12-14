import React, { useState, useEffect, useCallback } from 'react';
import {
  Users,
  Activity,
  ShieldOff,
  Search,
  Download,
  UserPlus,
  Mail,
  Phone,
  Clock,
  Trash2,
  RefreshCw,
  X,
  CheckCircle,
  AlertCircle,
} from 'lucide-react';
import { api } from '../../api';
import PageHeader from '../../components/common/PageHeader';
import Button from '../../components/common/Button';

const ROLE_TABS = [
  { key: 'ALL', label: 'All' },
  { key: 'ADMIN', label: 'Admin' },
  { key: 'BUSINESS_OFFICER', label: 'Business Officer' },
  { key: 'CUSTOMER', label: 'Customer' },
  { key: 'SUPPLIER', label: 'Supplier' },
];

const ROLE_LABELS = {
  ADMIN: 'Admin',
  BUSINESS_OFFICER: 'Business Officer',
  SUPPLIER: 'Supplier',
  CUSTOMER: 'Customer',
};

const ROLE_BADGE_STYLES = {
  ADMIN: { background: 'rgba(192, 55, 107, 0.12)', color: '#c0376b', border: '1px solid rgba(192,55,107,0.25)' },
  BUSINESS_OFFICER: { background: 'rgba(124, 58, 237, 0.12)', color: '#7c3aed', border: '1px solid rgba(124,58,237,0.25)' },
  SUPPLIER: { background: 'rgba(5, 150, 105, 0.12)', color: '#059669', border: '1px solid rgba(5,150,105,0.25)' },
  CUSTOMER: { background: 'rgba(217, 119, 6, 0.12)', color: '#d97706', border: '1px solid rgba(217,119,6,0.25)' },
};

const ROLE_COLORS = {
  ADMIN: '#c0376b',
  BUSINESS_OFFICER: '#7c3aed',
  SUPPLIER: '#059669',
  CUSTOMER: '#d97706',
};

const STATUS_BADGE_STYLES = {
  ACTIVE: { background: 'rgba(5,150,105,0.1)', color: '#059669' },
  PENDING: { background: 'rgba(217,119,6,0.12)', color: '#d97706' },
  REJECTED: { background: 'rgba(220,38,38,0.1)', color: '#dc2626' },
};

function getInitials(name = '') {
  const parts = String(name).trim().split(/\s+/);
  if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  return String(name).slice(0, 2).toUpperCase() || 'U';
}

function formatDate(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-LK', { year: 'numeric', month: 'short', day: 'numeric' });
}

function KpiCard({ icon: Icon, label, value, iconBg, iconColor, valueColor }) {
  return (
    <div style={{
      background: 'var(--pb-surface)',
      border: '1px solid var(--pb-border)',
      borderRadius: 16,
      padding: '24px 28px',
      display: 'flex',
      alignItems: 'center',
      gap: 20,
      boxShadow: 'var(--pb-shadow)',
      flex: 1,
    }}>
      <div style={{
        width: 52,
        height: 52,
        borderRadius: 14,
        background: iconBg,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}>
        <Icon size={24} color={iconColor} strokeWidth={1.8} />
      </div>
      <div>
        <p style={{
          margin: 0,
          fontSize: 13,
          fontFamily: 'var(--pb-font-body)',
          color: '#888',
          fontWeight: 500,
          letterSpacing: '0.02em',
        }}>{label}</p>
        <p style={{
          margin: '4px 0 0',
          fontSize: 28,
          fontFamily: 'var(--pb-font-heading)',
          fontWeight: 700,
          color: valueColor || 'var(--pb-plum)',
          lineHeight: 1,
        }}>{value}</p>
      </div>
    </div>
  );
}

function UserCard({ user, busyId, onChangeStatus, onDelete }) {
  const roleKey = String(user.role || '').toUpperCase();
  const statusKey = String(user.status || 'ACTIVE').toUpperCase();
  const roleBadge = ROLE_BADGE_STYLES[roleKey] || {};
  const statusBadge = STATUS_BADGE_STYLES[statusKey] || STATUS_BADGE_STYLES.ACTIVE;
  const avatarColor = ROLE_COLORS[roleKey] || '#6b7280';
  const isActive = statusKey === 'ACTIVE';
  const isBusinessOfficer = roleKey === 'BUSINESS_OFFICER';
  const isBusy = busyId === user.user_id;

  return (
    <div
      style={{
        background: 'var(--pb-surface)',
        border: '1px solid var(--pb-border)',
        borderRadius: 16,
        padding: '20px 22px',
        boxShadow: 'var(--pb-shadow)',
        display: 'flex',
        flexDirection: 'column',
        gap: 14,
        transition: 'box-shadow 0.2s, transform 0.2s',
        opacity: isActive ? 1 : 0.82,
      }}
      onMouseEnter={e => {
        e.currentTarget.style.boxShadow = '0 6px 24px rgba(192,55,107,0.12)';
        e.currentTarget.style.transform = 'translateY(-2px)';
      }}
      onMouseLeave={e => {
        e.currentTarget.style.boxShadow = 'var(--pb-shadow)';
        e.currentTarget.style.transform = 'translateY(0)';
      }}
    >
      {/* Top row: avatar + name + role + status */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
        <div style={{
          width: 46,
          height: 46,
          borderRadius: '50%',
          background: avatarColor,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
          boxShadow: `0 2px 8px ${avatarColor}44`,
          fontFamily: 'var(--pb-font-heading)',
          fontWeight: 700,
          fontSize: 16,
          color: '#fff',
          letterSpacing: '0.04em',
        }}>
          {getInitials(user.name)}
        </div>

        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span style={{
              fontFamily: 'var(--pb-font-heading)',
              fontWeight: 700,
              fontSize: 16,
              color: 'var(--pb-plum)',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}>{user.name}</span>
            <span style={{
              fontSize: 11,
              fontWeight: 600,
              fontFamily: 'var(--pb-font-body)',
              padding: '2px 10px',
              borderRadius: 20,
              letterSpacing: '0.02em',
              ...roleBadge,
            }}>
              {ROLE_LABELS[roleKey] || roleKey}
            </span>
          </div>
          {(user.supplier_name && String(user.supplier_name).trim().toLowerCase() !== String(user.name || '').trim().toLowerCase()) && (
            <div style={{
              marginTop: 3,
              fontSize: 12.5,
              fontWeight: 600,
              color: '#059669',
              fontFamily: 'var(--pb-font-body)',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}>
              {user.supplier_name}{user.supplier_city ? ` • ${user.supplier_city}` : ''}
            </div>
          )}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            marginTop: 4,
            fontSize: 13,
            color: '#777',
            fontFamily: 'var(--pb-font-body)',
          }}>
            <Mail size={13} color="#aaa" strokeWidth={1.8} />
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user.email}</span>
          </div>
          {(user.phone || user.officer_contact) && (
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              marginTop: 2,
              fontSize: 12,
              color: '#888',
              fontFamily: 'var(--pb-font-body)',
            }}>
              <Phone size={12} color="#aaa" strokeWidth={1.8} />
              <span>{user.phone || user.officer_contact}</span>
            </div>
          )}
        </div>

        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          padding: '4px 12px',
          borderRadius: 20,
          background: statusBadge.background,
          color: statusBadge.color,
          fontSize: 12,
          fontWeight: 700,
          fontFamily: 'var(--pb-font-body)',
          flexShrink: 0,
        }}>
          <span style={{
            width: 7,
            height: 7,
            borderRadius: '50%',
            background: statusBadge.color,
            display: 'inline-block',
          }} />
          {statusKey}
        </div>
      </div>

      {/* Bottom row: joined date + actions */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingTop: 12,
        borderTop: '1px solid var(--pb-border)',
        gap: 8,
        flexWrap: 'wrap',
      }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          fontSize: 12,
          color: '#999',
          fontFamily: 'var(--pb-font-body)',
        }}>
          <Clock size={12} color="#bbb" strokeWidth={1.8} />
          <span>Joined: <strong style={{ color: '#666', fontWeight: 500 }}>{formatDate(user.created_at)}</strong></span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {statusKey !== 'ACTIVE' && (
            <button
              disabled={isBusy}
              onClick={() => onChangeStatus(user, 'ACTIVE')}
              style={{
                padding: '5px 12px',
                borderRadius: 8,
                fontSize: 12,
                fontWeight: 600,
                fontFamily: 'var(--pb-font-body)',
                cursor: isBusy ? 'wait' : 'pointer',
                border: '1px solid rgba(5,150,105,0.35)',
                background: 'rgba(5,150,105,0.06)',
                color: '#059669',
              }}
            >
              Activate
            </button>
          )}
          {statusKey === 'ACTIVE' && !isBusinessOfficer && (
            <button
              disabled={isBusy}
              onClick={() => onChangeStatus(user, 'REJECTED')}
              style={{
                padding: '5px 12px',
                borderRadius: 8,
                fontSize: 12,
                fontWeight: 600,
                fontFamily: 'var(--pb-font-body)',
                cursor: isBusy ? 'wait' : 'pointer',
                border: '1px solid rgba(220,38,38,0.35)',
                background: 'rgba(220,38,38,0.06)',
                color: '#dc2626',
              }}
            >
              Reject / Disable
            </button>
          )}
          {!isBusinessOfficer && (
            <button
              disabled={isBusy}
              onClick={() => onDelete(user)}
              title="Delete user"
              style={{
                padding: '5px 10px',
                borderRadius: 8,
                fontSize: 12,
                fontWeight: 600,
                fontFamily: 'var(--pb-font-body)',
                cursor: isBusy ? 'wait' : 'pointer',
                border: '1px solid rgba(107,114,128,0.3)',
                background: 'transparent',
                color: '#6b7280',
                display: 'flex',
                alignItems: 'center',
                gap: 4,
              }}
            >
              <Trash2 size={13} /> Delete
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default function UserManagement() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [activeTab, setActiveTab] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [toast, setToast] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newAdmin, setNewAdmin] = useState({ name: '', email: '', phone: '', password: '' });

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  const loadUsers = useCallback(async () => {
    setLoading(true);
    const res = await api.getUsers();
    if (res.success && Array.isArray(res.data)) {
      setUsers(res.data);
    } else {
      showToast(res.message || 'Failed to load users from database', 'error');
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleChangeStatus = async (user, nextStatus) => {
    setBusyId(user.user_id);
    const res = await api.updateUserStatus(user.user_id, nextStatus);
    setBusyId(null);
    if (res.success) {
      setUsers(prev => prev.map(u => (u.user_id === user.user_id ? { ...u, status: nextStatus } : u)));
      showToast(`${user.name} status updated to ${nextStatus}`);
    } else {
      showToast(res.message || 'Failed to update status', 'error');
    }
  };

  const handleDelete = async (user) => {
    if (!window.confirm(`Delete user "${user.name}" (${user.email})?`)) return;
    setBusyId(user.user_id);
    const res = await api.deleteUser(user.user_id);
    setBusyId(null);
    if (res.success) {
      setUsers(prev => prev.filter(u => u.user_id !== user.user_id));
      showToast(`${user.name} deleted`);
    } else {
      showToast(res.message || 'Could not delete user', 'error');
    }
  };

  const handleCreateAdmin = async (e) => {
    e.preventDefault();
    setCreating(true);
    const res = await api.createUser({ ...newAdmin, role: 'ADMIN' });
    setCreating(false);
    if (res.success) {
      showToast('New Admin account created');
      setShowAddModal(false);
      setNewAdmin({ name: '', email: '', phone: '', password: '' });
      loadUsers();
    } else {
      showToast(res.message || 'Failed to create Admin', 'error');
    }
  };

  const handleExportCsv = () => {
    const headers = ['User ID', 'Name', 'Email', 'Phone', 'Role', 'Status', 'Joined'];
    const rows = filteredUsers.map(u => [
      u.user_id,
      `"${String(u.name || '').replace(/"/g, '""')}"`,
      u.email,
      `"${String(u.phone || '').replace(/"/g, '""')}"`,
      u.role,
      u.status,
      formatDate(u.created_at),
    ]);
    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'petalio-users.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredUsers = users.filter(u => {
    const matchRole = activeTab === 'ALL' || String(u.role || '').toUpperCase() === activeTab;
    const term = searchTerm.toLowerCase();
    const matchSearch =
      !term ||
      String(u.name || '').toLowerCase().includes(term) ||
      String(u.supplier_name || '').toLowerCase().includes(term) ||
      String(u.email || '').toLowerCase().includes(term) ||
      String(u.role || '').toLowerCase().includes(term);
    return matchRole && matchSearch;
  });

  const totalUsers = users.length;
  const activeUsers = users.filter(u => String(u.status).toUpperCase() === 'ACTIVE').length;
  const pendingOrRejected = users.filter(u => String(u.status).toUpperCase() !== 'ACTIVE').length;

  return (
    <div style={{ minHeight: '100vh', background: 'var(--pb-tint)', fontFamily: 'var(--pb-font-body)' }}>
      <PageHeader
        title="User Management"
        subtitle="Live database accounts across Admin, Business Officer, Customers & Suppliers"
        rightContent={
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <Button variant="outline" icon={<RefreshCw size={15} />} onClick={loadUsers}>
              Refresh
            </Button>
            <Button variant="outline" icon={<Download size={15} strokeWidth={2} />} onClick={handleExportCsv}>
              Export CSV
            </Button>
            <Button
              variant="primary"
              icon={<UserPlus size={15} strokeWidth={2} />}
              style={{ background: 'var(--pb-rose)', color: '#fff' }}
              onClick={() => setShowAddModal(true)}
            >
              Add Admin
            </Button>
          </div>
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
        {/* KPI Cards */}
        <div style={{ display: 'flex', gap: 20, marginBottom: 32 }}>
          <KpiCard
            icon={Users}
            label="Total Registered Users"
            value={totalUsers.toLocaleString()}
            iconBg="rgba(192,55,107,0.1)"
            iconColor="var(--pb-rose)"
            valueColor="var(--pb-plum)"
          />
          <KpiCard
            icon={Activity}
            label="Active Accounts"
            value={activeUsers.toLocaleString()}
            iconBg="rgba(5,150,105,0.1)"
            iconColor="#059669"
            valueColor="#059669"
          />
          <KpiCard
            icon={ShieldOff}
            label="Pending / Rejected"
            value={pendingOrRejected}
            iconBg="rgba(217,119,6,0.1)"
            iconColor="#d97706"
            valueColor="#d97706"
          />
        </div>

        {/* Filter Bar */}
        <div style={{
          background: 'var(--pb-surface)',
          border: '1px solid var(--pb-border)',
          borderRadius: 16,
          padding: '18px 22px',
          marginBottom: 28,
          boxShadow: 'var(--pb-shadow)',
          display: 'flex',
          flexDirection: 'column',
          gap: 16,
        }}>
          <div style={{ position: 'relative' }}>
            <Search
              size={16}
              color="#aaa"
              strokeWidth={2}
              style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}
            />
            <input
              type="text"
              placeholder="Search by name, email or role…"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              style={{
                width: '100%',
                boxSizing: 'border-box',
                paddingLeft: 40,
                paddingRight: 16,
                paddingTop: 10,
                paddingBottom: 10,
                border: '1.5px solid var(--pb-border)',
                borderRadius: 10,
                fontSize: 14,
                fontFamily: 'var(--pb-font-body)',
                color: 'var(--pb-plum)',
                background: 'var(--pb-tint)',
                outline: 'none',
              }}
            />
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {ROLE_TABS.map(tab => {
              const isSelected = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  style={{
                    padding: '6px 18px',
                    borderRadius: 20,
                    fontSize: 13,
                    fontWeight: isSelected ? 700 : 500,
                    fontFamily: 'var(--pb-font-body)',
                    cursor: 'pointer',
                    border: isSelected ? '1.5px solid var(--pb-rose)' : '1.5px solid var(--pb-border)',
                    background: isSelected ? 'var(--pb-rose)' : 'transparent',
                    color: isSelected ? '#fff' : '#666',
                    transition: 'all 0.15s',
                  }}
                >
                  {tab.label}
                </button>
              );
            })}
            <span style={{
              marginLeft: 'auto',
              fontSize: 13,
              fontFamily: 'var(--pb-font-body)',
              color: '#999',
              alignSelf: 'center',
            }}>
              {filteredUsers.length} user{filteredUsers.length !== 1 ? 's' : ''}
            </span>
          </div>
        </div>

        {/* User Grid */}
        {loading ? (
          <div style={{ textAlign: 'center', padding: '64px 24px', color: '#888' }}>
            Loading users from database…
          </div>
        ) : filteredUsers.length > 0 ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 20 }}>
            {filteredUsers.map(user => (
              <UserCard
                key={user.user_id}
                user={user}
                busyId={busyId}
                onChangeStatus={handleChangeStatus}
                onDelete={handleDelete}
              />
            ))}
          </div>
        ) : (
          <div style={{ textAlign: 'center', padding: '64px 24px', color: '#aaa' }}>
            <Users size={48} color="#ddd" strokeWidth={1.2} style={{ marginBottom: 16 }} />
            <p style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>No users found</p>
            <p style={{ margin: '6px 0 0', fontSize: 13 }}>Try adjusting your search or filter.</p>
          </div>
        )}
      </div>

      {/* Add Admin Modal */}
      {showAddModal && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(15,23,42,0.45)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9998,
          padding: 16,
        }}>
          <div style={{
            background: '#fff',
            borderRadius: 18,
            width: '100%',
            maxWidth: 440,
            padding: 28,
            boxShadow: '0 20px 50px rgba(0,0,0,0.2)',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
              <h3 style={{ margin: 0, fontFamily: 'var(--pb-font-heading)', color: 'var(--pb-plum)' }}>
                Create Admin Account
              </h3>
              <button
                onClick={() => setShowAddModal(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#666' }}
              >
                <X size={20} />
              </button>
            </div>
            <p style={{ fontSize: 12, color: '#666', marginTop: 0, marginBottom: 18 }}>
              Note: The system has one dedicated Business Officer account, so only Admin accounts are created here.
            </p>
            <form onSubmit={handleCreateAdmin} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <input
                required
                placeholder="Full Name"
                value={newAdmin.name}
                onChange={e => setNewAdmin(s => ({ ...s, name: e.target.value }))}
                style={{ padding: '10px 14px', borderRadius: 10, border: '1px solid var(--pb-border)', fontSize: 14 }}
              />
              <input
                required
                type="email"
                placeholder="Email Address"
                value={newAdmin.email}
                onChange={e => setNewAdmin(s => ({ ...s, email: e.target.value }))}
                style={{ padding: '10px 14px', borderRadius: 10, border: '1px solid var(--pb-border)', fontSize: 14 }}
              />
              <input
                placeholder="Phone (+94 ...)"
                value={newAdmin.phone}
                onChange={e => setNewAdmin(s => ({ ...s, phone: e.target.value }))}
                style={{ padding: '10px 14px', borderRadius: 10, border: '1px solid var(--pb-border)', fontSize: 14 }}
              />
              <input
                required
                type="password"
                minLength={6}
                placeholder="Temporary Password (min 6 chars)"
                value={newAdmin.password}
                onChange={e => setNewAdmin(s => ({ ...s, password: e.target.value }))}
                style={{ padding: '10px 14px', borderRadius: 10, border: '1px solid var(--pb-border)', fontSize: 14 }}
              />
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 8 }}>
                <Button type="button" variant="outline" onClick={() => setShowAddModal(false)}>Cancel</Button>
                <Button type="submit" variant="primary" disabled={creating} style={{ background: 'var(--pb-rose)', color: '#fff' }}>
                  {creating ? 'Creating…' : 'Create Admin'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
