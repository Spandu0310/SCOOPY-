import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { CheckCircle2, FileDown, Package, Printer } from 'lucide-react';
import { InvoiceModal } from '../../components/common/InvoiceModal';
import { useStoreConfig } from '../../context/StoreConfigContext';
import { getOrderDetailsByNumber } from '../../services/storefront/checkoutService';
import { formatDateTime, formatINR } from '../../utils/formatters';

function buildReceiptFromOrder(order, business) {
  if (!order) return null;
  const rawItems = Array.isArray(order.order_items)
    ? order.order_items
    : Array.isArray(order.items)
      ? order.items
      : [];

  const itemsSnapshot = rawItems.map((it) => ({
    product_name: it.product_name || 'Item',
    variant: it.variant_label || it.variant || '',
    quantity: Number(it.quantity || 1),
    unit_price: Number(it.unit_price || 0),
    customization_total: Number(it.customization_total || 0),
    tax_rate: Number(it.tax_rate || 0),
    line_total: Number(it.line_total || 0),
  }));

  const taxAmount = Number(order.tax_amount || 0);
  return {
    document_type: taxAmount > 0 && business?.gstin ? 'TAX_INVOICE' : 'ORDER_RECEIPT',
    invoice_number: `BILL-${order.order_number}`,
    order_number: order.order_number,
    order_status: order.status,
    issued_at: order.placed_at || new Date().toISOString(),
    payment_method: order.payment_method || 'cod',
    payment_status: order.payment_status || 'pending',
    coupon_code: order.coupon_code || null,
    subtotal_amount: Number(order.subtotal_amount || 0),
    discount_amount: Number(order.discount_amount || 0),
    delivery_fee: Number(order.delivery_fee || 0),
    tax_amount: taxAmount,
    total_amount: Number(order.total_amount || 0),
    tax_breakdown: {
      is_inter_state: false,
      cgst_amount: Number((taxAmount / 2).toFixed(2)),
      sgst_amount: Number((taxAmount - Number((taxAmount / 2).toFixed(2))).toFixed(2)),
    },
    seller_snapshot: {
      business_name: business?.business_name || 'Scoopy Bliss',
      tagline: business?.tagline || 'Every Scoop, A Little Happiness!',
      logo_url: business?.logo_url || '/scoopy-bliss-logo.png',
      address: business?.store_address || '',
      city: business?.operating_city || '',
      state: business?.operating_state || 'Karnataka',
      country: business?.operating_country || 'India',
      gstin: business?.gstin || '',
      footer: 'Thank you for ordering from Scoopy Bliss!',
    },
    customer_snapshot: {
      name: order.customer_name || 'Customer',
      phone: order.customer_phone || '',
      email: order.customer_email || '',
      fulfillment_method: order.fulfillment_method || 'delivery',
      delivery_address: order.delivery_address || {},
    },
    items_snapshot: itemsSnapshot,
  };
}

