import React, { useState, useEffect, useCallback } from 'react';
import PageHeader from '../../components/common/PageHeader';
import Button from '../../components/common/Button';
import { api } from '../../api';
import {
  UserPlus,
  Users,
  Activity,
  Calendar,
  X,
  Mail,
  Phone,
  ShieldCheck,
  RefreshCw,
  Trash2,
  CheckCircle,
  AlertCircle,
} from 'lucide-react';

function getInitials(name = '') {
  const parts = String(name).trim().split(/\s+/);
  if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  return String(name).slice(0, 2).toUpperCase() || 'S';
}

function formatDate(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-LK', { year: 'numeric', month: 'short', day: 'numeric' });
}

const roleBadgeStyle = (role) => {
  const map = {
    ADMIN: { background: 'rgba(192,55,107,0.12)', color: '#c0376b', border: '1px solid rgba(192,55,107,0.3)' },
    BUSINESS_OFFICER: { background: 'rgba(124,58,237,0.12)', color: '#7c3aed', border: '1px solid rgba(124,58,237,0.3)' },
  };
  return map[role] || { background: '#f3f4f6', color: '#6b7280', border: '1px solid #e5e7eb' };
};

const KpiCard = ({ icon: Icon, label, value, iconBg, iconColor }) => (
  <div style={{
    background: 'var(--pb-surface)',
    border: '1px solid var(--pb-border)',
    borderRadius: 16,
    padding: '20px 24px',
    display: 'flex',
    alignItems: 'center',
    gap: 18,
    boxShadow: 'var(--pb-shadow)',
  }}>
    <div style={{
      width: 52, height: 52, borderRadius: 14,
      background: iconBg,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      flexShrink: 0,
    }}>
      <Icon size={24} color={iconColor} />
    </div>
    <div>
      <div style={{ fontSize: 28, fontWeight: 700, fontFamily: 'var(--pb-font-heading)', color: 'var(--pb-plum)', lineHeight: 1 }}>
        {value}
      </div>
      <div style={{ fontSize: 13, color: '#6b7280', marginTop: 4, fontFamily: 'var(--pb-font-body)' }}>
        {label}
      </div>
    </div>
  </div>
);

