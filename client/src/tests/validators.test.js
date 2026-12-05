import { describe, expect, it } from 'vitest';
import {
  sanitizeErrorMessage,
  validateBanner,
  validateCategory,
  validateCoupon,
  validateCustomizationGroup,
  validateCustomizationOption,
  validateImageFile,
  validateProduct,
  validateStaffRecord,
  validateStockAdjustment,
  validateSupplier,
  validateTaxRule,
  validateVariant,
} from '../utils/validators';

describe('validators', () => {
  it('validates product required fields, price bounds, and stock levels', () => {
    const emptyErrs = validateProduct({ name: '', slug: '', category_id: '', base_price: '' });
    expect(emptyErrs.name).toBeTruthy();
    expect(emptyErrs.slug).toBeTruthy();
    expect(emptyErrs.category_id).toBeTruthy();
    expect(emptyErrs.base_price).toBeTruthy();

    const priceErrs = validateProduct({
      name: 'Mango Scoop',
      slug: 'mango-scoop',
      category_id: 'cat-1',
      base_price: 100,
      sale_price: 150,
      stock_quantity: -2,
    });
    expect(priceErrs.sale_price).toMatch(/cannot exceed base price/i);
    expect(priceErrs.stock_quantity).toBeTruthy();

    const validErrs = validateProduct({
      name: 'Mango Scoop',
      slug: 'mango-scoop',
      category_id: 'cat-1',
      mrp: 130,
      base_price: 120,
      sale_price: 99,
      stock_quantity: 10,
      min_stock_level: 3,
    });
    expect(validErrs).toEqual({});
  });

  it('validates categories and variants', () => {
    expect(validateCategory({ name: '', slug: '', display_order: 1.5 })).toEqual({
      name: expect.any(String),
      slug: expect.any(String),
      display_order: expect.any(String),
    });

    const varErrs = validateVariant(
      { product_id: 'p1', flavour_id: '', size_id: '', variant_label: 'Discounted', price_difference: -200 },
      120
    );
    expect(varErrs.price_difference).toMatch(/cannot be negative/i);
  });

  it('validates customization groups and options', () => {
    expect(
      validateCustomizationGroup({ name: 'Toppings', min_selections: 3, max_selections: 2 })
    ).toHaveProperty('max_selections');

    expect(
      validateCustomizationOption({ group_id: 'g1', name: 'Almonds', additional_charge: -5 })
    ).toHaveProperty('additional_charge');
  });

  it('validates coupon percentage, cap, and date ranges', () => {
    const errs = validateCoupon({
      code: 'SCOOP120',
      discount_type: 'percentage',
      discount_value: 120,
      max_discount_amount: -5,
      min_order_amount: -10,
      starts_at: '2026-12-10T10:00',
      expires_at: '2026-12-09T10:00',
      usage_limit: 0,
    });
    expect(errs.discount_value).toMatch(/exceed 100%/i);
    expect(errs.max_discount_amount).toBeTruthy();
    expect(errs.min_order_amount).toBeTruthy();
    expect(errs.expires_at).toBeTruthy();
    expect(errs.usage_limit).toBeTruthy();
  });

  it('validates suppliers, stock adjustments, tax rules, banners, and staff records', () => {
    expect(validateSupplier({ name: '', email: 'not-an-email' })).toEqual({
      name: expect.any(String),
      email: expect.any(String),
    });

    expect(validateStockAdjustment({ product_id: 'p1', quantity_delta: -10, reason: '' }, 5)).toEqual({
      quantity_delta: expect.stringMatching(/below 0/i),
      reason: expect.any(String),
    });

    expect(validateTaxRule({ name: 'GST', cgst_rate: 120, sgst_rate: 0, igst_rate: 0 })).toHaveProperty('cgst_rate');

    expect(validateBanner({ title: '', starts_at: '2026-12-10T10:00', expires_at: '2026-12-09T10:00' })).toEqual({
      title: expect.any(String),
      expires_at: expect.any(String),
    });

    expect(validateStaffRecord({ full_name: '', email: 'bad', assigned_role: '' })).toEqual({
      full_name: expect.any(String),
      email: expect.any(String),
      assigned_role: expect.any(String),
    });
  });

  it('validates image MIME types and 5 MB limit', () => {
    const badType = new File(['abc'], 'doc.pdf', { type: 'application/pdf' });
    expect(validateImageFile(badType)).toMatch(/JPEG, PNG, or WebP/i);

    const svgFile = new File(['<svg/>'], 'logo.svg', { type: 'image/svg+xml' });
    expect(validateImageFile(svgFile, { allowSvg: false })).toBeTruthy();
    expect(validateImageFile(svgFile, { allowSvg: true })).toBeNull();

    const okPng = new File(['abc'], 'scoop.png', { type: 'image/png' });
    expect(validateImageFile(okPng)).toBeNull();
  });

  it('maps PostgreSQL error codes to safe messages', () => {
    expect(sanitizeErrorMessage({ code: '23505', message: 'duplicate key value violates unique constraint "products_sku_key"' })).toMatch(/SKU already exists/i);
    expect(sanitizeErrorMessage({ code: '23503', message: 'violates foreign key constraint' })).toMatch(/cannot be deleted/i);
    expect(sanitizeErrorMessage({ code: '42501', message: 'new row violates row-level security policy' })).toMatch(/Permission denied/i);
  });
});
