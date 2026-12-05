import { useStoreConfig } from '../../context/StoreConfigContext';
import { formatINR } from '../../utils/formatters';

function InfoShell({ title, subtitle, children }) {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="rounded-3xl border border-brand-border bg-white p-6 shadow-card sm:p-10">
        <h1 className="font-heading text-3xl font-bold text-brand-chocolate">{title}</h1>
        {subtitle && <p className="mt-2 text-sm text-brand-taupe">{subtitle}</p>}
        <div className="mt-6 space-y-4 text-sm leading-relaxed text-brand-charcoal">
          {children}
        </div>
      </div>
    </div>
  );
}

export function AboutPage() {
  const { business } = useStoreConfig();
  return (
    <InfoShell title={`About ${business.business_name}`} subtitle={business.tagline}>
      <p>
        {business.store_description ||
          'Scoopy Bliss is a single-brand ice cream and dessert storefront serving Karnataka, India.'}
      </p>
      <p>
        From classic scoops and customizable sundaes to celebration cakes, mini cakes, thick milkshakes,
        warm waffles, brownies, and gift boxes, every treat is crafted to bring a little happiness.
      </p>
      {(business.operating_city || business.operating_state) && (
        <p>
          <strong>Location:</strong>{' '}
          {[business.store_address, business.operating_city, business.operating_state, business.operating_country]
            .filter(Boolean)
            .join(', ')}
        </p>
      )}
    </InfoShell>
  );
}

export function ContactPage() {
  const { business } = useStoreConfig();
  return (
    <InfoShell title="Contact Us" subtitle={`Get in touch with ${business.business_name}`}>
      {business.contact_email || business.contact_phone || business.store_address ? (
        <div className="space-y-2">
          {business.contact_email && (
            <p>
              <strong>Email:</strong> {business.contact_email}
            </p>
          )}
          {business.contact_phone && (
            <p>
              <strong>Phone:</strong> {business.contact_phone}
            </p>
          )}
          {business.support_hours && (
            <p>
              <strong>Support Hours:</strong> {business.support_hours}
            </p>
          )}
          {business.store_address && (
            <p>
              <strong>Store Address:</strong> {business.store_address}
            </p>
          )}
        </div>
      ) : (
        <p className="text-brand-taupe">
          Store contact details have not been published yet. Administrators can configure email,
          phone, and support hours in Admin Settings.
        </p>
      )}
    </InfoShell>
  );
}

export function DeliveryInfoPage() {
  const { shipping } = useStoreConfig();
  return (
    <InfoShell title="Delivery & Pickup Information" subtitle="Current store fulfillment configuration">
      <p>
        <strong>Home Delivery:</strong>{' '}
        {shipping.is_delivery_enabled ? 'Enabled' : 'Currently disabled'}
      </p>
      <p>
        <strong>Store Pickup:</strong>{' '}
        {shipping.is_pickup_enabled ? 'Enabled' : 'Currently disabled'}
      </p>
      {shipping.coverage_area && (
        <p>
          <strong>Coverage Area:</strong> {shipping.coverage_area}
        </p>
      )}
      {shipping.delivery_fee != null && (
        <p>
          <strong>Standard Delivery Fee:</strong> {formatINR(shipping.delivery_fee)}
        </p>
      )}
      {shipping.free_delivery_threshold != null && (
        <p>
          <strong>Free Delivery Above:</strong> {formatINR(shipping.free_delivery_threshold)}
        </p>
      )}
      {shipping.delivery_notes && <p>{shipping.delivery_notes}</p>}
    </InfoShell>
  );
}

export function FaqsPage() {
  return (
    <InfoShell title="Frequently Asked Questions" subtitle="Ordering, customizations & tracking">
      <div>
        <h2 className="font-heading text-base font-bold text-brand-chocolate">
          Can I customize my sundaes and cakes?
        </h2>
        <p className="mt-1">
          Yes! On any product page with customization options, you can choose toppings, sauces,
          decorations, or add a custom birthday inscription before adding to cart.
        </p>
      </div>
      <div>
        <h2 className="font-heading text-base font-bold text-brand-chocolate">
          How do I track my order?
        </h2>
        <p className="mt-1">
          Visit the Track Order page and enter your order number along with the phone number or email
          used at checkout. Signed-in customers can also view all orders inside My Account.
        </p>
      </div>
    </InfoShell>
  );
}

export function ReturnsPage() {
  return (
    <InfoShell title="Cancellation & Refund Policy" subtitle="Perishable dessert guidelines">
      <p>
        Because ice creams, cakes, and desserts are freshly prepared perishable items, cancellation or
        refund requests are reviewed by our store team based on preparation and delivery status.
      </p>
      <p>
        If an item arrives damaged or incorrect, please reach out via our Contact page with your
        order number so our team can assist promptly.
      </p>
    </InfoShell>
  );
}

export function PrivacyPage() {
  const { business } = useStoreConfig();
  return (
    <InfoShell title="Privacy Policy" subtitle={`${business.business_name} customer data practices`}>
      <p>
        We collect only the contact, delivery address, and order details necessary to prepare and
        fulfill your dessert orders and manage your customer account.
      </p>
      <p>
        Authentication is handled securely by Supabase Auth, and customer-scoped records are protected
        by PostgreSQL Row Level Security.
      </p>
    </InfoShell>
  );
}

export function TermsPage() {
  const { business } = useStoreConfig();
  return (
    <InfoShell title="Terms of Service" subtitle={`${business.business_name} storefront terms`}>
      <p>
        All prices are displayed in INR (₹) and verified server-side at the time of order placement.
        Product availability depends on live store inventory.
      </p>
    </InfoShell>
  );
}
