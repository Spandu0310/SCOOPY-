/**
 * Storefront pricing & GST preview helpers.
 * Note: Authoritative totals, coupons, taxes, and delivery fees are always
 * re-computed and verified on the server by `place_customer_order`.
 */

export function getEffectiveUnitPrice(product, variant = null) {
  const base = Number(product?.sale_price ?? product?.base_price ?? 0);
  const variantDiff = Number(variant?.price_difference ?? 0);
  return Math.max(0, Math.round((base + variantDiff) * 100) / 100);
}

export function getOriginalUnitPrice(product, variant = null) {
  const mrpOrBase = Number(product?.mrp ?? product?.base_price ?? 0);
  const variantDiff = Number(variant?.price_difference ?? 0);
  return Math.max(0, Math.round((mrpOrBase + variantDiff) * 100) / 100);
}

export function getDiscountPercent(originalPrice, sellingPrice) {
  if (!originalPrice || originalPrice <= sellingPrice) return 0;
  return Math.round(((originalPrice - sellingPrice) / originalPrice) * 100);
}

export function getCustomizationUnitTotal(customizations = []) {
  return (customizations || []).reduce(
    (sum, item) => sum + Math.max(0, Number(item?.additional_charge ?? 0)),
    0
  );
}

export function calculateCartItemTotals(item, defaultTaxRule = null) {
  const unitPrice = Number(item?.unitPrice ?? 0);
  const customizationTotal = getCustomizationUnitTotal(item?.customizations);
  const quantity = Math.max(1, Number(item?.quantity ?? 1));
  const lineBase = Math.round((unitPrice + customizationTotal) * quantity * 100) / 100;

  const taxRule = item?.taxRule || defaultTaxRule;
  const taxRate = taxRule
    ? Number(taxRule.cgst_rate || 0) + Number(taxRule.sgst_rate || 0) + Number(taxRule.igst_rate || 0)
    : 0;
  const isTaxInclusive = taxRule ? Boolean(taxRule.is_tax_inclusive) : true;

  let taxAmount = 0;
  let lineTotal = lineBase;
  if (taxRate > 0) {
    if (isTaxInclusive) {
      taxAmount = Math.round((lineBase - lineBase / (1 + taxRate / 100)) * 100) / 100;
      lineTotal = lineBase;
    } else {
      taxAmount = Math.round(((lineBase * taxRate) / 100) * 100) / 100;
      lineTotal = Math.round((lineBase + taxAmount) * 100) / 100;
    }
  }

  return {
    unitPrice,
    customizationTotal,
    quantity,
    lineBase,
    taxRate,
    isTaxInclusive,
    taxAmount,
    exclusiveTaxAmount: isTaxInclusive ? 0 : taxAmount,
    lineTotal,
  };
}

export function calculateOrderSummary({
  items = [],
  coupon = null,
  shipping = null,
  fulfillmentMethod = 'delivery',
  defaultTaxRule = null,
}) {
  let subtotal = 0;
  let exclusiveTaxTotal = 0;
  let totalTaxIncludedOrAdded = 0;

  for (const item of items) {
    const line = calculateCartItemTotals(item, defaultTaxRule);
    subtotal += line.lineBase;
    exclusiveTaxTotal += line.exclusiveTaxAmount;
    totalTaxIncludedOrAdded += line.taxAmount;
  }

  subtotal = Math.round(subtotal * 100) / 100;
  exclusiveTaxTotal = Math.round(exclusiveTaxTotal * 100) / 100;
  totalTaxIncludedOrAdded = Math.round(totalTaxIncludedOrAdded * 100) / 100;

  let discountAmount = 0;
  if (coupon?.valid) {
    if (coupon.discount_type === 'percentage') {
      discountAmount = Math.round(((subtotal * Number(coupon.discount_value || 0)) / 100) * 100) / 100;
      if (coupon.max_discount_amount != null && discountAmount > Number(coupon.max_discount_amount)) {
        discountAmount = Number(coupon.max_discount_amount);
      }
    } else {
      discountAmount = Math.min(Number(coupon.discount_value || 0), subtotal);
    }
  }

  let deliveryFee = 0;
  if (fulfillmentMethod === 'delivery' && shipping?.is_delivery_enabled) {
    const threshold = shipping.free_delivery_threshold != null ? Number(shipping.free_delivery_threshold) : null;
    if (threshold != null && subtotal >= threshold) {
      deliveryFee = 0;
    } else {
      deliveryFee = Number(shipping.delivery_fee || 0);
    }
  }

  const grandTotal = Math.max(
    0,
    Math.round((subtotal - discountAmount + exclusiveTaxTotal + deliveryFee) * 100) / 100
  );

  return {
    subtotal,
    discountAmount,
    exclusiveTaxTotal,
    totalTaxIncludedOrAdded,
    deliveryFee,
    grandTotal,
  };
}

export function calculateGstBreakdown({
  taxAmount = 0,
  sellerState = 'Karnataka',
  supplyState = 'Karnataka',
  gstEnabled = false,
}) {
  const cleanTax = Math.max(0, Math.round(Number(taxAmount || 0) * 100) / 100);
  if (!gstEnabled || cleanTax <= 0) {
    return { isInterState: false, cgstAmount: 0, sgstAmount: 0, igstAmount: 0 };
  }

  const isInterState =
    String(supplyState || sellerState).trim().toLowerCase() !==
    String(sellerState || 'Karnataka').trim().toLowerCase();

  if (isInterState) {
    return { isInterState: true, cgstAmount: 0, sgstAmount: 0, igstAmount: cleanTax };
  }

  const cgstAmount = Math.round((cleanTax / 2) * 100) / 100;
  const sgstAmount = Math.round((cleanTax - cgstAmount) * 100) / 100;
  return { isInterState: false, cgstAmount, sgstAmount, igstAmount: 0 };
}

export function isPincodeServiceable(pincode, shipping = null) {
  const list = Array.isArray(shipping?.serviceable_pincodes)
    ? shipping.serviceable_pincodes.map((p) => String(p).trim()).filter(Boolean)
    : [];
  if (list.length === 0) return true;
  return list.includes(String(pincode || '').trim());
}
