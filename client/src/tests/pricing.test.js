import { describe, expect, it } from 'vitest';
import {
  calculateCartItemTotals,
  calculateOrderSummary,
  getDiscountPercent,
  getEffectiveUnitPrice,
  getOriginalUnitPrice,
} from '../utils/pricing';

describe('Storefront pricing & GST preview helpers', () => {
  it('computes effective and original unit prices with variant differential', () => {
    const product = { mrp: 200, base_price: 180, sale_price: 150 };
    const variant = { price_difference: 40 };

    expect(getEffectiveUnitPrice(product, variant)).toBe(190);
    expect(getOriginalUnitPrice(product, variant)).toBe(240);
    expect(getDiscountPercent(200, 150)).toBe(25);
  });

  it('handles tax-inclusive vs tax-exclusive GST calculations', () => {
    const inclusiveRule = { cgst_rate: 2.5, sgst_rate: 2.5, igst_rate: 0, is_tax_inclusive: true };
    const exclusiveRule = { cgst_rate: 9, sgst_rate: 9, igst_rate: 0, is_tax_inclusive: false };

    const item = {
      unitPrice: 100,
      customizations: [{ additional_charge: 20 }],
      quantity: 2,
    };

    const inc = calculateCartItemTotals(item, inclusiveRule);
    expect(inc.lineBase).toBe(240);
    expect(inc.exclusiveTaxAmount).toBe(0);
    expect(inc.lineTotal).toBe(240);

    const exc = calculateCartItemTotals(item, exclusiveRule);
    expect(exc.lineBase).toBe(240);
    expect(exc.exclusiveTaxAmount).toBe(43.2);
    expect(exc.lineTotal).toBe(283.2);
  });

  it('computes order summary with capped percentage coupon and free delivery threshold', () => {
    const items = [
      { unitPrice: 300, customizations: [], quantity: 2 },
    ];
    const coupon = {
      valid: true,
      discount_type: 'percentage',
      discount_value: 20,
      max_discount_amount: 100,
    };
    const shipping = {
      is_delivery_enabled: true,
      delivery_fee: 40,
      free_delivery_threshold: 500,
    };

    const summary = calculateOrderSummary({
      items,
      coupon,
      shipping,
      fulfillmentMethod: 'delivery',
    });

    expect(summary.subtotal).toBe(600);
    expect(summary.discountAmount).toBe(100);
    expect(summary.deliveryFee).toBe(0);
    expect(summary.grandTotal).toBe(500);
  });
});
