import { describe, expect, it, vi } from 'vitest';
import { getRazorpayPublicKey, placeCustomerOrder } from '../services/storefront/checkoutService';

const mocks = vi.hoisted(() => ({
  rpc: vi.fn(),
}));

vi.mock('../lib/supabase', () => ({
  supabase: {
    rpc: (...args) => mocks.rpc(...args),
  },
}));

describe('checkoutService.placeCustomerOrder', () => {
  it('calls place_customer_order RPC with exact p_payload parameter name', async () => {
    const samplePayload = {
      fulfillment_method: 'delivery',
      payment_method: 'cod',
      items: [{ product_id: 'prod-1', quantity: 1 }],
    };
    mocks.rpc.mockResolvedValue({
      data: { id: 'ord-1', order_number: 'SB-20261207-ABCDE' },
      error: null,
    });

    const result = await placeCustomerOrder(samplePayload);

    expect(mocks.rpc).toHaveBeenCalledWith('place_customer_order', {
      p_payload: samplePayload,
    });
    expect(result.order_number).toBe('SB-20261207-ABCDE');
  });

  it('sanitizes raw PostgreSQL gen_random_bytes / PGRST202 errors for customers', async () => {
    mocks.rpc.mockResolvedValue({
      data: null,
      error: { code: '42883', message: 'function gen_random_bytes(integer) does not exist' },
    });

    await expect(placeCustomerOrder({})).rejects.toThrow(
      /Checkout service is being updated/i
    );
  });

  it('resolves public Razorpay Key ID cleanly without exposing secrets', () => {
    expect(getRazorpayPublicKey('rzp_test_server123')).toBe('rzp_test_server123');
    expect(getRazorpayPublicKey('')).toBe('');
  });
});
