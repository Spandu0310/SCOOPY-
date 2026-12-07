import { Printer, X } from 'lucide-react';
import { formatDateTime, formatINR } from '../../utils/formatters';

export function InvoiceModal({ invoice, onClose }) {
  if (!invoice) return null;

  const seller = invoice.seller_snapshot || {};
  const customer = invoice.customer_snapshot || {};
  const tax = invoice.tax_breakdown || {};
  const items = Array.isArray(invoice.items_snapshot) ? invoice.items_snapshot : [];
  const isTaxInvoice = invoice.document_type === 'TAX_INVOICE';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-chocolate/50 p-4">
      <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-3xl bg-white p-6 shadow-elevated sm:p-8 print:max-h-none print:shadow-none">
        <div className="mb-6 flex items-center justify-between border-b border-brand-border pb-4 print:hidden">
          <h2 className="font-heading text-lg font-bold text-brand-chocolate">
            {isTaxInvoice ? 'Tax Invoice' : 'Order Receipt'} — {invoice.invoice_number}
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
        <div className="space-y-6 text-sm text-brand-chocolate">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-brand-border pb-5">
            <div>
              <h3 className="font-heading text-2xl font-extrabold text-brand-pinkDeep">
                {seller.business_name || 'Scoopy Bliss'}
              </h3>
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

            <div className="text-right text-xs">
              <p className="font-heading text-base font-bold uppercase tracking-wide">
                {isTaxInvoice ? 'TAX INVOICE' : 'RETAIL RECEIPT'}
              </p>
              <p className="mt-1 font-mono font-semibold">{invoice.invoice_number}</p>
              <p className="text-brand-taupe">Issued: {formatDateTime(invoice.issued_at)}</p>
              <p className="mt-1 uppercase">
                Payment: <strong>{invoice.payment_method}</strong> ({invoice.payment_status})
              </p>
            </div>
          </div>

          <div className="rounded-2xl bg-brand-cream/60 p-4 text-xs">
            <p className="font-bold uppercase text-brand-taupe">Billed / Delivered To</p>
            <p className="mt-1 font-semibold text-brand-chocolate">{customer.name}</p>
            {customer.phone && <p>Phone: {customer.phone}</p>}
            {customer.email && <p>Email: {customer.email}</p>}
            {customer.delivery_address?.address_line1 && (
              <p className="mt-1">
                {customer.delivery_address.address_line1}, {customer.delivery_address.city},{' '}
                {customer.delivery_address.state} - {customer.delivery_address.pincode}
              </p>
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
                <span>Discount</span>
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
