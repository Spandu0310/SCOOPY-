import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  PackageCheck,
  RefreshCcw,
  Sparkles,
  Truck,
  XCircle,
} from 'lucide-react';

const BADGE_MAP = {
  // Active states
  active: { label: 'Active', bg: 'bg-[#E5F4E4]', text: 'text-brand-greenDark', Icon: CheckCircle2 },
  inactive: { label: 'Inactive', bg: 'bg-[#F3ECE9]', text: 'text-brand-charcoal', Icon: XCircle },

  // Availability states
  in_stock: { label: 'In Stock', bg: 'bg-[#E5F4E4]', text: 'text-brand-greenDark', Icon: CheckCircle2 },
  low_stock: { label: 'Low Stock', bg: 'bg-brand-peach', text: 'text-brand-chocolate', Icon: AlertTriangle },
  out_of_stock: { label: 'Out of Stock', bg: 'bg-[#FCE8E8]', text: 'text-[#8D1E24]', Icon: XCircle },
  discontinued: { label: 'Discontinued', bg: 'bg-[#F3ECE9]', text: 'text-brand-charcoal', Icon: XCircle },

  // Order statuses
  'Order Placed': { label: 'Order Placed', bg: 'bg-brand-lightPink', text: 'text-brand-chocolate', Icon: Clock },
  'Order Confirmed': { label: 'Order Confirmed', bg: 'bg-brand-peach', text: 'text-brand-chocolate', Icon: CheckCircle2 },
  Preparing: { label: 'Preparing', bg: 'bg-brand-peach', text: 'text-brand-chocolate', Icon: Sparkles },
  'Ready for Delivery': { label: 'Ready for Delivery', bg: 'bg-[#E5F4E4]', text: 'text-brand-greenDark', Icon: PackageCheck },
  'Out for Delivery': { label: 'Out for Delivery', bg: 'bg-[#E5F4E4]', text: 'text-brand-greenDark', Icon: Truck },
  Delivered: { label: 'Delivered', bg: 'bg-[#E5F4E4]', text: 'text-brand-greenDark', Icon: CheckCircle2 },
  Cancelled: { label: 'Cancelled', bg: 'bg-[#FCE8E8]', text: 'text-[#8D1E24]', Icon: XCircle },
  Refunded: { label: 'Refunded', bg: 'bg-[#F3ECE9]', text: 'text-brand-charcoal', Icon: RefreshCcw },

  // Payment statuses
  created: { label: 'Created', bg: 'bg-[#F3ECE9]', text: 'text-brand-charcoal', Icon: Clock },
  authorized: { label: 'Authorized', bg: 'bg-brand-peach', text: 'text-brand-chocolate', Icon: Clock },
  paid: { label: 'Paid', bg: 'bg-[#E5F4E4]', text: 'text-brand-greenDark', Icon: CheckCircle2 },
  pending: { label: 'Pending', bg: 'bg-brand-peach', text: 'text-brand-chocolate', Icon: Clock },
  cod_pending: { label: 'COD Pending', bg: 'bg-brand-peach', text: 'text-brand-chocolate', Icon: Clock },
  failed: { label: 'Failed', bg: 'bg-[#FCE8E8]', text: 'text-[#8D1E24]', Icon: XCircle },
  cancelled: { label: 'Cancelled', bg: 'bg-[#FCE8E8]', text: 'text-[#8D1E24]', Icon: XCircle },
  refund_pending: { label: 'Refund Pending', bg: 'bg-brand-peach', text: 'text-brand-chocolate', Icon: RefreshCcw },
  partially_refunded: { label: 'Partially Refunded', bg: 'bg-[#F3ECE9]', text: 'text-brand-charcoal', Icon: RefreshCcw },
  refunded: { label: 'Refunded', bg: 'bg-[#F3ECE9]', text: 'text-brand-charcoal', Icon: RefreshCcw },

  // Invitation statuses
  invitation_sent: { label: 'Invitation Sent', bg: 'bg-brand-lightPink', text: 'text-brand-chocolate', Icon: Clock },
  pending_activation: { label: 'Pending Activation', bg: 'bg-brand-peach', text: 'text-brand-chocolate', Icon: Clock },
  activated: { label: 'Activated', bg: 'bg-[#E5F4E4]', text: 'text-brand-greenDark', Icon: CheckCircle2 },
  expired: { label: 'Expired', bg: 'bg-[#FCE8E8]', text: 'text-[#8D1E24]', Icon: AlertTriangle },
  invitation_failed: { label: 'Invitation Failed', bg: 'bg-[#FCE8E8]', text: 'text-[#8D1E24]', Icon: XCircle },

  // Dev seed tag
  seed: { label: 'Dev Seed', bg: 'bg-brand-lightPink', text: 'text-brand-chocolate', Icon: Sparkles },
};

export function StatusBadge({ status, label }) {
  const cfg = BADGE_MAP[status] || {
    label: label || String(status || 'Unknown'),
    bg: 'bg-[#F3ECE9]',
    text: 'text-brand-charcoal',
    Icon: Clock,
  };
  const Icon = cfg.Icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${cfg.bg} ${cfg.text}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{label || cfg.label}</span>
    </span>
  );
}
