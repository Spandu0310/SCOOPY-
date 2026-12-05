export const ORDER_STATUSES = [
  'Order Placed',
  'Order Confirmed',
  'Preparing',
  'Ready for Delivery',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
  'Refunded',
];

export const ALLOWED_ORDER_TRANSITIONS = {
  'Order Placed': ['Order Confirmed', 'Cancelled'],
  'Order Confirmed': ['Preparing', 'Cancelled'],
  Preparing: ['Ready for Delivery', 'Cancelled'],
  'Ready for Delivery': ['Out for Delivery', 'Cancelled'],
  'Out for Delivery': ['Delivered', 'Cancelled'],
  Delivered: ['Refunded'],
  Cancelled: ['Refunded'],
  Refunded: [],
};

export function getAllowedNextStatuses(currentStatus) {
  return ALLOWED_ORDER_TRANSITIONS[currentStatus] || [];
}

export function requiresTransitionConfirmation(nextStatus) {
  return ['Cancelled', 'Refunded', 'Delivered'].includes(nextStatus);
}

/**
 * Valid Sales Calculation Rule:
 * Only orders with payment_status === 'paid' and status not in ('Cancelled', 'Refunded')
 * count toward successful sales / revenue.
 */
export function isValidSaleOrder(order) {
  if (!order) return false;
  return order.payment_status === 'paid' && order.status !== 'Cancelled' && order.status !== 'Refunded';
}

export function summarizeOrdersForReport(orders = []) {
  const statusCounts = Object.fromEntries(ORDER_STATUSES.map((s) => [s, 0]));
  let validSalesCount = 0;
  let validSalesTotal = 0;

  for (const order of orders) {
    if (statusCounts[order.status] !== undefined) {
      statusCounts[order.status] += 1;
    }
    if (isValidSaleOrder(order)) {
      validSalesCount += 1;
      validSalesTotal += Number(order.total_amount || 0);
    }
  }

  return {
    totalOrders: orders.length,
    validSalesCount,
    validSalesTotal,
    statusCounts,
  };
}
