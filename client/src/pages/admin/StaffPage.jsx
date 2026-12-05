import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Edit2,
  Eye,
  EyeOff,
  KeyRound,
  Mail,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  UserCog,
} from 'lucide-react';
import { PermissionMatrix } from '../../components/admin/PermissionMatrix';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Modal } from '../../components/ui/Modal';
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/StateViews';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { useToast } from '../../context/ToastContext';
import {
  deleteStaffRecord,
  listRolePermissions,
  listStaffActivityLogs,
  listStaffRecords,
  resendStaffInvitation,
  saveStaffRecord,
  STAFF_ROLE_OPTIONS,
  toggleStaffActive,
  updateRolePermissions,
} from '../../services/staffService';
import { formatDate, formatDateTime } from '../../utils/formatters';
import {
  computeEffectivePermissions,
  DEFAULT_ROLE_PERMISSIONS,
  formatRoleLabel,
  STAFF_OPERATIONAL_ROLES,
} from '../../utils/rbac';
import { validateStaffRecord } from '../../utils/validators';

function getEffectiveInvitationStatus(staff) {
  const raw = staff.invitation_status || (staff.profile_id ? 'activated' : 'pending_activation');
  if (
    raw === 'invitation_sent' &&
    staff.invitation_expires_at &&
    new Date(staff.invitation_expires_at).getTime() < Date.now()
  ) {
    return 'expired';
  }
  return raw;
}

const INITIAL_STAFF = {
  full_name: '',
  email: '',
  phone: '',
  password: '',
  confirm_password: '',
  assigned_role: 'order_staff',
  permissions: [],
  revoked_permissions: [],
  is_active: true,
  notes: '',
};

