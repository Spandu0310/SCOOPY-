import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CheckoutPage } from '../pages/storefront/CheckoutPage';
import { OrderConfirmationPage } from '../pages/storefront/OrderConfirmationPage';

const mockNavigate = vi.fn();
const mockClearCart = vi.fn();
const mockPlaceCustomerOrder = vi.fn();
const mockCreateRazorpayOrder = vi.fn();
const mockVerifyRazorpayPayment = vi.fn();
const mockLoadRazorpayScript = vi.fn();

vi.mock('react-router-dom', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    isAuthenticated: true,
    profile: { full_name: 'Asha Rao', email: 'asha@example.com', phone: '9876543210' },
  }),
}));

vi.mock('../context/CartContext', () => ({
  useCart: () => ({
    items: [
      {
        key: 'prod-1:var-1',
        productId: 'prod-1',
        variantId: 'var-1',
        name: 'Belgian Dark Chocolate',
        variantLabel: 'Regular Scoop',
        unitPrice: 180,
        quantity: 1,
        customizations: [],
        taxRatePercent: 5,
        isTaxInclusive: false,
      },
    ],
    coupon: null,
    setCoupon: vi.fn(),
    fulfillmentMethod: 'delivery',
    setFulfillmentMethod: vi.fn(),
    clearCart: mockClearCart,
    summary: {
      subtotal: 180,
      discountAmount: 0,
      deliveryFee: 0,
      exclusiveTaxTotal: 9,
      grandTotal: 189,
    },
  }),
}));

vi.mock('../context/ToastContext', () => ({
  useToast: () => ({
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
  }),
}));

vi.mock('../context/StoreConfigContext', () => ({
  useStoreConfig: () => ({
    business: {
      business_name: 'Scoopy Bliss',
      is_open_for_orders: true,
      cod_enabled: false,
      razorpay_enabled: false,
      razorpay_mode: 'test',
      operating_city: 'Bengaluru',
      operating_state: 'Karnataka',
    },
    shipping: {
      is_delivery_enabled: true,
      is_pickup_enabled: true,
      serviceable_pincodes: [],
    },
  }),
}));

vi.mock('../services/storefront/accountService', () => ({
  listMyAddresses: vi.fn().mockResolvedValue([]),
}));

vi.mock('../services/storefront/checkoutService', () => ({
  validateCoupon: vi.fn(),
  placeCustomerOrder: (...args) => mockPlaceCustomerOrder(...args),
  createRazorpayOrder: (...args) => mockCreateRazorpayOrder(...args),
  verifyRazorpayPayment: (...args) => mockVerifyRazorpayPayment(...args),
  loadRazorpayScript: (...args) => mockLoadRazorpayScript(...args),
  getRazorpayPublicKey: (serverKey) => serverKey || 'rzp_test_mock123',
  getOrderDetailsByNumber: vi.fn().mockResolvedValue(null),
}));

function fillDeliveryAndSubmit(container, buttonRegex) {
  const inputs = container.querySelectorAll('input[required]');
  // Required inputs: Full Name, Phone Number, Address Line 1, City, Pincode
  fireEvent.change(inputs[2], { target: { value: '12 MG Road' } });
  fireEvent.change(inputs[3], { target: { value: 'Bengaluru' } });
  fireEvent.change(inputs[4], { target: { value: '560001' } });
  fireEvent.click(screen.getByRole('button', { name: buttonRegex }));
}

