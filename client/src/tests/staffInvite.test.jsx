import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { ToastProvider } from '../context/ToastContext';
import { StaffPage } from '../pages/admin/StaffPage';
import { StaffSetupPasswordPage } from '../pages/staff/StaffSetupPasswordPage';

const mocks = vi.hoisted(() => ({
  verifyOtp: vi.fn(),
  getSession: vi.fn(),
  updateUser: vi.fn(),
  rpc: vi.fn(),
  signOut: vi.fn(),
}));

vi.mock('../lib/supabase', () => ({
  isSupabaseConfigured: true,
  supabase: {
    auth: {
      verifyOtp: (...args) => mocks.verifyOtp(...args),
      getSession: (...args) => mocks.getSession(...args),
      updateUser: (...args) => mocks.updateUser(...args),
      signOut: (...args) => mocks.signOut(...args),
    },
    rpc: (...args) => mocks.rpc(...args),
  },
}));

vi.mock('../services/staffService', async () => {
  const actual = await vi.importActual('../services/staffService');
  return {
    ...actual,
    listStaffRecords: vi.fn().mockResolvedValue([]),
    listRolePermissions: vi.fn().mockResolvedValue([]),
    listStaffActivityLogs: vi.fn().mockResolvedValue([]),
  };
});

describe('Staff Email Invitation & Self-Service Password Setup', () => {
  it('renders Admin Add New Staff form with Initial Password and Confirm Password fields', async () => {
    render(
      <MemoryRouter>
        <ToastProvider>
          <StaffPage initialTab="new" />
        </ToastProvider>
      </MemoryRouter>
    );

    expect(await screen.findByLabelText(/Full Name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Email Address/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Staff Role/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Initial Password/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Confirm Password/i)).toBeInTheDocument();
  });

  it('shows invalid/expired state when StaffSetupPasswordPage has no valid session or token', async () => {
    mocks.getSession.mockResolvedValue({ data: { session: null }, error: null });

    render(
      <MemoryRouter initialEntries={['/staff/setup-password']}>
        <ToastProvider>
          <StaffSetupPasswordPage />
        </ToastProvider>
      </MemoryRouter>
    );

    expect(await screen.findByText(/Invitation Invalid or Expired/i)).toBeInTheDocument();
  });

  it('verifies invite token, saves password via Supabase Auth, activates staff, and redirects to /staff/login', async () => {
    const user = userEvent.setup();
    mocks.verifyOtp.mockResolvedValue({
      data: { user: { id: 'u-1', email: 'asha@scoopy.test' } },
      error: null,
    });
    mocks.updateUser.mockResolvedValue({ data: { user: { id: 'u-1' } }, error: null });
    mocks.rpc.mockResolvedValue({ data: { id: 's-1', invitation_status: 'activated' }, error: null });
    mocks.signOut.mockResolvedValue({ error: null });

    render(
      <MemoryRouter initialEntries={['/staff/setup-password?token_hash=tok123&type=invite']}>
        <ToastProvider>
          <Routes>
            <Route path="/staff/setup-password" element={<StaffSetupPasswordPage />} />
            <Route path="/staff/login" element={<div>Staff Login Page</div>} />
          </Routes>
        </ToastProvider>
      </MemoryRouter>
    );

    expect(await screen.findByText(/asha@scoopy\.test/i)).toBeInTheDocument();

    await user.type(screen.getByLabelText(/Create Password/i), 'Scoopy2026');
    await user.type(screen.getByLabelText(/Confirm Password/i), 'Scoopy2026');
    await user.click(screen.getByRole('button', { name: /Activate Account/i }));

    await waitFor(() => {
      expect(mocks.updateUser).toHaveBeenCalledWith({ password: 'Scoopy2026' });
      expect(mocks.rpc).toHaveBeenCalledWith('mark_my_staff_activated');
      expect(mocks.signOut).toHaveBeenCalled();
      expect(screen.getByText('Staff Login Page')).toBeInTheDocument();
    });
  });
});
