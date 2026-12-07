# Server Structure (`server/`)

**Last updated:** 2026-12-04  
**Platform:** Supabase (PostgreSQL, Auth, Storage, Row Level Security, and future Edge Functions)  
**Primary Database Script:** `../database_setup.sql` (kept at the repository root)

## Directory Tree & Responsibilities
```text
server/
├── README.md                   # Backend organization overview & CLI compatibility notes
├── supabase/
│   ├── README.md               # Supabase CLI `--workdir server` / root compatibility notes
│   └── functions/
│       ├── README.md           # Edge Function deployment & secret setup notes
│       ├── _shared/            # Origin-restricted CORS & Web Crypto HMAC-SHA256 helpers
│       ├── create-razorpay-order/    # Authenticated Razorpay Order creation in paise
│       ├── verify-razorpay-payment/  # HMAC signature + Razorpay API check + confirm_paid_order
│       ├── razorpay-webhook/         # Raw-body webhook verification + idempotent event log
│       ├── refund-razorpay-payment/  # Admin-only Razorpay full/partial refund API
│       └── manage-staff/             # Admin-only staff Auth invite, deactivate, and safe delete Edge Function
├── database/
│   └── SCHEMA_NOTES.md         # Schema design notes & pointer to root database_setup.sql
├── security/
│   └── RLS_AND_AUTH.md         # RLS policies, is_admin(), escalation guards & Storage security
├── services/
│   └── SUPABASE_SERVICES.md    # Auth, views, RPCs & Storage buckets consumed by client/
└── utils/
    └── ADMIN_PROVISIONING.md   # Exact SQL procedure to provision Scoopy Bliss admin accounts
```

## Important Rules
- No Node.js/Express server exists in Phase 1 (forbidden unless explicitly authorized).
- No duplicate `.sql` setup files exist inside `server/`; `database_setup.sql` at the root is the single consolidated setup script.
- Supabase CLI is not currently installed locally (`where.exe supabase` returned none). If installed later, use `--workdir server` or document root `supabase/config.toml` if CLI auto-discovery requires it.
