import { describe, expect, it } from 'vitest';
import { getProductAvailability } from '../utils/availability';

describe('getProductAvailability', () => {
  it('returns In Stock when stock_quantity is greater than min_stock_level', () => {
    const res = getProductAvailability({
      is_active: true,
      track_inventory: true,
      stock_quantity: 20,
      min_stock_level: 5,
      availability_status: 'in_stock',
    });

    expect(res.status).toBe('in_stock');
    expect(res.label).toBe('In Stock');
    expect(res.canPurchase).toBe(true);
    expect(res.maxQuantity).toBe(20);
  });

  it('returns Low Stock when stock_quantity is between 1 and min_stock_level', () => {
    const res = getProductAvailability({
      is_active: true,
      track_inventory: true,
      stock_quantity: 3,
      min_stock_level: 5,
      availability_status: 'in_stock',
    });

    expect(res.status).toBe('low_stock');
    expect(res.isLowStock).toBe(true);
    expect(res.canPurchase).toBe(true);
    expect(res.maxQuantity).toBe(3);
  });

  it('returns Out of Stock when stock_quantity is 0', () => {
    const res = getProductAvailability({
      is_active: true,
      track_inventory: true,
      stock_quantity: 0,
      min_stock_level: 5,
      availability_status: 'in_stock',
    });

    expect(res.status).toBe('out_of_stock');
    expect(res.label).toBe('Out of Stock');
    expect(res.canPurchase).toBe(false);
  });

  it('returns Not Available when product is inactive', () => {
    const res = getProductAvailability({
      is_active: false,
      track_inventory: true,
      stock_quantity: 20,
      availability_status: 'in_stock',
    });

    expect(res.status).toBe('not_available');
    expect(res.label).toBe('Not Available');
    expect(res.canPurchase).toBe(false);
  });

  it('shows availability temporarily unavailable when stock is null/missing instead of assuming zero', () => {
    const res = getProductAvailability({
      is_active: true,
      track_inventory: true,
      stock_quantity: null,
      availability_status: 'in_stock',
    });

    expect(res.status).toBe('unavailable');
    expect(res.label).toBe('Availability temporarily unavailable');
    expect(res.canPurchase).toBe(false);
    expect(res.isOutOfStock).toBe(false);
  });

  it('uses variant stock when variant maintains separate stock_quantity', () => {
    const res = getProductAvailability(
      { is_active: true, track_inventory: true, stock_quantity: 10 },
      { id: 'v1', is_available: true, stock_quantity: 0 }
    );

    expect(res.status).toBe('out_of_stock');
    expect(res.canPurchase).toBe(false);
  });
});
