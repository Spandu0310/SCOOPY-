# Supabase Edge Functions (`server/supabase/functions/`)

- `manage-staff/index.ts`: Admin-only Edge Function using `SUPABASE_SERVICE_ROLE_KEY` server-side to invite staff via Supabase Auth (`inviteUserByEmail` with `redirectTo: <origin>/staff/setup-password`), resend invitations, deactivate/reactivate staff Auth access, and safely revoke or delete staff accounts while preserving historical order and audit records.

Deploy with Supabase CLI when ready:
```bash
supabase functions deploy manage-staff --workdir server
```

## Scoopy Bliss Staff Invitation Email Template
Configure this in **Supabase Dashboard → Authentication → Email Templates → Invite user**:

- **Subject:** `Welcome to Scoopy Bliss – Staff Account Invitation`
- **Body:**
```html
<h2>Welcome to Scoopy Bliss!</h2>
<p>Hello {{ .Data.full_name }},</p>
<p>You have been invited to join the <strong>Scoopy Bliss</strong> team.</p>
<p>Your staff account has been created by the administrator. Please use the secure link below to activate your account and create your own password (valid for 24 hours):</p>
<p><a href="{{ .ConfirmationURL }}">Accept Invitation / Set Up Account</a></p>
<p>Thank you,<br />Scoopy Bliss Team</p>
```
