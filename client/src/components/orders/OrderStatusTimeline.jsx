import { CheckCircle2, Clock, XCircle } from 'lucide-react';
import { formatDateTime } from '../../utils/formatters';

const STANDARD_STEPS = [
  'Order Placed',
  'Order Confirmed',
  'Preparing',
  'Ready for Delivery',
  'Out for Delivery',
  'Delivered',
];

export function OrderStatusTimeline({ currentStatus, history = [] }) {
  const isTerminalCancel = currentStatus === 'Cancelled' || currentStatus === 'Refunded';
  const currentIdx = STANDARD_STEPS.indexOf(currentStatus);

  return (
    <div className="space-y-4">
      {isTerminalCancel ? (
        <div className="flex items-center gap-2.5 rounded-xl border border-[#F2C3C5] bg-[#FFF5F5] p-3.5 text-sm font-semibold text-[#8D1E24]">
          <XCircle className="h-5 w-5 shrink-0" />
          <span>Order Status: {currentStatus}</span>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
          {STANDARD_STEPS.map((step, idx) => {
            const done = currentIdx >= idx;
            const active = currentIdx === idx;
            return (
              <div
                key={step}
                className={`rounded-xl border p-3 text-center transition ${
                  active
                    ? 'border-brand-pinkDeep bg-brand-paleBlush text-brand-pinkDeep shadow-card'
                    : done
                    ? 'border-brand-green bg-brand-green/15 text-brand-greenDark'
                    : 'border-brand-border bg-white text-brand-taupe'
                }`}
              >
                <div className="mx-auto flex h-6 w-6 items-center justify-center">
                  {done ? <CheckCircle2 className="h-4 w-4" /> : <Clock className="h-4 w-4 opacity-50" />}
                </div>
                <p className="mt-1.5 text-[11px] font-semibold leading-tight">{step}</p>
              </div>
            );
          })}
        </div>
      )}

      {history.length > 0 && (
        <div className="rounded-xl border border-brand-border bg-brand-cream/60 p-4">
          <h4 className="text-xs font-bold uppercase tracking-wide text-brand-taupe">
            Status Updates
          </h4>
          <ul className="mt-2.5 space-y-2">
            {history.map((item) => (
              <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-brand-chocolate">
                  {item.to_status}
                  {item.note ? ` — ${item.note}` : ''}
                </span>
                <span className="text-brand-taupe">{formatDateTime(item.created_at)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
