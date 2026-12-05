import { AlertCircle, Inbox, Loader2, RefreshCw } from 'lucide-react';
import { Button } from './Button';

export function LoadingState({ message = 'Loading data...' }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-brand-border bg-white p-10 text-center shadow-card">
      <Loader2 className="h-7 w-7 animate-spin text-brand-pinkDeep" aria-hidden="true" />
      <p className="text-sm font-medium text-brand-charcoal">{message}</p>
    </div>
  );
}

export function EmptyState({ icon: Icon = Inbox, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-brand-border bg-white p-10 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-paleBlush text-brand-pinkDeep">
        <Icon className="h-6 w-6" aria-hidden="true" />
      </div>
      <h3 className="mt-4 font-heading text-base font-bold text-brand-chocolate">{title}</h3>
      {description && <p className="mt-1 max-w-md text-sm text-brand-taupe">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({ title = 'Unable to load data', message, onRetry }) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center rounded-2xl border border-[#F2C3C5] bg-[#FFF5F5] p-8 text-center"
    >
      <AlertCircle className="h-8 w-8 text-brand-error" aria-hidden="true" />
      <h3 className="mt-3 font-heading text-base font-bold text-brand-chocolate">{title}</h3>
      {message && <p className="mt-1 max-w-md text-sm text-brand-charcoal">{message}</p>}
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry} className="mt-4">
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          Retry
        </Button>
      )}
    </div>
  );
}