const StaffCard = ({ member, busyId, onChangeStatus, onDelete }) => {
  const roleKey = String(member.role || '').toUpperCase();
  const statusKey = String(member.status || 'ACTIVE').toUpperCase();
  const isActive = statusKey === 'ACTIVE';
  const isBusinessOfficer = roleKey === 'BUSINESS_OFFICER';
  const badge = roleBadgeStyle(roleKey);
  const avatarColor = isBusinessOfficer ? '#7c3aed' : '#c0376b';
  const isBusy = busyId === member.user_id;

  return (
    <div style={{
      background: 'var(--pb-surface)',
      border: '1px solid var(--pb-border)',
      borderRadius: 20,
      padding: '28px 20px 20px',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      boxShadow: 'var(--pb-shadow)',
      position: 'relative',
    }}>
      <div
        title={statusKey}
        style={{
          position: 'absolute', top: 18, right: 18,
          width: 11, height: 11, borderRadius: '50%',
          background: isActive ? '#22c55e' : '#ef4444',
          border: '2px solid #fff',
          boxShadow: isActive ? '0 0 0 3px rgba(34,197,94,0.18)' : 'none',
        }}
      />

      <div style={{
        width: 68, height: 68, borderRadius: '50%',
        background: avatarColor,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: 24, fontWeight: 700, color: '#fff',
        fontFamily: 'var(--pb-font-heading)',
        marginBottom: 14,
        boxShadow: `0 4px 14px ${avatarColor}55`,
        letterSpacing: 1,
      }}>
        {getInitials(member.name)}
      </div>

      <div style={{
        fontSize: 17, fontWeight: 700,
        fontFamily: 'var(--pb-font-heading)',
        color: 'var(--pb-plum)',
        marginBottom: 8,
        textAlign: 'center',
      }}>
        {member.name}
      </div>

      <span style={{
        fontSize: 11,
        fontWeight: 600,
        padding: '3px 12px',
        borderRadius: 99,
        marginBottom: 12,
        ...badge,
      }}>
        {isBusinessOfficer ? 'Business Officer (Dedicated)' : 'Administrator'}
      </span>

      <div style={{ fontSize: 13, color: '#6b7280', display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
        <Mail size={13} color="#9ca3af" />
        <span>{member.email}</span>
      </div>

      {(member.phone || member.officer_contact) && (
        <div style={{ fontSize: 12, color: '#6b7280', display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
          <Phone size={12} color="#9ca3af" />
          <span>{member.phone || member.officer_contact}</span>
        </div>
      )}

      <div style={{ fontSize: 12, color: '#9ca3af', display: 'flex', alignItems: 'center', gap: 6, marginBottom: 16 }}>
        <Calendar size={12} />
        <span>
          {isBusinessOfficer && member.assigned_date
            ? `Assigned ${formatDate(member.assigned_date)}`
            : `Joined ${formatDate(member.created_at)}`}
        </span>
      </div>

      <div style={{
        width: '100%',
        paddingTop: 14,
        borderTop: '1px solid var(--pb-border)',
        display: 'flex',
        justifyContent: 'center',
        gap: 8,
      }}>
        {isBusinessOfficer ? (
          <span style={{ fontSize: 12, color: '#7c3aed', fontWeight: 600 }}>
            Single-Seat Operational Role
          </span>
        ) : (
          <>
            <button
              disabled={isBusy}
              onClick={() => onChangeStatus(member, isActive ? 'REJECTED' : 'ACTIVE')}
              style={{
                padding: '6px 14px',
                borderRadius: 8,
                fontSize: 12,
                fontWeight: 600,
                cursor: isBusy ? 'wait' : 'pointer',
                border: isActive ? '1px solid rgba(220,38,38,0.3)' : '1px solid rgba(5,150,105,0.3)',
                background: isActive ? 'rgba(220,38,38,0.06)' : 'rgba(5,150,105,0.06)',
                color: isActive ? '#dc2626' : '#059669',
              }}
            >
              {isActive ? 'Disable' : 'Activate'}
            </button>
            <button
              disabled={isBusy}
              onClick={() => onDelete(member)}
              style={{
                padding: '6px 10px',
                borderRadius: 8,
                fontSize: 12,
                fontWeight: 600,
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
          </>
        )}
      </div>
    </div>
  );
};

export default function StaffManagement() {
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const [toast, setToast] = useState(null);
  const [newAdmin, setNewAdmin] = useState({ name: '', email: '', phone: '', password: '' });

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  const loadStaff = useCallback(async () => {
    setLoading(true);
    const res = await api.getUsers();
    if (res.success && Array.isArray(res.data)) {
      const internal = res.data.filter(u =>
        ['ADMIN', 'BUSINESS_OFFICER'].includes(String(u.role || '').toUpperCase())
      );
      setStaff(internal);
    } else {
      showToast(res.message || 'Failed to load staff', 'error');
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadStaff();
  }, [loadStaff]);

  const handleChangeStatus = async (member, nextStatus) => {
    setBusyId(member.user_id);
    const res = await api.updateUserStatus(member.user_id, nextStatus);
    setBusyId(null);
    if (res.success) {
      setStaff(prev => prev.map(m => (m.user_id === member.user_id ? { ...m, status: nextStatus } : m)));
      showToast(`${member.name} updated to ${nextStatus}`);
    } else {
      showToast(res.message || 'Failed to update status', 'error');
    }
  };

  const handleDelete = async (member) => {
    if (!window.confirm(`Delete Admin "${member.name}"?`)) return;
    setBusyId(member.user_id);
    const res = await api.deleteUser(member.user_id);
    setBusyId(null);
    if (res.success) {
      setStaff(prev => prev.filter(m => m.user_id !== member.user_id));
      showToast(`${member.name} removed`);
    } else {
      showToast(res.message || 'Failed to delete staff', 'error');
    }
  };

  const handleCreateAdmin = async (e) => {
    e.preventDefault();
    setCreating(true);
    const res = await api.createUser({ ...newAdmin, role: 'ADMIN' });
    setCreating(false);
    if (res.success) {
      showToast('Admin account created');
      setShowAddModal(false);
      setNewAdmin({ name: '', email: '', phone: '', password: '' });
      loadStaff();
    } else {
      showToast(res.message || 'Failed to create Admin', 'error');
    }
  };

  const activeCount = staff.filter(s => String(s.status).toUpperCase() === 'ACTIVE').length;
  const officerCount = staff.filter(s => String(s.role).toUpperCase() === 'BUSINESS_OFFICER').length;

  return (
    <div style={{ minHeight: '100vh', background: 'var(--pb-tint)', fontFamily: 'var(--pb-font-body)' }}>
      <PageHeader
        title="Staff Management"
        subtitle="Internal Admin & Dedicated Business Officer accounts from the live database"
        rightContent={
          <div style={{ display: 'flex', gap: 10 }}>
            <Button variant="outline" icon={<RefreshCw size={15} />} onClick={loadStaff}>
              Refresh
            </Button>
            <Button
              variant="primary"
              icon={<UserPlus size={15} />}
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

      <div style={{ padding: '32px 36px', maxWidth: 1280, margin: '0 auto' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 20, marginBottom: 32 }}>
          <KpiCard icon={Users} label="Total Internal Staff" value={staff.length} iconBg="rgba(192,55,107,0.1)" iconColor="var(--pb-rose)" />
          <KpiCard icon={Activity} label="Active Staff" value={activeCount} iconBg="rgba(5,150,105,0.1)" iconColor="#059669" />
          <KpiCard icon={ShieldCheck} label="Business Officer (Single Seat)" value={officerCount} iconBg="rgba(124,58,237,0.1)" iconColor="#7c3aed" />
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '64px 24px', color: '#888' }}>
            Loading staff records…
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 22 }}>
            {staff.map(member => (
              <StaffCard
                key={member.user_id}
                member={member}
                busyId={busyId}
                onChangeStatus={handleChangeStatus}
                onDelete={handleDelete}
              />
            ))}
          </div>
        )}
      </div>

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
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h3 style={{ margin: 0, fontFamily: 'var(--pb-font-heading)', color: 'var(--pb-plum)' }}>
                Add Administrator
              </h3>
              <button onClick={() => setShowAddModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#666' }}>
                <X size={20} />
              </button>
            </div>
            <p style={{ fontSize: 12, color: '#666', marginTop: 0, marginBottom: 16 }}>
              Only one Business Officer exists in the system (no additional Business Officer registration needed).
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
                placeholder="Contact Number"
                value={newAdmin.phone}
                onChange={e => setNewAdmin(s => ({ ...s, phone: e.target.value }))}
                style={{ padding: '10px 14px', borderRadius: 10, border: '1px solid var(--pb-border)', fontSize: 14 }}
              />
              <input
                required
                type="password"
                minLength={6}
                placeholder="Password (min 6 chars)"
                value={newAdmin.password}
                onChange={e => setNewAdmin(s => ({ ...s, password: e.target.value }))}
                style={{ padding: '10px 14px', borderRadius: 10, border: '1px solid var(--pb-border)', fontSize: 14 }}
              />
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 6 }}>
                <Button type="button" variant="outline" onClick={() => setShowAddModal(false)}>Cancel</Button>
                <Button type="submit" variant="primary" disabled={creating} style={{ background: 'var(--pb-rose)', color: '#fff' }}>
                  {creating ? 'Saving…' : 'Create Admin'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
