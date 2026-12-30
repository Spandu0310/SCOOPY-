import { useEffect } from 'react';
import { Printer, X } from 'lucide-react';
import { formatDateTime, formatINR } from '../../utils/formatters';

export function InvoiceModal({ invoice, onClose, autoPrint = false }) {
  useEffect(() => {
    if (!invoice || !autoPrint) return;
    const timer = setTimeout(() => {
      window.print();
    }, 150);
    return () => clearTimeout(timer);
  }, [invoice, autoPrint]);

  if (!invoice) return null;

  const seller = invoice.seller_snapshot || {};
  const customer = invoice.customer_snapshot || {};
  const tax = invoice.tax_breakdown || {};
  const items = Array.isArray(invoice.items_snapshot) ? invoice.items_snapshot : [];
  const isTaxInvoice = invoice.document_type === 'TAX_INVOICE';
  const paymentMethodLabel =
    String(invoice.payment_method || '').toLowerCase() === 'cod'
      ? 'Cash on Delivery (COD)'
      : String(invoice.payment_method || '').toLowerCase() === 'razorpay'
        ? 'Online Payment (Razorpay)'
        : invoice.payment_method || '—';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-chocolate/50 p-4 print:static print:bg-white print:p-0">
      <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-3xl bg-white p-6 shadow-elevated sm:p-8 print:max-h-none print:overflow-visible print:rounded-none print:p-0 print:shadow-none">
        <div className="no-print mb-6 flex items-center justify-between border-b border-brand-border pb-4 print:hidden">
          <h2 className="font-heading text-lg font-bold text-brand-chocolate">
            {isTaxInvoice ? 'Tax Invoice' : 'Order Receipt / Bill'} — {invoice.invoice_number}
          </h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-pinkDeep px-4 py-2 text-xs font-semibold text-white hover:bg-brand-pink"
            >
              <Printer className="h-4 w-4" />
              Print / Save PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close invoice"
              className="rounded-xl p-2 text-brand-taupe hover:bg-brand-paleBlush"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Printable Invoice Body */}
        <div className="printable-invoice-root space-y-6 bg-white text-sm text-brand-chocolate">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-brand-border pb-5">
            <div className="flex items-start gap-3">
              <img
                src={seller.logo_url || '/scoopy-bliss-logo.png'}
                alt={seller.business_name || 'Scoopy Bliss'}
                className="h-12 w-12 rounded-xl object-contain"
              />
              <div>
                <h3 className="font-heading text-2xl font-extrabold text-brand-pinkDeep">
                  {seller.business_name || 'Scoopy Bliss'}
                </h3>
                <p className="text-xs font-medium italic text-brand-taupe">
                  {seller.tagline || 'Every Scoop, A Little Happiness!'}
                </p>
                {seller.address && <p className="mt-1 text-xs text-brand-charcoal">{seller.address}</p>}
                {(seller.city || seller.state) && (
                  <p className="text-xs text-brand-charcoal">
                    {[seller.city, seller.state, seller.country].filter(Boolean).join(', ')}
                  </p>
                )}
                {isTaxInvoice && seller.gstin && (
                  <p className="mt-1 text-xs font-semibold">GSTIN: {seller.gstin}</p>
                )}
              </div>
            </div>

            <div className="text-right text-xs">
              <p className="font-heading text-base font-bold uppercase tracking-wide">
                {isTaxInvoice ? 'TAX INVOICE' : 'ORDER RECEIPT'}
              </p>
              <p className="mt-1 font-mono font-semibold">{invoice.invoice_number}</p>
              {invoice.order_number && (
                <p className="text-brand-charcoal">
                  Order #: <strong>{invoice.order_number}</strong>
                </p>
              )}
              <p className="text-brand-taupe">Date: {formatDateTime(invoice.issued_at)}</p>
              <p className="mt-1">
                Payment Method: <strong>{paymentMethodLabel}</strong>
              </p>
              <p className="uppercase">
                Payment Status: <strong>{String(invoice.payment_status || 'pending').replace('_', ' ')}</strong>
              </p>
              {invoice.order_status && (
                <p>
                  Order Status: <strong>{invoice.order_status}</strong>
                </p>
              )}
            </div>
          </div>

          <div className="rounded-2xl bg-brand-cream/60 p-4 text-xs print:border print:border-brand-border print:bg-white">
            <p className="font-bold uppercase text-brand-taupe">
              {customer.fulfillment_method === 'pickup' ? 'Customer & Store Pickup Details' : 'Billed / Delivered To'}
            </p>
            <p className="mt-1 font-semibold text-brand-chocolate">{customer.name}</p>
            {customer.phone && <p>Phone: {customer.phone}</p>}
            {customer.email && <p>Email: {customer.email}</p>}
            {customer.fulfillment_method === 'pickup' ? (
              <p className="mt-1 font-medium text-brand-chocolate">
                Fulfillment: Store Pickup{seller.address ? ` — ${seller.address}` : ''}
              </p>
            ) : (
              customer.delivery_address?.address_line1 && (
                <p className="mt-1">
                  {[
                    customer.delivery_address.address_line1,
                    customer.delivery_address.address_line2,
                    customer.delivery_address.landmark,
                    customer.delivery_address.city,
                    customer.delivery_address.state,
                  ]
                    .filter(Boolean)
                    .join(', ')}
                  {customer.delivery_address.pincode ? ` - ${customer.delivery_address.pincode}` : ''}
                </p>
              )
            )}
          </div>

          <table className="w-full text-left text-xs">
            <thead className="border-b border-brand-border uppercase text-brand-taupe">
              <tr>
                <th className="py-2 pr-3">Item</th>
                <th className="py-2 pr-3 text-right">Qty</th>
                <th className="py-2 pr-3 text-right">Unit</th>
                <th className="py-2 pr-3 text-right">Tax</th>
                <th className="py-2 text-right">Line Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-border">
              {items.map((it, idx) => (
                <tr key={idx}>
                  <td className="py-2.5 pr-3">
                    <p className="font-semibold">{it.product_name}</p>
                    {it.variant && <p className="text-[11px] text-brand-taupe">{it.variant}</p>}
                  </td>
                  <td className="py-2.5 pr-3 text-right">{it.quantity}</td>
                  <td className="py-2.5 pr-3 text-right">
                    {formatINR(Number(it.unit_price || 0) + Number(it.customization_total || 0))}
                  </td>
                  <td className="py-2.5 pr-3 text-right">
                    {Number(it.tax_rate || 0) > 0 ? `${it.tax_rate}%` : '—'}
                  </td>
                  <td className="py-2.5 text-right font-semibold">{formatINR(it.line_total)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="ml-auto max-w-xs space-y-1.5 border-t border-brand-border pt-4 text-xs">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span>{formatINR(invoice.subtotal_amount)}</span>
            </div>
            {Number(invoice.discount_amount) > 0 && (
              <div className="flex justify-between text-brand-greenDark">
                <span>Discount{invoice.coupon_code ? ` (${invoice.coupon_code})` : ''}</span>
                <span>-{formatINR(invoice.discount_amount)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span>Delivery Fee</span>
              <span>{Number(invoice.delivery_fee) > 0 ? formatINR(invoice.delivery_fee) : 'Free'}</span>
            </div>
            {Number(invoice.tax_amount) > 0 && (
              <>
                {tax.is_inter_state ? (
                  <div className="flex justify-between">
                    <span>IGST</span>
                    <span>{formatINR(tax.igst_amount)}</span>
                  </div>
                ) : (
                  <>
                    <div className="flex justify-between">
                      <span>CGST</span>
                      <span>{formatINR(tax.cgst_amount)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>SGST</span>
                      <span>{formatINR(tax.sgst_amount)}</span>
                    </div>
                  </>
                )}
              </>
            )}
            <div className="flex justify-between border-t border-brand-border pt-2 font-heading text-base font-bold">
              <span>Grand Total</span>
              <span>{formatINR(invoice.total_amount)}</span>
            </div>
          </div>

          {seller.footer && (
            <p className="border-t border-brand-border pt-4 text-center text-[11px] text-brand-taupe">
              {seller.footer}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
