# Scoopy Bliss — Secure Administrator Provisioning (`server/utils/`)

Scoopy Bliss uses `public.profiles` (`role IN ('customer', 'admin')`, `is_active boolean`) defined in `../../database_setup.sql`.

> **Important:** Do **not** run scripts from unrelated schemas (such as tables named `staff_profiles`, `user_roles`, `roles`, or `account_type`). Those tables do not exist in Scoopy Bliss's `database_setup.sql`.

## Steps to Provision an Admin Account
1. In **Supabase Dashboard -> Authentication -> Users -> Add User**, create the user with email and a strong password, and copy their **User UUID**.
2. In **Supabase Dashboard -> SQL Editor**, run:
   ```sql
   INSERT INTO public.profiles (id, full_name, email, role, is_active)
   SELECT
     id,
     coalesce(nullif(trim(raw_user_meta_data ->> 'full_name'), ''), 'Scoopy Bliss Admin'),
     lower(email),
     'admin',
     true
   FROM auth.users
   WHERE id = '<PASTE_USER_UUID_HERE>'
   ON CONFLICT (id) DO UPDATE
   SET role = 'admin',
       is_active = true,
       email = EXCLUDED.email;
   ```
3. Sign in at `http://localhost:5173/admin/login` (after running `npm --prefix client run dev`).
