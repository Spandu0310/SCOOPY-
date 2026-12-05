import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CartProvider, useCart } from '../context/CartContext';

vi.mock('../context/StoreConfigContext', () => ({
  useStoreConfig: () => ({
    shipping: { is_delivery_enabled: true, delivery_fee: 40, free_delivery_threshold: 500 },
    defaultTaxRule: null,
  }),
}));

describe('CartContext state & customization totals', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('adds customized items, updates quantities, and clears cart', () => {
    const wrapper = ({ children }) => <CartProvider>{children}</CartProvider>;
    const { result } = renderHook(() => useCart(), { wrapper });

    act(() => {
      result.current.addToCart({
        product: {
          id: 'prod-1',
          name: 'Hot Fudge Sundae',
          slug: 'hot-fudge-sundae',
          base_price: 180,
          track_inventory: true,
          stock_quantity: 10,
        },
        variant: { id: 'var-1', variant_label: 'Large', price_difference: 40 },
        customizations: [{ group_id: 'g1', option_id: 'o1', option_name: 'Almonds', additional_charge: 30 }],
        quantity: 2,
        openDrawer: false,
      });
    });

    expect(result.current.itemCount).toBe(2);
    expect(result.current.summary.subtotal).toBe(500);

    act(() => {
      result.current.updateQuantity(result.current.items[0].key, 1);
    });
    expect(result.current.itemCount).toBe(1);
    expect(result.current.summary.subtotal).toBe(250);

    act(() => {
      result.current.clearCart();
    });
    expect(result.current.itemCount).toBe(0);
  });
});
