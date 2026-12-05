import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { ToastProvider } from '../context/ToastContext';

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    isAdmin: true,
    loading: false,
    profile: {
      full_name: 'Test Admin',
      email: 'admin@scoopybliss.test',
      role: 'admin',
      is_active: true,
    },
    user: { email: 'admin@scoopybliss.test' },
    logout: vi.fn(),
  }),
}));

vi.mock('../services/activityService', () => ({
  listNotifications: vi.fn().mockResolvedValue([]),
  markNotificationRead: vi.fn(),
}));

vi.mock('../services/dashboardService', () => ({
  getDashboardData: vi.fn().mockResolvedValue({
    summary: {
      total_products: 2,
      active_products: 2,
      inactive_products: 0,
      total_categories: 1,
      total_orders: 0,
      pending_orders: 0,
      completed_orders: 0,
      total_customers: 0,
      valid_sales_orders: 0,
      valid_sales_total: 0,
      low_stock_products: 0,
      out_of_stock_products: 0,
    },
    topProducts: [],
    recentOrders: [],
    recentActivity: [],
  }),
}));

vi.mock('../services/inventoryService', () => ({
  listInventory: vi.fn().mockResolvedValue({ items: [], total: 0 }),
  listStockMovements: vi.fn().mockResolvedValue([]),
  adjustProductStock: vi.fn(),
  updateMinStockLevel: vi.fn(),
}));

function renderAt(path) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <ToastProvider>
        <App />
      </ToastProvider>
    </MemoryRouter>
  );
}

describe('admin dashboard routing', () => {
  it('opens the live dashboard at /admin', async () => {
    renderAt('/admin');
    expect(await screen.findByText('Database-Driven Store Summary')).toBeInTheDocument();
    expect(screen.getByText('Total Products')).toBeInTheDocument();
    expect(screen.getByText('Total Customers')).toBeInTheDocument();
  });

  it('opens a sidebar page that the previous router dropped', async () => {
    renderAt('/admin/inventory');
    expect(await screen.findByRole('heading', { name: 'Inventory & Stock' })).toBeInTheDocument();
  });
});
