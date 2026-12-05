import { supabase } from '../../lib/supabase';
import { sanitizeErrorMessage } from '../../utils/validators';

function ensureClient() {
  if (!supabase) throw new Error('Supabase is not configured. Check client/.env.');
}

export async function ensureCustomerRecord() {
  ensureClient();
  const { data, error } = await supabase.rpc('ensure_my_customer_record');
  if (error) throw new Error(sanitizeErrorMessage(error, 'Unable to initialize customer profile.'));
  return data;
}

export async function getMyCustomerProfile() {
  const customer = await ensureCustomerRecord();
  return customer;
}

export async function updateMyCustomerProfile({ full_name, phone }) {
  ensureClient();
  const customer = await ensureCustomerRecord();

  const { data, error } = await supabase
    .from('customers')
    .update({
      full_name: full_name.trim(),
      phone: phone?.trim() || null,
    })
    .eq('id', customer.id)
    .select('*')
    .single();

  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to update profile.'));

  if (customer.profile_id) {
    await supabase
      .from('profiles')
      .update({
        full_name: full_name.trim(),
        phone: phone?.trim() || null,
      })
      .eq('id', customer.profile_id);
  }

  return data;
}

export async function listMyAddresses() {
  ensureClient();
  const customer = await ensureCustomerRecord();
  const { data, error } = await supabase
    .from('customer_addresses')
    .select('*')
    .eq('customer_id', customer.id)
    .order('is_default', { ascending: false })
    .order('created_at', { ascending: false });

  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to load saved addresses.'));
  return data || [];
}

export async function saveMyAddress(payload) {
  ensureClient();
  const customer = await ensureCustomerRecord();

  if (payload.is_default) {
    await supabase
      .from('customer_addresses')
      .update({ is_default: false })
      .eq('customer_id', customer.id);
  }

  const row = {
    customer_id: customer.id,
    label: payload.label?.trim() || 'Home',
    recipient_name: payload.recipient_name.trim(),
    phone: payload.phone.trim(),
    address_line1: payload.address_line1.trim(),
    address_line2: payload.address_line2?.trim() || null,
    landmark: payload.landmark?.trim() || null,
    city: payload.city.trim(),
    state: payload.state?.trim() || 'Karnataka',
    pincode: payload.pincode.trim(),
    delivery_instructions: payload.delivery_instructions?.trim() || null,
    is_default: Boolean(payload.is_default),
  };

  if (payload.id) {
    const { data, error } = await supabase
      .from('customer_addresses')
      .update(row)
      .eq('id', payload.id)
      .eq('customer_id', customer.id)
      .select('*')
      .single();

    if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to update address.'));
    return data;
  }

  const { data, error } = await supabase
    .from('customer_addresses')
    .insert(row)
    .select('*')
    .single();

  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to save address.'));
  return data;
}

export async function deleteMyAddress(addressId) {
  ensureClient();
  const customer = await ensureCustomerRecord();
  const { error } = await supabase
    .from('customer_addresses')
    .delete()
    .eq('id', addressId)
    .eq('customer_id', customer.id);

  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to delete address.'));
}

export async function listMyOrders() {
  ensureClient();
  const customer = await ensureCustomerRecord();
  const { data, error } = await supabase
    .from('orders')
    .select('*, order_items(*)')
    .eq('customer_id', customer.id)
    .order('placed_at', { ascending: false });

  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to load orders.'));
  return data || [];
}

export async function getMyOrderDetail(orderId) {
  ensureClient();
  const customer = await ensureCustomerRecord();
  const { data, error } = await supabase
    .from('orders')
    .select('*, order_items(*), order_status_history(*)')
    .eq('id', orderId)
    .eq('customer_id', customer.id)
    .maybeSingle();

  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to load order details.'));
  return data;
}

export async function listMyWishlistProducts() {
  ensureClient();
  const customer = await ensureCustomerRecord();
  const { data, error } = await supabase
    .from('wishlists')
    .select(`
      id, product_id, created_at,
      products (
        id, name, slug, short_description, mrp, base_price, sale_price,
        stock_quantity, min_stock_level, track_inventory, availability_status, is_active,
        categories:categories!products_category_id_fkey(id, name, slug),
        product_images (id, image_url, is_primary, display_order),
        product_variants (id, variant_label, price_difference, is_available, display_order, image_url)
      )
    `)
    .eq('customer_id', customer.id)
    .order('created_at', { ascending: false });

  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to load wishlist.'));
  return (data || []).filter((w) => w.products && w.products.is_active);
}

export async function addWishlistProduct(productId) {
  ensureClient();
  const customer = await ensureCustomerRecord();
  const { error } = await supabase
    .from('wishlists')
    .upsert({ customer_id: customer.id, product_id: productId }, { onConflict: 'customer_id,product_id' });

  if (error) throw new Error(sanitizeErrorMessage(error, 'Unable to save to wishlist.'));
}

export async function removeWishlistProduct(productId) {
  ensureClient();
  const customer = await ensureCustomerRecord();
  const { error } = await supabase
    .from('wishlists')
    .delete()
    .eq('customer_id', customer.id)
    .eq('product_id', productId);

  if (error) throw new Error(sanitizeErrorMessage(error, 'Unable to remove from wishlist.'));
}

export async function listMyReviews() {
  ensureClient();
  const customer = await ensureCustomerRecord();
  const { data, error } = await supabase
    .from('reviews')
    .select('*, products(id, name, slug)')
    .eq('customer_id', customer.id)
    .order('created_at', { ascending: false });

  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to load your reviews.'));
  return data || [];
}

export async function submitProductReview({ productId, rating, title, comment }) {
  ensureClient();
  const customer = await ensureCustomerRecord();
  const { data, error } = await supabase
    .from('reviews')
    .upsert(
      {
        customer_id: customer.id,
        product_id: productId,
        rating: Number(rating),
        title: title?.trim() || null,
        comment: comment?.trim() || null,
      },
      { onConflict: 'customer_id,product_id' }
    )
    .select('*')
    .single();

  if (error) throw new Error(sanitizeErrorMessage(error, 'Failed to submit review.'));
  return data;
}
