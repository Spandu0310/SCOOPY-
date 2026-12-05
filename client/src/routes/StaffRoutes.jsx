import { Navigate, Route, Routes } from 'react-router-dom';
import { StaffRoute } from '../components/staff/StaffRoute';
import { StaffLayout } from '../layouts/StaffLayout';
import { StaffDashboardPage } from '../pages/staff/StaffDashboardPage';
import { StaffDeliveryPage } from '../pages/staff/StaffDeliveryPage';
import { StaffKitchenPage } from '../pages/staff/StaffKitchenPage';
import { StaffLoginPage } from '../pages/staff/StaffLoginPage';
import {
  StaffActivityPage,
  StaffInventoryPage,
  StaffProfilePage,
  StaffReportsPage,
  StaffSupportPage,
  StaffTasksPage,
} from '../pages/staff/StaffOperationsPages';
import { StaffOrdersPage } from '../pages/staff/StaffOrdersPage';
import { StaffSetupPasswordPage } from '../pages/staff/StaffSetupPasswordPage';

export function StaffRoutes() {
  return (
    <Routes>
      <Route path="/staff/login" element={<StaffLoginPage />} />
      <Route path="/staff/setup-password" element={<StaffSetupPasswordPage />} />

      <Route
        path="/staff"
        element={
          <StaffRoute>
            <StaffLayout />
          </StaffRoute>
        }
      >
        <Route index element={<StaffDashboardPage />} />
        <Route
          path="orders"
          element={
            <StaffRoute requiredPermission="orders.view">
              <StaffOrdersPage />
            </StaffRoute>
          }
        />
        <Route
          path="kitchen"
          element={
            <StaffRoute requiredPermission="kitchen.view">
              <StaffKitchenPage />
            </StaffRoute>
          }
        />
        <Route
          path="deliveries"
          element={
            <StaffRoute requiredPermission="delivery.view">
              <StaffDeliveryPage />
            </StaffRoute>
          }
        />
        <Route
          path="inventory"
          element={
            <StaffRoute requiredPermission="inventory.view">
              <StaffInventoryPage />
            </StaffRoute>
          }
        />
        <Route
          path="support"
          element={
            <StaffRoute requiredPermission="support.view">
              <StaffSupportPage />
            </StaffRoute>
          }
        />
        <Route
          path="tasks"
          element={
            <StaffRoute requiredPermission="tasks.view">
              <StaffTasksPage />
            </StaffRoute>
          }
        />
        <Route
          path="reports"
          element={
            <StaffRoute requiredPermission="reports.view">
              <StaffReportsPage />
            </StaffRoute>
          }
        />
        <Route
          path="activity"
          element={
            <StaffRoute requiredPermission="staff.view">
              <StaffActivityPage />
            </StaffRoute>
          }
        />
        <Route path="profile" element={<StaffProfilePage />} />
      </Route>

      <Route path="*" element={<Navigate to="/staff" replace />} />
    </Routes>
  );
}
