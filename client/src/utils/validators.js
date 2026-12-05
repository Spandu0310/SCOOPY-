import {
  ALLOWED_IMAGE_MIME_TYPES,
  ALLOWED_LOGO_MIME_TYPES,
  MAX_IMAGE_SIZE_BYTES,
} from '../lib/supabase';

export function validateProduct(data) {
  const errors = {};
  if (!data.name?.trim()) errors.name = 'Product name is required.';
  if (!data.slug?.trim()) errors.slug = 'Product slug is required.';
  if (!data.category_id) errors.category_id = 'Category selection is required.';

  const basePrice = Number(data.base_price);
  if (data.base_price === '' || data.base_price === null || Number.isNaN(basePrice) || basePrice < 0) {
    errors.base_price = 'Base price must be 0 or greater.';
  }

  if (data.mrp !== '' && data.mrp !== null && data.mrp !== undefined) {
    const mrp = Number(data.mrp);
    if (Number.isNaN(mrp) || mrp < 0) {
      errors.mrp = 'MRP must be 0 or greater.';
    }
  }

  if (data.sale_price !== '' && data.sale_price !== null && data.sale_price !== undefined) {
    const salePrice = Number(data.sale_price);
    if (Number.isNaN(salePrice) || salePrice < 0) {
      errors.sale_price = 'Selling/sale price must be 0 or greater.';
    } else if (!Number.isNaN(basePrice) && salePrice > basePrice) {
      errors.sale_price = 'Sale price cannot exceed base price.';
    }
  }

  if (data.stock_quantity !== '' && data.stock_quantity !== undefined) {
    const stock = Number(data.stock_quantity);
    if (Number.isNaN(stock) || stock < 0 || !Number.isInteger(stock)) {
      errors.stock_quantity = 'Stock quantity must be a whole number >= 0.';
    }
  }

  if (data.min_stock_level !== '' && data.min_stock_level !== undefined) {
    const minStock = Number(data.min_stock_level);
    if (Number.isNaN(minStock) || minStock < 0 || !Number.isInteger(minStock)) {
      errors.min_stock_level = 'Minimum stock level must be a whole number >= 0.';
    }
  }

  return errors;
}

export function validateCategory(data) {
  const errors = {};
  if (!data.name?.trim()) errors.name = 'Category name is required.';
  if (!data.slug?.trim()) errors.slug = 'Category slug is required.';
  const order = Number(data.display_order ?? 0);
  if (Number.isNaN(order) || !Number.isInteger(order)) {
    errors.display_order = 'Display order must be a whole number.';
  }
  return errors;
}

export function validateVariant(data, effectiveProductPrice = 0) {
  const errors = {};
  if (!data.product_id) errors.product_id = 'Product is required.';
  if (!data.flavour_id && !data.size_id && !data.variant_label?.trim()) {
    errors.variant_label = 'Select a flavour, a size, or provide a variant label.';
  }
  const diff = Number(data.price_difference ?? 0);
  if (Number.isNaN(diff)) {
    errors.price_difference = 'Price difference must be a valid number.';
  } else if (Number(effectiveProductPrice) + diff < 0) {
    errors.price_difference = 'Resulting variant price cannot be negative.';
  }
  return errors;
}

export function validateCustomizationGroup(data) {
  const errors = {};
  if (!data.name?.trim()) errors.name = 'Group name is required.';
  const min = Number(data.min_selections ?? 0);
  const max = Number(data.max_selections ?? 1);
  if (Number.isNaN(min) || min < 0) errors.min_selections = 'Min selections must be 0 or greater.';
  if (Number.isNaN(max) || max < 1) errors.max_selections = 'Max selections must be at least 1.';
  if (!Number.isNaN(min) && !Number.isNaN(max) && min > max) {
    errors.max_selections = 'Max selections must be greater than or equal to min selections.';
  }
  return errors;
}

export function validateCustomizationOption(data) {
  const errors = {};
  if (!data.group_id) errors.group_id = 'Customization group is required.';
  if (!data.name?.trim()) errors.name = 'Option name is required.';
  const charge = Number(data.additional_charge ?? 0);
  if (Number.isNaN(charge) || charge < 0) {
    errors.additional_charge = 'Additional charge must be 0 or greater.';
  }
  return errors;
}

export function validateCoupon(data) {
  const errors = {};
  if (!data.code?.trim()) {
    errors.code = 'Coupon code is required.';
  } else if (!/^[A-Za-z0-9_-]{3,32}$/.test(data.code.trim())) {
    errors.code = 'Use 3–32 alphanumeric characters, hyphens, or underscores.';
  }

  const val = Number(data.discount_value);
  if (Number.isNaN(val) || val <= 0) {
    errors.discount_value = 'Discount value must be greater than 0.';
  } else if (data.discount_type === 'percentage' && val > 100) {
    errors.discount_value = 'Percentage discount cannot exceed 100%.';
  }

  if (data.max_discount_amount !== '' && data.max_discount_amount !== null && data.max_discount_amount !== undefined) {
    const maxDisc = Number(data.max_discount_amount);
    if (Number.isNaN(maxDisc) || maxDisc <= 0) {
      errors.max_discount_amount = 'Max discount must be greater than 0.';
    }
  }

  const minOrder = Number(data.min_order_amount ?? 0);
  if (Number.isNaN(minOrder) || minOrder < 0) {
    errors.min_order_amount = 'Minimum order amount must be 0 or greater.';
  }

  if (data.usage_limit !== '' && data.usage_limit !== null && data.usage_limit !== undefined) {
    const limit = Number(data.usage_limit);
    if (Number.isNaN(limit) || !Number.isInteger(limit) || limit <= 0) {
      errors.usage_limit = 'Usage limit must be a positive whole number.';
    }
  }

  if (data.starts_at && data.expires_at) {
    if (new Date(data.expires_at) <= new Date(data.starts_at)) {
      errors.expires_at = 'Expiry date must be after start date.';
    }
  }

  return errors;
}