export function OrderConfirmationPage() {
  const { orderNumber } = useParams();
  const location = useLocation();
  const { business } = useStoreConfig();

  const [order, setOrder] = useState(location.state?.order || null);
  const [dbInvoice, setDbInvoice] = useState(location.state?.invoice || null);
  const [modalState, setModalState] = useState({ open: false, autoPrint: false });

  useEffect(() => {
    if (!orderNumber) return;
    if (order && dbInvoice) return;
    let active = true;
    getOrderDetailsByNumber(orderNumber)
      .then((res) => {
        if (!active || !res) return;
        if (res.order) setOrder((prev) => ({ ...prev, ...res.order }));
        if (res.invoice) setDbInvoice(res.invoice);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [orderNumber, order, dbInvoice]);

  const printableInvoice = useMemo(() => {
    if (dbInvoice) {
      return {
        ...dbInvoice,
        order_number: dbInvoice.order_number || order?.order_number || orderNumber,
        order_status: dbInvoice.order_status || order?.status,
        coupon_code: dbInvoice.coupon_code || order?.coupon_code,
        seller_snapshot: {
          tagline: business?.tagline || 'Every Scoop, A Little Happiness!',
          logo_url: business?.logo_url || '/scoopy-bliss-logo.png',
          ...(dbInvoice.seller_snapshot || {}),
        },
        customer_snapshot: {
          fulfillment_method: order?.fulfillment_method || 'delivery',
          ...(dbInvoice.customer_snapshot || {}),
        },
      };
    }
    return buildReceiptFromOrder(order, business);
  }, [dbInvoice, order, orderNumber, business]);

  return (
    <div className="mx-auto max-w-2xl px-4 py-14">
      <div className="rounded-3xl border border-brand-border bg-white p-8 text-center shadow-elevated">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-brand-green/20 text-brand-greenDark">
          <CheckCircle2 className="h-9 w-9" />
        </div>
        <h1 className="mt-4 font-heading text-3xl font-bold text-brand-chocolate">
          {order?.payment_status === 'paid' ? 'Payment Verified & Order Confirmed!' : 'Order Placed!'}
        </h1>
        <p className="mt-2 text-sm text-brand-taupe">
          Thank you for ordering from Scoopy Bliss. Your order reference number is:
        </p>
        <p className="mt-3 inline-block rounded-xl bg-brand-paleBlush px-5 py-2 font-heading text-xl font-bold text-brand-pinkDeep">
          {orderNumber}
        </p>

        {order && (
          <div className="mt-6 space-y-2 rounded-2xl border border-brand-border bg-brand-cream/60 p-5 text-left text-sm">
            <div className="flex justify-between">
              <span className="text-brand-taupe">Status</span>
              <span className="font-semibold text-brand-chocolate">{order.status}</span>
            </div>
            {order.payment_method && (
              <div className="flex justify-between">
                <span className="text-brand-taupe">Payment Method</span>
                <span className="font-semibold uppercase text-brand-chocolate">
                  {order.payment_method === 'cod' ? 'Cash on Delivery (COD)' : order.payment_method}
                </span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-brand-taupe">Payment Status</span>
              <span className="font-semibold uppercase text-brand-chocolate">
                {order.payment_status?.replace('_', ' ')}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-brand-taupe">Placed At</span>
              <span className="font-medium text-brand-chocolate">
                {formatDateTime(order.placed_at)}
              </span>
            </div>
            <div className="flex justify-between border-t border-brand-border pt-2 font-heading text-base font-bold text-brand-chocolate">
              <span>Total Amount</span>
              <span>{formatINR(order.total_amount)}</span>
            </div>
          </div>
        )}

        <div className="mt-7 flex flex-wrap justify-center gap-3">
          {printableInvoice && (
            <>
              <button
                type="button"
                onClick={() => setModalState({ open: true, autoPrint: true })}
                className="inline-flex items-center gap-2 rounded-full bg-brand-chocolate px-5 py-3 text-sm font-semibold text-white hover:bg-brand-pinkDeep"
              >
                <Printer className="h-4 w-4" />
                Print Bill
              </button>
              <button
                type="button"
                onClick={() => setModalState({ open: true, autoPrint: false })}
                className="inline-flex items-center gap-2 rounded-full border border-brand-chocolate bg-white px-5 py-3 text-sm font-semibold text-brand-chocolate hover:bg-brand-paleBlush"
              >
                <FileDown className="h-4 w-4" />
                Download Invoice PDF
              </button>
            </>
          )}
          <Link
            to={`/track-order?order=${encodeURIComponent(orderNumber || '')}`}
            className="inline-flex items-center gap-2 rounded-full bg-brand-pinkDeep px-6 py-3 text-sm font-semibold text-white hover:bg-brand-pink"
          >
            <Package className="h-4 w-4" />
            Track Order
          </Link>
          <Link
            to="/shop"
            className="inline-flex items-center rounded-full border border-brand-border bg-white px-6 py-3 text-sm font-semibold text-brand-chocolate hover:bg-brand-paleBlush"
          >
            Continue Shopping
          </Link>
        </div>
      </div>

      {modalState.open && printableInvoice && (
        <InvoiceModal
          invoice={printableInvoice}
          autoPrint={modalState.autoPrint}
          onClose={() => setModalState({ open: false, autoPrint: false })}
        />
      )}
    </div>
  );
}
