import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AdminRoute } from '../components/admin/AdminRoute';
import { StaffRoute } from '../components/staff/StaffRoute';
import { ToastProvider } from '../context/ToastContext';
import { StaffLayout } from '../layouts/StaffLayout';
import { computeEffectivePermissions } from '../utils/rbac';

const mockUseAuth = vi.fn();

vi.mock('../context/AuthContext', () => ({
  useAuth: () => mockUseAuth(),
}));

vi.mock('../services/staffPanelService', () => ({
  listStaffNotifications: vi.fn().mockResolvedValue([]),
  markStaffNotificationRead: vi.fn().mockResolvedValue(undefined),
}));

describe('Phase 3 Staff RBAC & Route Isolation', () => {
  it('calculates effective permissions from role defaults plus individual add/revoke overrides', () => {
    const effective = computeEffectivePermissions({
      role: 'kitchen_staff',
      rolePermissions: ['dashboard.view', 'kitchen.view', 'kitchen.update', 'inventory.view'],
      addedPermissions: ['orders.view'],
      revokedPermissions: ['inventory.view'],
    });

    expect(effective).toContain('kitchen.view');
    expect(effective).toContain('orders.view');
    expect(effective).not.toContain('inventory.view');
  });

  it('redirects non-staff users on /staff to /staff/login', () => {
    mockUseAuth.mockReturnValue({
      isStaffOrAdmin: false,
      hasPermission: () => false,
      loading: false,
    });

    render(
      <MemoryRouter initialEntries={['/staff']}>
        <Routes>
          <Route path="/staff/login" element={<div>Staff Login</div>} />
          <Route
            path="/staff"
            element={
              <StaffRoute>
                <div>Staff Dashboard</div>
              </StaffRoute>
            }
          />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Staff Login')).toBeInTheDocument();
  });

  it('blocks staff without requiredPermission and blocks staff from /admin', () => {
    mockUseAuth.mockReturnValue({
      isStaffOrAdmin: true,
      isAdmin: false,
      loading: false,
      hasPermission: (p) => p === 'kitchen.view',
    });

    render(
      <MemoryRouter initialEntries={['/staff/deliveries']}>
        <Routes>
          <Route
            path="/staff/deliveries"
            element={
              <StaffRoute requiredPermission="delivery.view">
                <div>Deliveries</div>
              </StaffRoute>
            }
          />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Access Restricted')).toBeInTheDocument();

    render(
      <MemoryRouter initialEntries={['/admin']}>
        <Routes>
          <Route path="/admin/login" element={<div>Admin Login</div>} />
          <Route
            path="/admin"
            element={
              <AdminRoute>
                <div>Admin Console</div>
              </AdminRoute>
            }
          />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Admin Login')).toBeInTheDocument();
    expect(screen.queryByText('Admin Console')).not.toBeInTheDocument();
  });

  it('renders only role-permitted navigation links inside StaffLayout', async () => {
    mockUseAuth.mockReturnValue({
      isStaffOrAdmin: true,
      isAdmin: false,
      loading: false,
      staffRole: 'kitchen_staff',
      profile: { full_name: 'Chef Asha', email: 'asha@scoopy.test' },
      user: { email: 'asha@scoopy.test' },
      logout: vi.fn(),
      hasPermission: (p) => ['dashboard.view', 'kitchen.view', 'kitchen.update'].includes(p),
    });

    render(
      <MemoryRouter initialEntries={['/staff']}>
        <ToastProvider>
          <Routes>
            <Route path="/staff" element={<StaffLayout />}>
              <Route index element={<div>Kitchen Home</div>} />
            </Route>
          </Routes>
        </ToastProvider>
      </MemoryRouter>
    );

    expect(await screen.findByRole('link', { name: 'Kitchen Prep' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Deliveries' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Activity Logs' })).not.toBeInTheDocument();
  });
});
