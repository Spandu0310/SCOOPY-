import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  BarChart3,
  Boxes,
  CheckSquare,
  Headphones,
  Plus,
  Search,
  User,
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { StatCard } from '../../components/ui/StatCard';
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/StateViews';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  adjustProductStock,
  listInventory,
  listStockMovements,
} from '../../services/inventoryService';
import {
  addOrderSupportNote,
  createStaffTask,
  listAllActiveStaffMembers,
  listOrderSupportNotes,
  listStaffOrders,
  listStaffTasks,
  updateMyStaffProfile,
  updateStaffTaskStatus,
} from '../../services/staffPanelService';
import { listStaffActivityLogs } from '../../services/staffService';
import { formatDateTime } from '../../utils/formatters';
import { formatRoleLabel } from '../../utils/rbac';

/* 1. STAFF INVENTORY PAGE (Uses shared Admin inventory & adjust_product_stock RPC) */
export function StaffInventoryPage() {
  const { hasPermission } = useAuth();
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [movements, setMovements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [adjustTarget, setAdjustTarget] = useState(null);
  const [delta, setDelta] = useState('');
  const [movementType, setMovementType] = useState('restock');
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [inv, mov] = await Promise.all([
        listInventory({ search, pageSize: 30 }),
        listStockMovements({ limit: 20 }),
      ]);
      setItems(inv.items || []);
      setMovements(mov || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [search, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleAdjust = async (e) => {
    e.preventDefault();
    if (!adjustTarget) return;
    setSaving(true);
    try {
      await adjustProductStock({
        productId: adjustTarget.id,
        quantityDelta: Number(delta),
        movementType,
        reason,
      });
      toast.success(`Updated stock for ${adjustTarget.name}.`);
      setAdjustTarget(null);
      setDelta('');
      setReason('');
      await load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingState message="Loading shared inventory..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-heading text-lg font-bold text-brand-chocolate">
            Inventory Operations
          </h2>
          <p className="text-sm text-brand-taupe">
            Real-time stock shared across Admin, Staff, and Customer Storefront.
          </p>
        </div>
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search product..."
          className="rounded-xl border border-brand-border bg-white px-3.5 py-2 text-sm"
        />
      </div>

      <div className="overflow-x-auto rounded-2xl border border-brand-border bg-white p-5 shadow-card">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-brand-border text-xs uppercase text-brand-taupe">
            <tr>
              <th className="pb-3 pr-4">Product</th>
              <th className="pb-3 pr-4">Stock</th>
              <th className="pb-3 pr-4">Status</th>
              {hasPermission('inventory.adjust') && <th className="pb-3 text-right">Action</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-brand-border">
            {items.map((p) => (
              <tr key={p.id}>
                <td className="py-3 pr-4 font-semibold text-brand-chocolate">{p.name}</td>
                <td className="py-3 pr-4">{p.stock_quantity} units</td>
                <td className="py-3 pr-4">
                  <StatusBadge status={p.availability_status} />
                </td>
                {hasPermission('inventory.adjust') && (
                  <td className="py-3 text-right">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => setAdjustTarget(p)}
                    >
                      Adjust Stock
                    </Button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="rounded-2xl border border-brand-border bg-white p-5 shadow-card">
        <h3 className="font-heading text-sm font-bold text-brand-chocolate">
          Recent Stock Movements
        </h3>
        <ul className="mt-3 divide-y divide-brand-border text-xs">
          {movements.slice(0, 10).map((m) => (
            <li key={m.id} className="flex justify-between py-2">
              <span>
                <strong>{m.products?.name}</strong> ({m.movement_type}): {m.quantity_delta > 0 ? `+${m.quantity_delta}` : m.quantity_delta} — {m.reason}
              </span>
              <span className="text-brand-taupe">{formatDateTime(m.created_at)}</span>
            </li>
          ))}
        </ul>
      </div>

      <Modal
        open={Boolean(adjustTarget)}
        onClose={() => setAdjustTarget(null)}
        title={adjustTarget ? `Adjust Stock: ${adjustTarget.name}` : ''}
      >
        <form onSubmit={handleAdjust} className="space-y-4">
          <select
            value={movementType}
            onChange={(e) => setMovementType(e.target.value)}
            className="w-full rounded-xl border border-brand-border bg-white px-3 py-2 text-sm"
          >
            <option value="restock">Restock (+)</option>
            <option value="adjustment">Adjustment (+/-)</option>
            <option value="damage">Damage / Spoilage (-)</option>
          </select>
          <input
            type="number"
            required
            value={delta}
            onChange={(e) => setDelta(e.target.value)}
            placeholder="Quantity change (e.g. 10 or -2)"
            className="w-full rounded-xl border border-brand-border px-3 py-2 text-sm"
          />
          <input
            type="text"
            required
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Reason or batch note"
            className="w-full rounded-xl border border-brand-border px-3 py-2 text-sm"
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setAdjustTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              Save Adjustment
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

/* 2. STAFF CUSTOMER SUPPORT PAGE */
export function StaffSupportPage() {
  const { user, profile, hasPermission } = useAuth();
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [orders, setOrders] = useState([]);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [notes, setNotes] = useState([]);
  const [noteText, setNoteText] = useState('');
  const [issueCategory, setIssueCategory] = useState('delivery_delay');
  const [escalate, setEscalate] = useState(false);

  const handleSearch = async (e) => {
    e.preventDefault();
    try {
      const list = await listStaffOrders({ search });
      setOrders(list);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const openSupportOrder = async (ord) => {
    setSelectedOrder(ord);
    const list = await listOrderSupportNotes(ord.id).catch(() => []);
    setNotes(list);
  };

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!selectedOrder || !noteText.trim()) return;
    try {
      await addOrderSupportNote({
        orderId: selectedOrder.id,
        issueCategory,
        note: noteText,
        escalatedToManager: escalate,
        authorId: user?.id,
        authorName: profile?.full_name || user?.email,
      });
      toast.success('Support note saved.');
      setNoteText('');
      await openSupportOrder(selectedOrder);
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-heading text-lg font-bold text-brand-chocolate">Customer Support</h2>
        <p className="text-sm text-brand-taupe">
          Look up orders, log support notes, and escalate issues to Managers/Admin.
        </p>
      </div>

      <form onSubmit={handleSearch} className="flex gap-3">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-taupe" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by order number, customer name, or phone..."
            className="w-full rounded-xl border border-brand-border bg-white py-2.5 pl-9 pr-3 text-sm"
          />
        </div>
        <Button type="submit">Search Orders</Button>
      </form>

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="space-y-3">
          {orders.length === 0 ? (
            <EmptyState
              icon={Headphones}
              title="Search an order to begin"
              description="Enter an order number or customer name above."
            />
          ) : (
            orders.map((o) => (
              <button
                key={o.id}
                type="button"
                onClick={() => openSupportOrder(o)}
                className={`w-full rounded-2xl border p-4 text-left shadow-card ${
                  selectedOrder?.id === o.id
                    ? 'border-brand-pinkDeep bg-brand-paleBlush/40'
                    : 'border-brand-border bg-white'
                }`}
              >
                <div className="flex justify-between">
                  <span className="font-mono text-xs font-bold">{o.order_number}</span>
                  <StatusBadge status={o.status} />
                </div>
                <p className="mt-1 text-sm font-semibold">{o.customer_name_snapshot}</p>
                <p className="text-xs text-brand-taupe">{o.customer_phone_snapshot || 'No phone'}</p>
              </button>
            ))
          )}
        </div>

        {selectedOrder && (
          <div className="space-y-4 rounded-2xl border border-brand-border bg-white p-5 shadow-card">
            <h3 className="font-heading text-base font-bold">
              Support Notes: {selectedOrder.order_number}
            </h3>
            {hasPermission('support.manage') && (
              <form onSubmit={handleAddNote} className="space-y-3">
                <select
                  value={issueCategory}
                  onChange={(e) => setIssueCategory(e.target.value)}
                  className="w-full rounded-xl border border-brand-border bg-white px-3 py-2 text-xs"
                >
                  <option value="delivery_delay">Delivery Delay</option>
                  <option value="item_issue">Item / Customization Issue</option>
                  <option value="cancellation_request">Cancellation Request</option>
                  <option value="general">General Inquiry</option>
                </select>
                <textarea
                  rows={2}
                  required
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  placeholder="Record customer support note..."
                  className="w-full rounded-xl border border-brand-border p-3 text-sm"
                />
                <label className="flex items-center gap-2 text-xs">
                  <input
                    type="checkbox"
                    checked={escalate}
                    onChange={(e) => setEscalate(e.target.checked)}
                  />
                  Escalate to Manager / Admin
                </label>
                <Button type="submit" size="sm">
                  Add Support Note
                </Button>
              </form>
            )}

            <ul className="space-y-2 border-t border-brand-border pt-3 text-xs">
              {notes.map((n) => (
                <li key={n.id} className="rounded-xl bg-brand-cream/60 p-3">
                  <div className="flex justify-between font-semibold">
                    <span>{n.author_name} ({n.issue_category})</span>
                    <span className="text-brand-taupe">{formatDateTime(n.created_at)}</span>
                  </div>
                  <p className="mt-1 text-brand-charcoal">{n.note}</p>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}

/* 3. STAFF TASKS PAGE */
export function StaffTasksPage() {
  const { user, staffRole, staffRecord, hasPermission } = useAuth();
  const toast = useToast();
  const [tasks, setTasks] = useState([]);
  const [staffList, setStaffList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [assignedTo, setAssignedTo] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [tList, sList] = await Promise.all([
        listStaffTasks({
          assignedTo: hasPermission('tasks.manage') ? null : staffRecord?.id,
        }),
        hasPermission('tasks.manage') ? listAllActiveStaffMembers() : Promise.resolve([]),
      ]);
      setTasks(tList);
      setStaffList(sList);
    } finally {
      setLoading(false);
    }
  }, [hasPermission, staffRecord]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await createStaffTask({
        title,
        description,
        assignedTo: assignedTo || null,
        assignedBy: user?.id,
      });
      toast.success('Task created.');
      setTitle('');
      setDescription('');
      setShowCreate(false);
      await load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (loading) return <LoadingState message="Loading tasks..." />;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-heading text-lg font-bold text-brand-chocolate">
            Operational Tasks ({formatRoleLabel(staffRole)})
          </h2>
        </div>
        {hasPermission('tasks.manage') && (
          <Button size="sm" onClick={() => setShowCreate(!showCreate)}>
            <Plus className="h-4 w-4" />
            Assign Task
          </Button>
        )}
      </div>

      {showCreate && (
        <form onSubmit={handleCreate} className="space-y-3 rounded-2xl border border-brand-border bg-white p-5 shadow-card">
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Task title"
            className="w-full rounded-xl border border-brand-border px-3 py-2 text-sm"
          />
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Instructions"
            className="w-full rounded-xl border border-brand-border px-3 py-2 text-sm"
          />
          <select
            value={assignedTo}
            onChange={(e) => setAssignedTo(e.target.value)}
            className="w-full rounded-xl border border-brand-border bg-white px-3 py-2 text-sm"
          >
            <option value="">Assign to staff member...</option>
            {staffList.map((s) => (
              <option key={s.id} value={s.id}>
                {s.full_name} ({formatRoleLabel(s.assigned_role)})
              </option>
            ))}
          </select>
          <Button type="submit" size="sm">Create Task</Button>
        </form>
      )}

      {tasks.length === 0 ? (
        <EmptyState icon={CheckSquare} title="No tasks found" description="Assigned operational tasks will appear here." />
      ) : (
        <div className="space-y-3">
          {tasks.map((t) => (
            <div
              key={t.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brand-border bg-white p-4 shadow-card"
            >
              <div>
                <p className="font-semibold text-brand-chocolate">{t.title}</p>
                {t.description && <p className="text-xs text-brand-taupe">{t.description}</p>}
                {t.assignee && (
                  <p className="mt-1 text-[11px] text-brand-pinkDeep">
                    Assigned to: {t.assignee.full_name}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-2">
                {t.status !== 'in_progress' && t.status !== 'completed' && (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={async () => {
                      await updateStaffTaskStatus(t.id, 'in_progress');
                      await load();
                    }}
                  >
                    Start
                  </Button>
                )}
                {t.status !== 'completed' ? (
                  <Button
                    size="sm"
                    onClick={async () => {
                      await updateStaffTaskStatus(t.id, 'completed');
                      toast.success('Task completed.');
                      await load();
                    }}
                  >
                    Complete
                  </Button>
                ) : (
                  <span className="rounded-full bg-brand-green/20 px-3 py-1 text-xs font-semibold text-brand-greenDark">
                    Completed
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* 4. STAFF ACTIVITY LOGS (Read-Only) */
export function StaffActivityPage() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    listStaffActivityLogs(60)
      .then(setLogs)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState message="Loading audit logs..." />;
  if (error) return <ErrorState message={error} />;

  return (
    <div className="space-y-4">
      <h2 className="font-heading text-lg font-bold text-brand-chocolate">Staff Activity Logs</h2>
      {logs.length === 0 ? (
        <EmptyState icon={Activity} title="No activity logs yet" description="Audit records cannot be modified or deleted by staff." />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-brand-border bg-white p-5 shadow-card">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-brand-border uppercase text-brand-taupe">
              <tr>
                <th className="pb-3 pr-4">Time</th>
                <th className="pb-3 pr-4">Actor</th>
                <th className="pb-3 pr-4">Action</th>
                <th className="pb-3">Record</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-border">
              {logs.map((l) => (
                <tr key={l.id}>
                  <td className="py-2.5 pr-4 text-brand-taupe">{formatDateTime(l.created_at)}</td>
                  <td className="py-2.5 pr-4 font-semibold">{l.actor_name}</td>
                  <td className="py-2.5 pr-4 font-mono text-brand-pinkDeep">{l.action}</td>
                  <td className="py-2.5">{l.entity_type} {l.entity_label ? `(${l.entity_label})` : ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

/* 5. STAFF OPERATIONAL REPORTS */
export function StaffReportsPage() {
  const [orders, setOrders] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.allSettled([listStaffOrders(), listStaffTasks()])
      .then(([oRes, tRes]) => {
        if (oRes.status === 'fulfilled') setOrders(oRes.value || []);
        if (tRes.status === 'fulfilled') setTasks(tRes.value || []);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState message="Calculating operational summaries..." />;

  const delivered = orders.filter((o) => o.status === 'Delivered').length;
  const activeOrders = orders.filter((o) => !['Delivered', 'Cancelled', 'Refunded'].includes(o.status)).length;
  const completedTasks = tasks.filter((t) => t.status === 'completed').length;

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-heading text-lg font-bold text-brand-chocolate">
          Operational Performance Summary
        </h2>
        <p className="text-sm text-brand-taupe">
          Live operational counts derived directly from database orders and tasks.
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard title="Active Pipeline Orders" value={activeOrders} icon={Boxes} />
        <StatCard title="Completed Deliveries" value={delivered} icon={BarChart3} />
        <StatCard title="Tasks Completed" value={completedTasks} icon={CheckSquare} />
      </div>
    </div>
  );
}

/* 6. STAFF PROFILE PAGE */
export function StaffProfilePage() {
  const { profile, user, staffRecord, staffRole, effectivePermissions, refreshProfile } = useAuth();
  const toast = useToast();
  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [saving, setSaving] = useState(false);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateMyStaffProfile(staffRecord?.id, user?.id, { full_name: fullName, phone });
      await refreshProfile();
      toast.success('Profile updated.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div className="rounded-2xl border border-brand-border bg-white p-6 shadow-card">
        <div className="flex items-center gap-3 border-b border-brand-border pb-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-paleBlush text-brand-pinkDeep">
            <User className="h-6 w-6" />
          </div>
          <div>
            <h2 className="font-heading text-lg font-bold text-brand-chocolate">
              {profile?.full_name || 'Staff Profile'}
            </h2>
            <p className="text-xs text-brand-taupe">
              {formatRoleLabel(staffRole)} · {staffRecord?.staff_code || user?.email}
            </p>
          </div>
        </div>

        <form onSubmit={handleSave} className="mt-4 space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold">Full Name</label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Phone</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm"
            />
          </div>
          <Button type="submit" loading={saving}>
            Save Profile
          </Button>
        </form>
      </div>

      <div className="rounded-2xl border border-brand-border bg-white p-6 shadow-card">
        <h3 className="font-heading text-sm font-bold text-brand-chocolate">
          My Effective Permissions (Admin-Controlled)
        </h3>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {effectivePermissions.map((p) => (
            <span
              key={p}
              className="rounded-lg bg-brand-paleBlush px-2.5 py-1 font-mono text-[11px] text-brand-chocolate"
            >
              {p}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
