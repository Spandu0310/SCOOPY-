import { useCallback, useEffect, useState } from 'react';
import { Bell, CheckCheck, ClipboardList } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Pagination } from '../../components/ui/Pagination';
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/StateViews';
import { useToast } from '../../context/ToastContext';
import {
  listActivityLogs,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../../services/activityService';
import { formatDateTime } from '../../utils/formatters';

export function ActivityLogsPage() {
  const toast = useToast();
  const [tab, setTab] = useState('logs');
  const [logs, setLogs] = useState([]);
  const [total, setTotal] = useState(0);
  const [entityFilter, setEntityFilter] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 15;

  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [logRes, notifRes] = await Promise.all([
        listActivityLogs({ entityType: entityFilter, page, pageSize }),
        listNotifications({ limit: 30 }),
      ]);
      setLogs(logRes.items);
      setTotal(logRes.total);
      setNotifications(notifRes);
    } catch (err) {
      setError(err.message || 'Failed to load activity logs and notifications.');
    } finally {
      setLoading(false);
    }
  }, [entityFilter, page]);

  useEffect(() => {
    load();
  }, [load]);

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-heading text-lg font-bold text-brand-chocolate">
            Notifications &amp; Activity Logs
          </h2>
          <p className="text-sm text-brand-taupe">
            Track low-stock alerts, system notifications, and audited administrator actions.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab('logs')}
            className={`rounded-xl px-4 py-2 text-sm font-semibold ${
              tab === 'logs'
                ? 'bg-brand-pinkDeep text-white'
                : 'border border-brand-border bg-white text-brand-chocolate hover:bg-brand-paleBlush'
            }`}
          >
            Activity Logs
          </button>
          <button
            type="button"
            onClick={() => setTab('notifications')}
            className={`rounded-xl px-4 py-2 text-sm font-semibold ${
              tab === 'notifications'
                ? 'bg-brand-pinkDeep text-white'
                : 'border border-brand-border bg-white text-brand-chocolate hover:bg-brand-paleBlush'
            }`}
          >
            Notifications {unreadCount > 0 ? `(${unreadCount})` : ''}
          </button>
        </div>
      </div>

      {loading ? (
        <LoadingState message="Loading logs and notifications..." />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : tab === 'logs' ? (
        <div className="space-y-4">
          <div className="flex justify-end">
            <select
              value={entityFilter}
              onChange={(e) => {
                setEntityFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter activity logs by entity"
              className="rounded-xl border border-brand-border bg-white px-3.5 py-2 text-sm"
            >
              <option value="">All Entities</option>
              <option value="product">Products</option>
              <option value="category">Categories</option>
              <option value="order">Orders</option>
              <option value="supplier">Suppliers</option>
              <option value="tax_rule">Tax Rules</option>
              <option value="coupon">Coupons</option>
              <option value="banner">Banners</option>
              <option value="staff">Staff</option>
              <option value="settings">Settings</option>
            </select>
          </div>

          {logs.length === 0 ? (
            <EmptyState
              icon={ClipboardList}
              title="No activity logged yet"
              description="Creates, updates, deletions, status transitions, and stock adjustments will appear here."
            />
          ) : (
            <div className="rounded-2xl border border-brand-border bg-white p-5 shadow-card">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-brand-border text-xs uppercase text-brand-taupe">
                    <tr>
                      <th className="pb-3 pr-4">Actor</th>
                      <th className="pb-3 pr-4">Action</th>
                      <th className="pb-3 pr-4">Entity</th>
                      <th className="pb-3 pr-4">Record</th>
                      <th className="pb-3">Timestamp</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-brand-border">
                    {logs.map((log) => (
                      <tr key={log.id}>
                        <td className="py-3 pr-4 font-semibold text-brand-chocolate">
                          {log.actor_name || 'Administrator'}
                        </td>
                        <td className="py-3 pr-4 font-mono text-xs">{log.action}</td>
                        <td className="py-3 pr-4 capitalize text-xs">{log.entity_type.replace('_', ' ')}</td>
                        <td className="py-3 pr-4 text-xs">{log.entity_label || log.entity_id || '—'}</td>
                        <td className="py-3 text-xs text-brand-taupe">{formatDateTime(log.created_at)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pagination page={page} total={total} pageSize={pageSize} onPageChange={setPage} />
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {unreadCount > 0 && (
            <div className="flex justify-end">
              <Button
                variant="secondary"
                size="sm"
                onClick={async () => {
                  await markAllNotificationsRead();
                  toast.success('All notifications marked as read.');
                  await load();
                }}
              >
                <CheckCheck className="h-4 w-4" aria-hidden="true" />
                Mark All Read
              </Button>
            </div>
          )}

          {notifications.length === 0 ? (
            <EmptyState
              icon={Bell}
              title="No notifications yet"
              description="Low-stock and out-of-stock alerts are automatically created when inventory drops."
            />
          ) : (
            <ul className="space-y-3">
              {notifications.map((n) => (
                <li
                  key={n.id}
                  className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4 shadow-card ${
                    n.is_read ? 'border-brand-border bg-white' : 'border-brand-pinkDeep/50 bg-brand-paleBlush/40'
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      {!n.is_read && (
                        <span className="h-2.5 w-2.5 rounded-full bg-brand-pinkDeep" aria-label="Unread" />
                      )}
                      <h3 className="font-heading text-sm font-bold text-brand-chocolate">{n.title}</h3>
                    </div>
                    <p className="mt-1 text-xs text-brand-charcoal">{n.message}</p>
                    <p className="mt-1 text-[11px] text-brand-taupe">{formatDateTime(n.created_at)}</p>
                  </div>
                  {!n.is_read && (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={async () => {
                        await markNotificationRead(n.id);
                        await load();
                      }}
                    >
                      Mark Read
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
