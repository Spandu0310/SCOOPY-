/**
 * Shared stock & availability evaluator for both Storefront and Admin views.
 * Never assumes missing/null stock is zero.
 */

export function getProductAvailability(product, variant = null) {
  if (!product) {
    return {
      status: 'unavailable',
      label: 'Availability temporarily unavailable',
      canPurchase: false,
      maxQuantity: 0,
      isLowStock: false,
      isOutOfStock: false,
      isUnavailable: true,
    };
  }

  if (product.is_active === false || product.availability_status === 'discontinued') {
    return {
      status: 'not_available',
      label: 'Not Available',
      canPurchase: false,
      maxQuantity: 0,
      isLowStock: false,
      isOutOfStock: false,
      isUnavailable: true,
    };
  }

  if (variant && variant.is_available === false) {
    return {
      status: 'out_of_stock',
      label: 'Variant Unavailable',
      canPurchase: false,
      maxQuantity: 0,
      isLowStock: false,
      isOutOfStock: true,
      isUnavailable: false,
    };
  }

  // If inventory tracking is explicitly disabled, rely on availability_status
  if (product.track_inventory === false) {
    if (product.availability_status === 'out_of_stock') {
      return {
        status: 'out_of_stock',
        label: 'Out of Stock',
        canPurchase: false,
        maxQuantity: 0,
        isLowStock: false,
        isOutOfStock: true,
        isUnavailable: false,
      };
    }
    return {
      status: 'in_stock',
      label: 'In Stock',
      canPurchase: true,
      maxQuantity: 99,
      isLowStock: product.availability_status === 'low_stock',
      isOutOfStock: false,
      isUnavailable: false,
    };
  }

  // Tracked inventory: check variant-level stock if present, otherwise product-level stock_quantity
  const rawStock =
    variant && variant.stock_quantity !== undefined && variant.stock_quantity !== null
      ? variant.stock_quantity
      : product.stock_quantity;

  if (rawStock === null || rawStock === undefined || rawStock === '') {
    return {
      status: 'unavailable',
      label: 'Availability temporarily unavailable',
      canPurchase: false,
      maxQuantity: 0,
      isLowStock: false,
      isOutOfStock: false,
      isUnavailable: true,
    };
  }

  const qty = Number(rawStock);
  if (Number.isNaN(qty)) {
    return {
      status: 'unavailable',
      label: 'Availability temporarily unavailable',
      canPurchase: false,
      maxQuantity: 0,
      isLowStock: false,
      isOutOfStock: false,
      isUnavailable: true,
    };
  }

  if (qty <= 0) {
    return {
      status: 'out_of_stock',
      label: 'Out of Stock',
      canPurchase: false,
      maxQuantity: 0,
      isLowStock: false,
      isOutOfStock: true,
      isUnavailable: false,
    };
  }

  const minLevel = Number(product.min_stock_level ?? 5);
  if (qty <= minLevel || product.availability_status === 'low_stock') {
    return {
      status: 'low_stock',
      label: `Low Stock (${qty} left)`,
      canPurchase: true,
      maxQuantity: qty,
      isLowStock: true,
      isOutOfStock: false,
      isUnavailable: false,
    };
  }

  return {
    status: 'in_stock',
    label: 'In Stock',
    canPurchase: true,
    maxQuantity: qty,
    isLowStock: false,
    isOutOfStock: false,
    isUnavailable: false,
  };
}
