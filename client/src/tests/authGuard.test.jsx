import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AdminRoute } from '../components/admin/AdminRoute';

const mockUseAuth = vi.fn();

vi.mock('../context/AuthContext', () => ({
  useAuth: () => mockUseAuth(),
}));

describe('AdminRoute authorization guard', () => {
  it('redirects unauthenticated or non-admin users to /admin/login', () => {
    mockUseAuth.mockReturnValue({ isAdmin: false, loading: false });

    render(
      <MemoryRouter initialEntries={['/admin/products']}>
        <Routes>
          <Route path="/admin/login" element={<div>Admin Login Screen</div>} />
          <Route
            path="/admin/products"
            element={
              <AdminRoute>
                <div>Protected Products Page</div>
              </AdminRoute>
            }
          />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Admin Login Screen')).toBeInTheDocument();
    expect(screen.queryByText('Protected Products Page')).not.toBeInTheDocument();
  });

  it('renders protected content for verified active admin', () => {
    mockUseAuth.mockReturnValue({ isAdmin: true, loading: false });

    render(
      <MemoryRouter initialEntries={['/admin/products']}>
        <Routes>
          <Route path="/admin/login" element={<div>Admin Login Screen</div>} />
          <Route
            path="/admin/products"
            element={
              <AdminRoute>
                <div>Protected Products Page</div>
              </AdminRoute>
            }
          />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Protected Products Page')).toBeInTheDocument();
  });
});