describe('CheckoutPage COD & Razorpay flows', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    delete window.Razorpay;
  });

  it('TEST A – COD: displays COD option, places order as cod_pending, and skips Razorpay', async () => {
    mockPlaceCustomerOrder.mockResolvedValue({
      id: 'ord-cod-1',
      order_number: 'SB-COD-101',
      status: 'Placed',
      payment_status: 'cod_pending',
      total_amount: 189,
    });

    const { container } = render(
      <MemoryRouter>
        <CheckoutPage />
      </MemoryRouter>
    );

    const codRadio = screen.getByLabelText(/Cash on Delivery \(COD\)/i);
    fireEvent.click(codRadio);

    fillDeliveryAndSubmit(container, /^Place Order$/i);

    await waitFor(() => {
      expect(mockPlaceCustomerOrder).toHaveBeenCalledTimes(1);
    });

    expect(mockPlaceCustomerOrder.mock.calls[0][0].payment_method).toBe('cod');
    expect(mockCreateRazorpayOrder).not.toHaveBeenCalled();
    expect(mockNavigate).toHaveBeenCalledWith('/order-confirmation/SB-COD-101', {
      state: {
        order: expect.objectContaining({ payment_status: 'cod_pending' }),
      },
      replace: true,
    });
  });

  it('TEST B – Razorpay: opens Razorpay popup, verifies payment on backend, and marks PAID', async () => {
    let capturedOptions = null;
    const mockOpen = vi.fn();
    window.Razorpay = function MockRazorpay(opts) {
      capturedOptions = opts;
      return { open: mockOpen, on: vi.fn() };
    };

    mockLoadRazorpayScript.mockResolvedValue(true);
    mockCreateRazorpayOrder.mockResolvedValue({
      key_id: 'rzp_test_key123',
      razorpay_order_id: 'order_rzp_999',
      amount_paise: 18900,
      currency: 'INR',
      order_id: 'ord-rzp-1',
      order_number: 'SB-RZP-202',
    });
    mockVerifyRazorpayPayment.mockResolvedValue({
      verified: true,
      status: 'paid',
      order: {
        id: 'ord-rzp-1',
        order_number: 'SB-RZP-202',
        status: 'Confirmed',
        payment_status: 'paid',
        total_amount: 189,
      },
      invoice: { invoice_number: 'INV-202' },
    });

    const { container } = render(
      <MemoryRouter>
        <CheckoutPage />
      </MemoryRouter>
    );

    const rzpRadio = screen.getByLabelText(/Pay Securely with Razorpay/i);
    fireEvent.click(rzpRadio);

    fillDeliveryAndSubmit(container, /Pay Now & Place Order/i);

    await waitFor(() => {
      expect(mockOpen).toHaveBeenCalledTimes(1);
    });

    expect(mockPlaceCustomerOrder).not.toHaveBeenCalled();
    expect(capturedOptions.order_id).toBe('order_rzp_999');
    expect(capturedOptions.key).toBe('rzp_test_key123');
    // Must not redirect before Razorpay payment completes
    expect(mockNavigate).not.toHaveBeenCalled();

    await capturedOptions.handler({
      razorpay_order_id: 'order_rzp_999',
      razorpay_payment_id: 'pay_rzp_888',
      razorpay_signature: 'sig_abc',
    });

    expect(mockVerifyRazorpayPayment).toHaveBeenCalledWith({
      order_id: 'ord-rzp-1',
      razorpay_order_id: 'order_rzp_999',
      razorpay_payment_id: 'pay_rzp_888',
      razorpay_signature: 'sig_abc',
    });
    expect(mockNavigate).toHaveBeenCalledWith('/order-confirmation/SB-RZP-202', {
      state: {
        order: expect.objectContaining({ payment_status: 'paid' }),
        invoice: { invoice_number: 'INV-202' },
      },
      replace: true,
    });
  });

  it('renders Print Bill, Download Invoice PDF, Track Order, and Continue Shopping on OrderConfirmationPage for COD', async () => {
    const printSpy = vi.spyOn(window, 'print').mockImplementation(() => {});

    render(
      <MemoryRouter
        initialEntries={[
          {
            pathname: '/order-confirmation/SB-COD-555',
            state: {
              order: {
                id: 'ord-cod-555',
                order_number: 'SB-COD-555',
                status: 'Order Placed',
                payment_method: 'cod',
                payment_status: 'cod_pending',
                placed_at: '2026-12-30T15:00:00Z',
                subtotal_amount: 180,
                discount_amount: 20,
                coupon_code: 'SWEET20',
                delivery_fee: 0,
                tax_amount: 8,
                total_amount: 168,
                customer_name: 'Asha Rao',
                customer_phone: '9876543210',
                customer_email: 'asha@example.com',
                fulfillment_method: 'delivery',
                delivery_address: {
                  address_line1: '12 MG Road',
                  city: 'Bengaluru',
                  state: 'Karnataka',
                  pincode: '560001',
                },
                items: [
                  {
                    product_name: 'Belgian Dark Chocolate',
                    variant: 'Regular Scoop',
                    quantity: 1,
                    unit_price: 180,
                    customization_total: 0,
                    tax_rate: 5,
                    line_total: 180,
                  },
                ],
              },
            },
          },
        ]}
      >
        <Routes>
          <Route path="/order-confirmation/:orderNumber" element={<OrderConfirmationPage />} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByRole('button', { name: /Print Bill/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Download Invoice PDF/i })).toBeTruthy();
    expect(screen.getByRole('link', { name: /Track Order/i })).toBeTruthy();
    expect(screen.getByRole('link', { name: /Continue Shopping/i })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Download Invoice PDF/i }));
    expect(screen.getByText(/Every Scoop, A Little Happiness!/i)).toBeTruthy();
    expect(screen.getByText(/Belgian Dark Chocolate/i)).toBeTruthy();
    expect(screen.getByText(/Discount \(SWEET20\)/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Print \/ Save PDF/i }));
    expect(printSpy).toHaveBeenCalledTimes(1);
    printSpy.mockRestore();
  });
});