export function StaffPage({ initialTab = 'list' }) {
  const toast = useToast();
  const [tab, setTab] = useState(initialTab);
  const [staff, setStaff] = useState([]);
  const [rolePermsMap, setRolePermsMap] = useState(DEFAULT_ROLE_PERMISSIONS);
  const [activityLogs, setActivityLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  // Filters
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Add/Edit Modal or Tab Form
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(INITIAL_STAFF);
  const [formErrors, setFormErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);

  // View / Permissions / Delete Modals
  const [viewing, setViewing] = useState(null);
  const [permModalStaff, setPermModalStaff] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  // Role Permissions Editor
  const [selectedRoleTab, setSelectedRoleTab] = useState('manager');
  const [editingRolePerms, setEditingRolePerms] = useState([]);

  useEffect(() => {
    setTab(initialTab);
    if (initialTab === 'new') {
      setEditing(null);
      setForm(INITIAL_STAFF);
      setFormErrors({});
    }
  }, [initialTab]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [items, roleRows, logs] = await Promise.all([
        listStaffRecords(),
        listRolePermissions(),
        listStaffActivityLogs(50).catch(() => []),
      ]);
      setStaff(items);
      const nextMap = { ...DEFAULT_ROLE_PERMISSIONS };
      for (const r of roleRows) {
        if (Array.isArray(r.permissions)) {
          nextMap[r.role_name] = r.permissions;
        }
      }
      setRolePermsMap(nextMap);
      setEditingRolePerms(nextMap[selectedRoleTab] || []);
      setActivityLogs(logs);
    } catch (err) {
      setError(err.message || 'Failed to load staff management data.');
    } finally {
      setLoading(false);
    }
  }, [selectedRoleTab]);

  useEffect(() => {
    load();
  }, [load]);

  const filteredStaff = useMemo(() => {
    return staff.filter((s) => {
      if (roleFilter && s.assigned_role !== roleFilter) return false;
      if (statusFilter === 'active' && !s.is_active) return false;
      if (statusFilter === 'inactive' && s.is_active) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const hit =
          s.full_name?.toLowerCase().includes(q) ||
          s.email?.toLowerCase().includes(q) ||
          s.staff_code?.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [staff, roleFilter, statusFilter, search]);

  const toggleStaffOverridePerm = (permKey, targetForm, setTargetForm) => {
    const defaults = rolePermsMap[targetForm.assigned_role] || [];
    const inDefault = defaults.includes(permKey);
    const added = new Set(targetForm.permissions || []);
    const revoked = new Set(targetForm.revoked_permissions || []);

    const currentlyEffective = (inDefault || added.has(permKey)) && !revoked.has(permKey);

    if (currentlyEffective) {
      if (inDefault) {
        revoked.add(permKey);
      }
      added.delete(permKey);
    } else {
      revoked.delete(permKey);
      if (!inDefault) {
        added.add(permKey);
      }
    }

    setTargetForm((prev) => ({
      ...prev,
      permissions: Array.from(added),
      revoked_permissions: Array.from(revoked),
    }));
  };

  const handleSaveStaff = async (e) => {
    e.preventDefault();
    const errs = validateStaffRecord(form, { requirePassword: !editing });
    if (Object.keys(errs).length > 0) {
      setFormErrors(errs);
      return;
    }

    setSaving(true);
    try {
      const res = await saveStaffRecord(form, editing?.id || null);
      if (res.createdWithPassword) {
        if (res.needsEmailConfirm) {
          toast.success(
            `Staff account created! ${form.email} must confirm their email before signing in at /staff/login.`
          );
        } else {
          toast.success(
            `Staff account created and activated! They can sign in at /staff/login.`
          );
        }
      } else if (res.warning) {
        toast.info(res.warning);
      } else if (res.invited) {
        toast.success(`Staff account created and invitation sent to ${form.email}.`);
      } else {
        toast.success(editing ? 'Staff record updated.' : 'Staff record created.');
      }
      setModalOpen(false);
      setPermModalStaff(null);
      if (tab === 'new') {
        setForm(INITIAL_STAFF);
        setTab('list');
      }
      await load();
    } catch (err) {
      toast.error(err.message || 'Unable to save staff record.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveRoleDefaults = async () => {
    setSaving(true);
    try {
      await updateRolePermissions(selectedRoleTab, editingRolePerms);
      toast.success(`Updated default permissions for ${formatRoleLabel(selectedRoleTab)}.`);
      await load();
    } catch (err) {
      toast.error(err.message || 'Failed to update role permissions.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      const res = await deleteStaffRecord(deleteTarget);
      if (res?.revokedOnly) {
        toast.info(res.message || 'Access revoked; record preserved for order history.');
      } else {
        toast.success('Staff account removed.');
      }
      setDeleteTarget(null);
      await load();
    } catch (err) {
      toast.error(err.message || 'Unable to delete staff record.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingState message="Loading Staff Management..." />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-heading text-lg font-bold text-brand-chocolate">
            Staff Management &amp; RBAC
          </h2>
          <p className="text-sm text-brand-taupe">
            Provision staff accounts, assign operational roles, control granular permissions, and monitor activity.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'list', label: 'Staff List', icon: UserCog },
            { id: 'new', label: 'Add New Staff', icon: Plus },
            { id: 'roles', label: 'Roles & Permissions', icon: KeyRound },
            { id: 'activity', label: 'Staff Activity Logs', icon: Activity },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTab(item.id);
                  if (item.id === 'new') {
                    setEditing(null);
                    setForm(INITIAL_STAFF);
                    setFormErrors({});
                  }
                }}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                  tab === item.id
                    ? 'bg-brand-pinkDeep text-white shadow-card'
                    : 'border border-brand-border bg-white text-brand-chocolate hover:bg-brand-paleBlush'
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: STAFF LIST */}
      {tab === 'list' && (
        <div className="space-y-4">
          <div className="grid gap-3 rounded-2xl border border-brand-border bg-white p-4 shadow-card sm:grid-cols-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-taupe" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name, email, or ID..."
                className="w-full rounded-xl border border-brand-border py-2 pl-9 pr-3 text-sm"
              />
            </div>
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="rounded-xl border border-brand-border bg-white px-3 py-2 text-sm"
            >
              <option value="">All Roles</option>
              {STAFF_ROLE_OPTIONS.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-brand-border bg-white px-3 py-2 text-sm"
            >
              <option value="">All Statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>

          {filteredStaff.length === 0 ? (
            <EmptyState
              icon={UserCog}
              title="No matching staff members"
              description="Add Manager, Order Staff, Kitchen Staff, or Delivery Staff accounts and configure their permissions."
            />
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-brand-border bg-white p-5 shadow-card">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-brand-border text-xs uppercase text-brand-taupe">
                  <tr>
                    <th className="pb-3 pr-4">Staff ID</th>
                    <th className="pb-3 pr-4">Staff Member</th>
                    <th className="pb-3 pr-4">Role</th>
                    <th className="pb-3 pr-4">Account Status</th>
                    <th className="pb-3 pr-4">Invitation Status</th>
                    <th className="pb-3 pr-4">Joined</th>
                    <th className="pb-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand-border">
                  {filteredStaff.map((s) => {
                    const invStatus = getEffectiveInvitationStatus(s);
                    return (
                      <tr key={s.id} className="hover:bg-brand-paleBlush/20">
                        <td className="py-3.5 pr-4 font-mono text-xs font-semibold text-brand-taupe">
                          {s.staff_code || s.id.slice(0, 8)}
                        </td>
                        <td className="py-3.5 pr-4">
                          <p className="font-semibold text-brand-chocolate">{s.full_name}</p>
                          <p className="text-xs text-brand-taupe">
                            {s.email} {s.phone ? `· ${s.phone}` : ''}
                          </p>
                        </td>
                        <td className="py-3.5 pr-4">
                          <span className="rounded-full bg-brand-peach px-2.5 py-1 text-xs font-semibold text-brand-chocolate">
                            {formatRoleLabel(s.assigned_role)}
                          </span>
                        </td>
                        <td className="py-3.5 pr-4">
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await toggleStaffActive(s, !s.is_active);
                                toast.success(
                                  `Staff ${!s.is_active ? 'activated' : 'deactivated'}.`
                                );
                                await load();
                              } catch (err) {
                                toast.error(err.message);
                              }
                            }}
                          >
                            <StatusBadge status={s.is_active ? 'active' : 'inactive'} />
                          </button>
                        </td>
                        <td className="py-3.5 pr-4">
                          <StatusBadge status={invStatus} />
                        </td>
                        <td className="py-3.5 pr-4 text-xs text-brand-taupe">
                          {formatDate(s.created_at)}
                        </td>
                        <td className="py-3.5 text-right">
                          <div className="flex justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setViewing(s)}
                              aria-label={`View ${s.full_name}`}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            {invStatus !== 'activated' && (
                              <Button
                                variant="secondary"
                                size="sm"
                                onClick={async () => {
                                  try {
                                    await resendStaffInvitation(s);
                                    toast.success(`Invitation resent to ${s.email}.`);
                                    await load();
                                  } catch (err) {
                                    toast.error(err.message);
                                  }
                                }}
                                aria-label={`Resend invite to ${s.full_name}`}
                              >
                                <Mail className="h-3.5 w-3.5" />
                                Resend
                              </Button>
                            )}
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => {
                                setEditing(s);
                                setForm({
                                  full_name: s.full_name,
                                  email: s.email,
                                  phone: s.phone || '',
                                  assigned_role: s.assigned_role,
                                  permissions: Array.isArray(s.permissions) ? s.permissions : [],
                                  revoked_permissions: Array.isArray(s.revoked_permissions)
                                    ? s.revoked_permissions
                                    : [],
                                  is_active: s.is_active,
                                  notes: s.notes || '',
                                });
                                setFormErrors({});
                                setModalOpen(true);
                              }}
                            >
                              <Edit2 className="h-3.5 w-3.5" />
                              Edit
                            </Button>
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => {
                                setEditing(s);
                                setForm({
                                  full_name: s.full_name,
                                  email: s.email,
                                  phone: s.phone || '',
                                  assigned_role: s.assigned_role,
                                  permissions: Array.isArray(s.permissions) ? s.permissions : [],
                                  revoked_permissions: Array.isArray(s.revoked_permissions)
                                    ? s.revoked_permissions
                                    : [],
                                  is_active: s.is_active,
                                  notes: s.notes || '',
                                });
                                setPermModalStaff(s);
                              }}
                            >
                              <KeyRound className="h-3.5 w-3.5" />
                              Perms
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setDeleteTarget(s)}
                              aria-label={`Delete ${s.full_name}`}
                            >
                              <Trash2 className="h-4 w-4 text-brand-error" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: ADD NEW STAFF */}
      {tab === 'new' && (
        <form
          onSubmit={handleSaveStaff}
          className="space-y-5 rounded-2xl border border-brand-border bg-white p-6 shadow-card"
        >
          <div className="flex items-start gap-3 rounded-xl bg-brand-paleBlush/60 p-3.5 text-xs text-brand-chocolate">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-pinkDeep" />
            <span>
              Staff accounts are created directly in Supabase Auth (passwords are never stored in database tables). Staff can sign in at <code>/staff/login</code>.
            </span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="new-stf-name" className="mb-1 block text-xs font-semibold">
                Full Name *
              </label>
              <input
                id="new-stf-name"
                type="text"
                value={form.full_name}
                onChange={(e) => setForm((p) => ({ ...p, full_name: e.target.value }))}
                className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
              />
              {formErrors.full_name && (
                <p className="mt-1 text-xs text-brand-error">{formErrors.full_name}</p>
              )}
            </div>

            <div>
              <label htmlFor="new-stf-email" className="mb-1 block text-xs font-semibold">
                Email Address *
              </label>
              <input
                id="new-stf-email"
                type="email"
                value={form.email}
                onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
              />
              {formErrors.email && (
                <p className="mt-1 text-xs text-brand-error">{formErrors.email}</p>
              )}
            </div>

            <div>
              <label htmlFor="new-stf-phone" className="mb-1 block text-xs font-semibold">
                Phone Number
              </label>
              <input
                id="new-stf-phone"
                type="tel"
                value={form.phone}
                onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label htmlFor="new-stf-role" className="mb-1 block text-xs font-semibold">
                Staff Role *
              </label>
              <select
                id="new-stf-role"
                value={form.assigned_role}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    assigned_role: e.target.value,
                    permissions: [],
                    revoked_permissions: [],
                  }))
                }
                className="w-full rounded-xl border border-brand-border bg-white px-3.5 py-2.5 text-sm"
              >
                {STAFF_ROLE_OPTIONS.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="new-stf-password" className="mb-1 block text-xs font-semibold">
                Initial Password *
              </label>
              <div className="relative">
                <input
                  id="new-stf-password"
                  type={showPassword ? 'text' : 'password'}
                  value={form.password}
                  onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
                  placeholder="Min 8 chars, letter + number"
                  className="w-full rounded-xl border border-brand-border py-2.5 pl-3.5 pr-10 text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-brand-taupe"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {formErrors.password && (
                <p className="mt-1 text-xs text-brand-error">{formErrors.password}</p>
              )}
            </div>

            <div>
              <label htmlFor="new-stf-confirm-password" className="mb-1 block text-xs font-semibold">
                Confirm Password *
              </label>
              <input
                id="new-stf-confirm-password"
                type={showPassword ? 'text' : 'password'}
                value={form.confirm_password}
                onChange={(e) => setForm((p) => ({ ...p, confirm_password: e.target.value }))}
                placeholder="Re-enter password"
                className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
              />
              {formErrors.confirm_password && (
                <p className="mt-1 text-xs text-brand-error">{formErrors.confirm_password}</p>
              )}
            </div>
          </div>

          <div>
            <p className="mb-2 text-xs font-semibold text-brand-chocolate">
              Assigned Permissions (Pre-filled from {formatRoleLabel(form.assigned_role)} defaults)
            </p>
            <PermissionMatrix
              mode="staff"
              roleDefaults={rolePermsMap[form.assigned_role] || []}
              added={form.permissions}
              revoked={form.revoked_permissions}
              onToggle={(key) => toggleStaffOverridePerm(key, form, setForm)}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-brand-border pt-4">
            <label className="inline-flex items-center gap-2 text-sm font-medium">
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(e) => setForm((p) => ({ ...p, is_active: e.target.checked }))}
              />
              Account Active
            </label>
            <Button type="submit" loading={saving}>
              Add Staff Account
            </Button>
          </div>
        </form>
      )}

      {/* TAB 3: ROLES & PERMISSIONS */}
      {tab === 'roles' && (
        <div className="space-y-4 rounded-2xl border border-brand-border bg-white p-6 shadow-card">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {STAFF_OPERATIONAL_ROLES.map((roleKey) => (
                <button
                  key={roleKey}
                  type="button"
                  onClick={() => {
                    setSelectedRoleTab(roleKey);
                    setEditingRolePerms(rolePermsMap[roleKey] || []);
                  }}
                  className={`rounded-xl px-4 py-2 text-xs font-semibold ${
                    selectedRoleTab === roleKey
                      ? 'bg-brand-chocolate text-white'
                      : 'border border-brand-border bg-white text-brand-chocolate hover:bg-brand-paleBlush'
                  }`}
                >
                  {formatRoleLabel(roleKey)}
                </button>
              ))}
            </div>
            <Button onClick={handleSaveRoleDefaults} loading={saving}>
              Save {formatRoleLabel(selectedRoleTab)} Defaults
            </Button>
          </div>

          <PermissionMatrix
            mode="role"
            selected={editingRolePerms}
            onToggle={(key) =>
              setEditingRolePerms((prev) =>
                prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
              )
            }
          />
        </div>
      )}

      {/* TAB 4: STAFF ACTIVITY LOGS */}
      {tab === 'activity' && (
        <div className="overflow-x-auto rounded-2xl border border-brand-border bg-white p-5 shadow-card">
          {activityLogs.length === 0 ? (
            <EmptyState
              icon={Activity}
              title="No staff activity recorded yet"
              description="Actions such as staff provisioning, role updates, order transitions, and stock adjustments will appear here."
            />
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="border-b border-brand-border uppercase text-brand-taupe">
                <tr>
                  <th className="pb-3 pr-4">Timestamp</th>
                  <th className="pb-3 pr-4">Actor</th>
                  <th className="pb-3 pr-4">Action</th>
                  <th className="pb-3 pr-4">Record</th>
                  <th className="pb-3">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-border">
                {activityLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="py-3 pr-4 text-brand-taupe">{formatDateTime(log.created_at)}</td>
                    <td className="py-3 pr-4 font-semibold text-brand-chocolate">
                      {log.actor_name || 'System'}
                    </td>
                    <td className="py-3 pr-4 font-mono text-brand-pinkDeep">{log.action}</td>
                    <td className="py-3 pr-4">
                      {log.entity_type} {log.entity_label ? `(${log.entity_label})` : ''}
                    </td>
                    <td className="py-3 font-mono text-[11px] text-brand-taupe">
                      {JSON.stringify(log.details || {})}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* VIEW STAFF MODAL */}
      <Modal
        open={Boolean(viewing)}
        onClose={() => setViewing(null)}
        title={viewing ? `Staff Details: ${viewing.full_name}` : ''}
      >
        {viewing && (
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-3 rounded-xl bg-brand-cream/60 p-4 text-xs">
              <div>
                <span className="text-brand-taupe">Staff ID:</span>{' '}
                <strong className="font-mono">{viewing.staff_code || viewing.id}</strong>
              </div>
              <div>
                <span className="text-brand-taupe">Role:</span>{' '}
                <strong>{formatRoleLabel(viewing.assigned_role)}</strong>
              </div>
              <div>
                <span className="text-brand-taupe">Email:</span> <strong>{viewing.email}</strong>
              </div>
              <div>
                <span className="text-brand-taupe">Phone:</span>{' '}
                <strong>{viewing.phone || '—'}</strong>
              </div>
              <div>
                <span className="text-brand-taupe">Auth Linked:</span>{' '}
                <strong>{viewing.profile_id ? 'Yes' : 'Pending Invite'}</strong>
              </div>
              <div>
                <span className="text-brand-taupe">Joined:</span>{' '}
                <strong>{formatDate(viewing.created_at)}</strong>
              </div>
            </div>

            <div>
              <h4 className="text-xs font-bold uppercase text-brand-taupe">
                Effective Permissions
              </h4>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {computeEffectivePermissions({
                  role: viewing.assigned_role,
                  rolePermissions: rolePermsMap[viewing.assigned_role],
                  addedPermissions: viewing.permissions,
                  revokedPermissions: viewing.revoked_permissions,
                }).map((p) => (
                  <span
                    key={p}
                    className="rounded-lg bg-brand-paleBlush px-2 py-1 font-mono text-[11px] text-brand-chocolate"
                  >
                    {p}
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* EDIT STAFF MODAL */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit Staff: ${editing.full_name}` : 'Edit Staff'}
        size="lg"
      >
        <form onSubmit={handleSaveStaff} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold">Full Name *</label>
              <input
                type="text"
                value={form.full_name}
                onChange={(e) => setForm((p) => ({ ...p, full_name: e.target.value }))}
                className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Email *</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Phone</label>
              <input
                type="tel"
                value={form.phone}
                onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Assigned Role *</label>
              <select
                value={form.assigned_role}
                onChange={(e) => setForm((p) => ({ ...p, assigned_role: e.target.value }))}
                className="w-full rounded-xl border border-brand-border bg-white px-3.5 py-2.5 text-sm"
              >
                {STAFF_ROLE_OPTIONS.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">Notes</label>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
              className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="flex justify-end gap-3 border-t border-brand-border pt-4">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              Save Changes
            </Button>
          </div>
        </form>
      </Modal>

      {/* INDIVIDUAL PERMISSIONS MODAL */}
      <Modal
        open={Boolean(permModalStaff)}
        onClose={() => setPermModalStaff(null)}
        title={permModalStaff ? `Individual Permissions: ${permModalStaff.full_name}` : ''}
        size="lg"
      >
        {permModalStaff && (
          <form onSubmit={handleSaveStaff} className="space-y-4">
            <p className="text-xs text-brand-taupe">
              Base role: <strong>{formatRoleLabel(form.assigned_role)}</strong>. Toggle checkboxes to grant extra permissions or revoke role defaults for this staff member.
            </p>
            <PermissionMatrix
              mode="staff"
              roleDefaults={rolePermsMap[form.assigned_role] || []}
              added={form.permissions}
              revoked={form.revoked_permissions}
              onToggle={(key) => toggleStaffOverridePerm(key, form, setForm)}
            />
            <div className="flex justify-end gap-3 border-t border-brand-border pt-4">
              <Button variant="secondary" onClick={() => setPermModalStaff(null)}>
                Cancel
              </Button>
              <Button type="submit" loading={saving}>
                Save Permissions
              </Button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={saving}
        title="Delete or Revoke Staff Account"
        confirmLabel="Confirm"
        message={`Remove or revoke access for "${deleteTarget?.full_name}"? Historical orders and audit logs will be preserved.`}
      />
    </div>
  );
}
