import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckSquare, ChefHat, ShoppingBag, Truck } from 'lucide-react';
import { StatCard } from '../../components/ui/StatCard';
import { LoadingState } from '../../components/ui/StateViews';
import { useAuth } from '../../context/AuthContext';
import { listStaffOrders, listStaffTasks } from '../../services/staffPanelService';
import { formatRoleLabel } from '../../utils/rbac';

export function StaffDashboardPage() {
  const { profile, staffRole, staffRecord, hasPermission } = useAuth();
  const [orders, setOrders] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const canSeeOrders =
      hasPermission('orders.view') ||
      hasPermission('kitchen.view') ||
      hasPermission('delivery.view');

    Promise.allSettled([
      canSeeOrders
        ? listStaffOrders({
            deliveryStaffId:
              staffRole === 'delivery_staff' && staffRecord?.id ? staffRecord.id : null,
          })
        : Promise.resolve([]),
      hasPermission('tasks.view')
        ? listStaffTasks({
            assignedTo: staffRole === 'manager' || staffRole === 'admin' ? null : staffRecord?.id,
          })
        : Promise.resolve([]),
    ])
      .then(([ordRes, taskRes]) => {
        if (ordRes.status === 'fulfilled') setOrders(ordRes.value || []);
        if (taskRes.status === 'fulfilled') setTasks(taskRes.value || []);
      })
      .finally(() => setLoading(false));
  }, [hasPermission, staffRole, staffRecord]);

  if (loading) return <LoadingState message="Loading your staff dashboard..." />;

  const placedCount = orders.filter((o) => o.status === 'Order Placed').length;
  const prepCount = orders.filter((o) => o.status === 'Preparing').length;
  const readyCount = orders.filter((o) => o.status === 'Ready for Delivery').length;
  const outCount = orders.filter((o) => o.status === 'Out for Delivery').length;
  const pendingTasks = tasks.filter((t) => t.status !== 'completed');

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-brand-border bg-white p-6 shadow-card">
        <h2 className="font-heading text-xl font-bold text-brand-chocolate">
          Welcome, {profile?.full_name || 'Team Member'}
        </h2>
        <p className="mt-1 text-sm text-brand-taupe">
          Role: <strong className="text-brand-pinkDeep">{formatRoleLabel(staffRole)}</strong>
          {staffRecord?.staff_code ? ` · ID: ${staffRecord.staff_code}` : ''}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {(hasPermission('orders.view') || hasPermission('orders.confirm')) && (
          <StatCard title="New Orders Placed" value={placedCount} icon={ShoppingBag} />
        )}
        {hasPermission('kitchen.view') && (
          <StatCard title="In Kitchen Prep" value={prepCount} icon={ChefHat} />
        )}
        {(hasPermission('orders.view') || hasPermission('delivery.view')) && (
          <StatCard title="Ready / Out for Delivery" value={readyCount + outCount} icon={Truck} />
        )}
        {hasPermission('tasks.view') && (
          <StatCard title="Pending Tasks" value={pendingTasks.length} icon={CheckSquare} />
        )}
      </div>

      {hasPermission('tasks.view') && (
        <div className="rounded-2xl border border-brand-border bg-white p-6 shadow-card">
          <div className="flex items-center justify-between">
            <h3 className="font-heading text-base font-bold text-brand-chocolate">
              Assigned Tasks
            </h3>
            <Link to="/staff/tasks" className="text-xs font-semibold text-brand-pinkDeep hover:underline">
              View all tasks →
            </Link>
          </div>
          {pendingTasks.length === 0 ? (
            <p className="mt-3 text-sm text-brand-taupe">No pending tasks assigned right now.</p>
          ) : (
            <ul className="mt-3 divide-y divide-brand-border text-sm">
              {pendingTasks.slice(0, 5).map((t) => (
                <li key={t.id} className="flex items-center justify-between py-2.5">
                  <div>
                    <p className="font-semibold text-brand-chocolate">{t.title}</p>
                    {t.description && <p className="text-xs text-brand-taupe">{t.description}</p>}
                  </div>
                  <span className="rounded-full bg-brand-paleBlush px-2.5 py-0.5 text-xs font-semibold capitalize text-brand-pinkDeep">
                    {t.status.replace('_', ' ')}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
