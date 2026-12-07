import { Navigate, Route, Routes } from 'react-router-dom';
import { AdminRoute } from '../components/admin/AdminRoute';
import { AdminLayout } from '../layouts/AdminLayout';
import { ActivityLogsPage } from '../pages/admin/ActivityLogsPage';
import { AdminLoginPage } from '../pages/admin/AdminLoginPage';
import { BannersPage } from '../pages/admin/BannersPage';
import { CategoriesPage } from '../pages/admin/CategoriesPage';
import { CustomersPage } from '../pages/admin/CustomersPage';
import { CustomizationsPage } from '../pages/admin/CustomizationsPage';
import { DashboardPage } from '../pages/admin/DashboardPage';
import { FlavoursSizesPage } from '../pages/admin/FlavoursSizesPage';
import { InventoryPage } from '../pages/admin/InventoryPage';
import { OffersCouponsPage } from '../pages/admin/OffersCouponsPage';
import { OrdersPage } from '../pages/admin/OrdersPage';
import { PaymentsPage } from '../pages/admin/PaymentsPage';
import { ProductsPage } from '../pages/admin/ProductsPage';
import { ReportsPage } from '../pages/admin/ReportsPage';
import { SettingsPage } from '../pages/admin/SettingsPage';
import { StaffPage } from '../pages/admin/StaffPage';
import { SuppliersPage } from '../pages/admin/SuppliersPage';
import { TaxesPage } from '../pages/admin/TaxesPage';

export function AdminRoutes() {
  return (
    <Routes>
      <Route path="/admin/login" element={<AdminLoginPage />} />

      <Route
        path="/admin"
        element={
          <AdminRoute>
            <AdminLayout />
          </AdminRoute>
        }
      >
        <Route index element={<DashboardPage />} />
        <Route path="products" element={<ProductsPage />} />
        <Route path="categories" element={<CategoriesPage />} />
        <Route path="flavours-sizes" element={<FlavoursSizesPage />} />
        <Route path="customizations" element={<CustomizationsPage />} />
        <Route path="inventory" element={<InventoryPage />} />
        <Route path="suppliers" element={<SuppliersPage />} />
        <Route path="offers" element={<OffersCouponsPage />} />
        <Route path="banners" element={<BannersPage />} />
        <Route path="orders" element={<OrdersPage />} />
        <Route path="payments" element={<PaymentsPage />} />
        <Route path="customers" element={<CustomersPage />} />
        <Route path="staff" element={<StaffPage initialTab="list" />} />
        <Route path="staff/new" element={<StaffPage initialTab="new" />} />
        <Route path="staff/roles" element={<StaffPage initialTab="roles" />} />
        <Route path="staff/activity" element={<StaffPage initialTab="activity" />} />
        <Route path="taxes" element={<TaxesPage />} />
        <Route path="reports" element={<ReportsPage />} />
        <Route path="activity" element={<ActivityLogsPage />} />
        <Route path="settings" element={<SettingsPage />} />
      </Route>

      {/* Customer storefront is out of scope in Phase 1; redirect unknown routes to Admin Console */}
      <Route path="*" element={<Navigate to="/admin" replace />} />
    </Routes>
  );
}
