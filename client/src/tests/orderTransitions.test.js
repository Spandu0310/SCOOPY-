import { describe, expect, it } from 'vitest';
import {
  getAllowedNextStatuses,
  isValidSaleOrder,
  requiresTransitionConfirmation,
  summarizeOrdersForReport,
} from '../utils/orderTransitions';

describe('orderTransitions & reporting rules', () => {
  it('enforces controlled status transitions', () => {
    expect(getAllowedNextStatuses('Order Placed')).toEqual(['Order Confirmed', 'Cancelled']);
    expect(getAllowedNextStatuses('Delivered')).toEqual(['Refunded']);
    expect(getAllowedNextStatuses('Refunded')).toEqual([]);
  });

  it('flags destructive/final transitions for confirmation', () => {
    expect(requiresTransitionConfirmation('Cancelled')).toBe(true);
    expect(requiresTransitionConfirmation('Refunded')).toBe(true);
    expect(requiresTransitionConfirmation('Delivered')).toBe(true);
    expect(requiresTransitionConfirmation('Preparing')).toBe(false);
  });

  it('excludes unpaid, cancelled, and refunded orders from valid sales', () => {
    const sampleOrders = [
      { id: '1', status: 'Delivered', payment_status: 'paid', total_amount: 500 },
      { id: '2', status: 'Order Confirmed', payment_status: 'paid', total_amount: 250 },
      { id: '3', status: 'Order Placed', payment_status: 'pending', total_amount: 400 },
      { id: '4', status: 'Cancelled', payment_status: 'paid', total_amount: 300 },
      { id: '5', status: 'Refunded', payment_status: 'refunded', total_amount: 150 },
    ];

    expect(isValidSaleOrder(sampleOrders[0])).toBe(true);
    expect(isValidSaleOrder(sampleOrders[2])).toBe(false);
    expect(isValidSaleOrder(sampleOrders[3])).toBe(false);
    expect(isValidSaleOrder(sampleOrders[4])).toBe(false);

    const summary = summarizeOrdersForReport(sampleOrders);
    expect(summary.totalOrders).toBe(5);
    expect(summary.validSalesCount).toBe(2);
    expect(summary.validSalesTotal).toBe(750);
  });
});
