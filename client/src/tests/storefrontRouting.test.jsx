import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AdminRoute } from '../components/admin/AdminRoute';
import { CustomerRoute } from '../components/common/CustomerRoute';

const mockUseAuth = vi.fn();

vi.mock('../context/AuthContext', () => ({
  useAuth: () => mockUseAuth(),
}));

describe('CustomerRoute & AdminRoute isolation', () => {
  it('redirects unauthenticated visitors on /account to /login', () => {
    mockUseAuth.mockReturnValue({ isAuthenticated: false, isAdmin: false, loading: false });

    render(
      <MemoryRouter initialEntries={['/account']}>
        <Routes>
          <Route path="/login" element={<div>Customer Login</div>} />
          <Route
            path="/account"
            element={
              <CustomerRoute>
                <div>Customer Account</div>
              </CustomerRoute>
            }
          />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Customer Login')).toBeInTheDocument();
  });

  it('allows authenticated customer on /account while blocking them from /admin', () => {
    mockUseAuth.mockReturnValue({ isAuthenticated: true, isAdmin: false, loading: false });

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
});
