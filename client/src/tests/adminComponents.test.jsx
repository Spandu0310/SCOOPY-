import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/StateViews';
import { StatusBadge } from '../components/ui/StatusBadge';
import { ToastProvider } from '../context/ToastContext';
import { AdminLayout } from '../layouts/AdminLayout';

const mockAuth = {
  isAdmin: true,
  loading: false,
  profile: { full_name: 'Test Admin', email: 'admin@scoopybliss.test', role: 'admin', is_active: true },
  user: { email: 'admin@scoopybliss.test' },
  logout: vi.fn(),
};

vi.mock('../context/AuthContext', () => ({
  useAuth: () => mockAuth,
}));

vi.mock('../services/activityService', () => ({
  listNotifications: vi.fn().mockResolvedValue([]),
  markNotificationRead: vi.fn().mockResolvedValue(undefined),
}));

describe('Admin UI components & navigation', () => {
  it('renders StatusBadge with explicit text labels', () => {
    render(<StatusBadge status="in_stock" />);
    expect(screen.getByText('In Stock')).toBeInTheDocument();
  });

  it('renders EmptyState title and description', () => {
    render(<EmptyState title="No orders yet" description="Waiting for orders." />);
    expect(screen.getByText('No orders yet')).toBeInTheDocument();
    expect(screen.getByText('Waiting for orders.')).toBeInTheDocument();
  });

  it('invokes ConfirmDialog callback only when confirmed', async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    const onClose = vi.fn();

    render(
      <ConfirmDialog
        open
        onClose={onClose}
        onConfirm={onConfirm}
        title="Delete Item"
        message="Confirm delete?"
        confirmLabel="Yes Delete"
      />
    );

    await user.click(screen.getByRole('button', { name: 'Yes Delete' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('renders all Phase 1 Admin navigation modules inside AdminLayout', async () => {
    render(
      <MemoryRouter initialEntries={['/admin']}>
        <ToastProvider>
          <Routes>
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<div>Dashboard Content</div>} />
            </Route>
          </Routes>
        </ToastProvider>
      </MemoryRouter>
    );

    const expectedItems = [
      'Dashboard',
      'Reports',
      'Activity & Alerts',
      'Products',
      'Categories',
      'Flavours and Sizes',
      'Customizations',
      'Inventory',
      'Orders',
      'Payments & Invoices',
      'Customers',
      'Suppliers',
      'Offers and Coupons',
      'Banners',
      'Staff List',
      'Add New Staff',
      'Roles & Permissions',
      'Staff Activity Logs',
      'Tax & GST',
      'Settings',
    ];

    for (const label of expectedItems) {
      expect(await screen.findByRole('link', { name: label })).toBeInTheDocument();
    }
  });
});
