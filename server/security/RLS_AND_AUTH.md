# Security, Auth & Row Level Security (`server/security/`)

- **No Secrets in Browser:** `client/` uses only `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` (or `VITE_SUPABASE_ANON_KEY`). `SUPABASE_SERVICE_ROLE_KEY` is never exposed to `client/`.
- **Admin Authorization (`public.is_admin()`):** `SECURITY DEFINER` function (`SET search_path = public`) verifying `EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin' AND is_active = true)`.
- **Privilege Escalation Prevention:**
  - `handle_new_user()` hardcodes `role = 'customer'` on auth user creation.
  - `prevent_non_admin_role_escalation()` blocks non-admin updates to `profiles.role` or `profiles.is_active`.
- **View Security:** `admin_dashboard_summary` and `admin_product_performance` use `WITH (security_invoker = true)` so underlying table RLS policies apply to every query.
- **Storage RLS:** `product-images`, `category-images`, `promotional-images`, and `brand-logo` allow public read of imagery and require `public.is_admin()` for `INSERT`, `UPDATE`, and `DELETE`.
