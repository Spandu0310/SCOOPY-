import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { getProductAvailability } from '../utils/availability';
import { calculateOrderSummary } from '../utils/pricing';
import { useStoreConfig } from './StoreConfigContext';

const CART_STORAGE_KEY = 'scoopy_bliss_cart_v1';
const CartContext = createContext(null);

function buildCartItemKey(productId, variantId, customizations = []) {
  const custSig = [...(customizations || [])]
    .map((c) => `${c.group_id}:${c.option_id || ''}:${c.text_value || ''}`)
    .sort()
    .join('|');
  return `${productId}__${variantId || 'base'}__${custSig}`;
}

export function CartProvider({ children }) {
  const { shipping, defaultTaxRule } = useStoreConfig();

  const [items, setItems] = useState(() => {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [coupon, setCoupon] = useState(null);
  const [fulfillmentMethod, setFulfillmentMethod] = useState('delivery');
  const [isCartOpen, setIsCartOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota errors
    }
  }, [items]);

  useEffect(() => {
    if (!shipping?.is_delivery_enabled && shipping?.is_pickup_enabled) {
      setFulfillmentMethod('pickup');
    } else if (shipping?.is_delivery_enabled) {
      setFulfillmentMethod((prev) =>
        prev === 'pickup' && shipping?.is_pickup_enabled ? 'pickup' : 'delivery'
      );
    }
  }, [shipping?.is_delivery_enabled, shipping?.is_pickup_enabled]);

  const addToCart = useCallback(
    ({ product, variant = null, customizations = [], quantity = 1, openDrawer = true }) => {
      if (!product?.id) return false;
      const availability = getProductAvailability(product, variant);
      if (!availability.canPurchase) return false;

      const key = buildCartItemKey(product.id, variant?.id || null, customizations);
      const unitPrice =
        Number(product.sale_price ?? product.base_price ?? 0) +
        Number(variant?.price_difference ?? 0);
      const imageUrl =
        variant?.image_url ||
        product.primaryImage ||
        product.product_images?.[0]?.image_url ||
        null;
      const maxQty = Math.max(1, availability.maxQuantity || 99);

      setItems((prev) => {
        const existingIdx = prev.findIndex((i) => i.key === key);
        if (existingIdx >= 0) {
          const updated = [...prev];
          const nextQty = updated[existingIdx].quantity + quantity;
          updated[existingIdx] = {
            ...updated[existingIdx],
            stockQuantity: maxQty,
            quantity: Math.min(nextQty, maxQty),
          };
          return updated;
        }
        return [
          ...prev,
          {
            key,
            productId: product.id,
            slug: product.slug,
            name: product.name,
            basePrice: Number(product.sale_price ?? product.base_price ?? 0),
            imageUrl,
            variantId: variant?.id || null,
            variantLabel: variant?.variant_label || null,
            availableVariants: (product.product_variants || []).map((v) => ({
              id: v.id,
              variant_label: v.variant_label,
              price_difference: Number(v.price_difference || 0),
              image_url: v.image_url || null,
            })),
            unitPrice: Math.max(0, Math.round(unitPrice * 100) / 100),
            customizations,
            taxRule: product.tax_rules || null,
            trackInventory: product.track_inventory !== false,
            stockQuantity: maxQty,
            quantity: Math.min(Math.max(1, quantity), maxQty),
          },
        ];
      });

      if (openDrawer) setIsCartOpen(true);
      return true;
    },
    []
  );

  const updateQuantity = useCallback((key, nextQty) => {
    setItems((prev) => {
      if (nextQty <= 0) return prev.filter((i) => i.key !== key);
      return prev.map((item) => {
        if (item.key !== key) return item;
        const maxQty = item.trackInventory ? Math.max(1, item.stockQuantity || 1) : 99;
        return { ...item, quantity: Math.min(nextQty, maxQty) };
      });
    });
  }, []);

  const updateItemVariant = useCallback((key, nextVariantId) => {
    setItems((prev) => {
      const target = prev.find((i) => i.key === key);
      if (!target) return prev;
      const nextVar = (target.availableVariants || []).find((v) => v.id === nextVariantId) || null;
      const newKey = buildCartItemKey(target.productId, nextVar?.id || null, target.customizations);
      const base = Number(target.basePrice ?? target.unitPrice ?? 0);
      const newUnitPrice = Math.max(
        0,
        Math.round((base + Number(nextVar?.price_difference || 0)) * 100) / 100
      );

      const updatedItem = {
        ...target,
        key: newKey,
        variantId: nextVar?.id || null,
        variantLabel: nextVar?.variant_label || null,
        unitPrice: newUnitPrice,
        imageUrl: nextVar?.image_url || target.imageUrl,
      };

      // Merge if another line with the same newKey already exists
      const duplicate = prev.find((i) => i.key === newKey && i.key !== key);
      if (duplicate) {
        const maxQty = updatedItem.trackInventory ? Math.max(1, updatedItem.stockQuantity || 1) : 99;
        return prev
          .filter((i) => i.key !== key)
          .map((i) =>
            i.key === newKey
              ? { ...i, quantity: Math.min(i.quantity + updatedItem.quantity, maxQty) }
              : i
          );
      }

      return prev.map((i) => (i.key === key ? updatedItem : i));
    });
  }, []);

  const removeFromCart = useCallback((key) => {
    setItems((prev) => prev.filter((i) => i.key !== key));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
    setCoupon(null);
  }, []);

  const itemCount = useMemo(
    () => items.reduce((sum, item) => sum + Number(item.quantity || 0), 0),
    [items]
  );

  const summary = useMemo(
    () =>
      calculateOrderSummary({
        items,
        coupon,
        shipping,
        fulfillmentMethod,
        defaultTaxRule,
      }),
    [items, coupon, shipping, fulfillmentMethod, defaultTaxRule]
  );

  return (
    <CartContext.Provider
      value={{
        items,
        itemCount,
        coupon,
        setCoupon,
        fulfillmentMethod,
        setFulfillmentMethod,
        summary,
        isCartOpen,
        setIsCartOpen,
        addToCart,
        updateQuantity,
        updateItemVariant,
        removeFromCart,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
}
