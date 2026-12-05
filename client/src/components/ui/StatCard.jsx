export function StatCard({ title, value, subtitle, icon: Icon, accent = 'pink' }) {
  const iconWrap =
    accent === 'green'
      ? 'bg-[#E5F4E4] text-brand-greenDark'
      : accent === 'peach'
        ? 'bg-brand-peach text-brand-chocolate'
        : 'bg-brand-lightPink text-brand-pinkDeep';

  return (
    <div className="rounded-2xl border border-brand-border bg-white p-5 shadow-card">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-brand-taupe">{title}</p>
          <p className="mt-2 font-heading text-2xl font-bold text-brand-chocolate">{value}</p>
          {subtitle && <p className="mt-1 text-xs text-brand-charcoal">{subtitle}</p>}
        </div>
        {Icon && (
          <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${iconWrap}`}>
            <Icon className="h-5 w-5" aria-hidden="true" />
          </div>
        )}
      </div>
    </div>
  );
}