export function validateSupplier(data) {
  const errors = {};
  if (!data.name?.trim()) errors.name = 'Supplier name is required.';
  if (data.email?.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email.trim())) {
    errors.email = 'Enter a valid email address.';
  }
  return errors;
}

export function validateStockAdjustment(data, currentStock = 0) {
  const errors = {};
  if (!data.product_id) errors.product_id = 'Product is required.';
  const delta = Number(data.quantity_delta);
  if (Number.isNaN(delta) || !Number.isInteger(delta) || delta === 0) {
    errors.quantity_delta = 'Adjustment quantity must be a non-zero whole number.';
  } else if (Number(currentStock) + delta < 0) {
    errors.quantity_delta = `Stock cannot go below 0 (current stock: ${currentStock}).`;
  }
  if (!data.reason?.trim()) errors.reason = 'Reason for stock adjustment is required.';
  return errors;
}

export function validateTaxRule(data) {
  const errors = {};
  if (!data.name?.trim()) errors.name = 'Tax rule name is required.';
  for (const field of ['cgst_rate', 'sgst_rate', 'igst_rate']) {
    const val = Number(data[field] ?? 0);
    if (Number.isNaN(val) || val < 0 || val > 100) {
      errors[field] = 'Rate must be between 0 and 100.';
    }
  }
  if (data.effective_from && data.effective_to && data.effective_to < data.effective_from) {
    errors.effective_to = 'Effective To date cannot be earlier than Effective From.';
  }
  return errors;
}

export function validateBanner(data) {
  const errors = {};
  if (!data.title?.trim()) errors.title = 'Banner title is required.';
  if (data.starts_at && data.expires_at && new Date(data.expires_at) <= new Date(data.starts_at)) {
    errors.expires_at = 'End date must be after start date.';
  }
  return errors;
}

export function validateStaffRecord(data, { requirePassword = false } = {}) {
  const errors = {};
  if (!data.full_name?.trim()) errors.full_name = 'Staff name is required.';
  if (!data.email?.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email.trim())) {
    errors.email = 'Valid staff email is required.';
  }
  if (!data.assigned_role) errors.assigned_role = 'Assigned role is required.';
  if (requirePassword) {
    const pwd = String(data.password || '');
    if (pwd.length < 8) {
      errors.password = 'Password must be at least 8 characters long.';
    } else if (!/[A-Za-z]/.test(pwd) || !/[0-9]/.test(pwd)) {
      errors.password = 'Password must include at least one letter and one number.';
    }
    if (pwd !== String(data.confirm_password || '')) {
      errors.confirm_password = 'Passwords do not match.';
    }
  }
  return errors;
}

export function validateImageFile(file, { allowSvg = false } = {}) {
  if (!file) return 'Please choose an image file.';
  const allowed = allowSvg ? ALLOWED_LOGO_MIME_TYPES : ALLOWED_IMAGE_MIME_TYPES;
  if (!allowed.includes(file.type)) {
    return allowSvg
      ? 'Only JPEG, PNG, WebP, or SVG files are allowed.'
      : 'Only JPEG, PNG, or WebP images are allowed.';
  }
  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    return 'Image file size must be 5 MB or smaller.';
  }
  return null;
}

export function sanitizeErrorMessage(err, fallback = 'An unexpected error occurred. Please try again.') {
  if (!err) return fallback;
  const code = err.code || '';
  const msg = String(err.message || '');

  if (code === '23505') {
    if (msg.includes('sku')) return 'This SKU already exists. Please use a unique SKU.';
    if (msg.includes('slug')) return 'This slug is already in use. Please choose another.';
    if (msg.includes('code')) return 'This coupon code already exists.';
    if (msg.includes('email')) return 'This email address is already registered on another record.';
    if (msg.includes('uq_product_variant_combo')) return 'This flavour and size combination already exists for this product.';
    return 'A record with this unique value already exists.';
  }
  if (code === '23503') {
    return 'This item cannot be deleted because it is linked to existing records or historical orders.';
  }
  if (code === '42501' || msg.toLowerCase().includes('row-level security')) {
    return 'Permission denied. Administrator authorization is required for this action.';
  }
  if (msg.includes('Invalid login credentials')) {
    return 'Invalid email or password.';
  }

  return msg || fallback;
}
