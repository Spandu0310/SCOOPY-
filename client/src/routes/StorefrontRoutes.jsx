import { Navigate, Route, Routes } from 'react-router-dom';
import { CustomerRoute } from '../components/common/CustomerRoute';
import { StorefrontLayout } from '../layouts/StorefrontLayout';
import { AccountAddressesPage } from '../pages/account/AccountAddressesPage';
import { AccountDashboardPage } from '../pages/account/AccountDashboardPage';
import { AccountLayout } from '../pages/account/AccountLayout';
import { AccountOrdersPage } from '../pages/account/AccountOrdersPage';
import { AccountReviewsPage } from '../pages/account/AccountReviewsPage';
import {
  CustomerLoginPage,
  CustomerRegisterPage,
  ForgotPasswordPage,
  ResetPasswordPage,
} from '../pages/account/CustomerAuthPages';
import { CartPage } from '../pages/storefront/CartPage';
import { CategoryPage } from '../pages/storefront/CategoryPage';
import { CheckoutPage } from '../pages/storefront/CheckoutPage';
import { HomePage } from '../pages/storefront/HomePage';
import {
  AboutPage,
  ContactPage,
  DeliveryInfoPage,
  FaqsPage,
  PrivacyPage,
  ReturnsPage,
  TermsPage,
} from '../pages/storefront/InfoPages';
import { OffersPage } from '../pages/storefront/OffersPage';
import { OrderConfirmationPage } from '../pages/storefront/OrderConfirmationPage';
import { ProductDetailPage } from '../pages/storefront/ProductDetailPage';
import { ShopPage } from '../pages/storefront/ShopPage';
import { TrackOrderPage } from '../pages/storefront/TrackOrderPage';
import { WishlistPage } from '../pages/storefront/WishlistPage';

export function StorefrontRoutes() {
  return (
    <Routes>
      <Route element={<StorefrontLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/shop" element={<ShopPage />} />
        <Route path="/category/:slug" element={<CategoryPage />} />
        <Route path="/product/:slug" element={<ProductDetailPage />} />
        <Route path="/offers" element={<OffersPage />} />
        <Route path="/cart" element={<CartPage />} />
        <Route path="/wishlist" element={<WishlistPage />} />
        <Route path="/checkout" element={<CheckoutPage />} />
        <Route path="/order-confirmation/:orderNumber" element={<OrderConfirmationPage />} />
        <Route path="/track-order" element={<TrackOrderPage />} />

        {/* Informational pages */}
        <Route path="/about" element={<AboutPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/delivery-info" element={<DeliveryInfoPage />} />
        <Route path="/faqs" element={<FaqsPage />} />
        <Route path="/returns" element={<ReturnsPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route path="/terms" element={<TermsPage />} />

        {/* Customer Auth */}
        <Route path="/login" element={<CustomerLoginPage />} />
        <Route path="/register" element={<CustomerRegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />

        {/* Protected Customer Account */}
        <Route
          path="/account"
          element={
            <CustomerRoute>
              <AccountLayout />
            </CustomerRoute>
          }
        >
          <Route index element={<AccountDashboardPage />} />
          <Route path="orders" element={<AccountOrdersPage />} />
          <Route path="addresses" element={<AccountAddressesPage />} />
          <Route path="reviews" element={<AccountReviewsPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
