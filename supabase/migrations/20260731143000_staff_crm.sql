create type public.crm_staff_role as enum (
  'owner',
  'admin',
  'team'
);

create table public.crm_staff_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email extensions.citext not null unique,
  display_name text not null,
  role public.crm_staff_role not null default 'team',
  active boolean not null default true,
  last_login_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint crm_staff_display_name_length
    check (char_length(display_name) between 2 and 120)
);

create table public.crm_login_attempts (
  id bigint generated always as identity primary key,
  email extensions.citext not null,
  fingerprint text not null,
  success boolean not null default false,
  attempted_at timestamptz not null default now()
);

create index crm_login_attempts_fingerprint_idx
  on public.crm_login_attempts(fingerprint, attempted_at desc);

create index crm_login_attempts_cleanup_idx
  on public.crm_login_attempts(attempted_at);

create trigger crm_staff_profiles_set_updated_at
before update on public.crm_staff_profiles
for each row execute function public.set_updated_at();

create or replace view public.crm_revenue_daily
with (security_invoker = true)
as
select
  (coalesce(pt.paid_at, a.scheduled_start) at time zone 'Asia/Kolkata')::date
    as revenue_date,
  count(*) as transaction_count,
  sum(a.amount_minor)::bigint as revenue_minor,
  a.currency
from public.appointments a
left join lateral (
  select paid_at
  from public.payment_transactions
  where appointment_id = a.id
    and status = 'paid'
  order by paid_at desc nulls last, created_at desc
  limit 1
) pt on true
where a.payment_status = 'paid'
group by 1, a.currency;

alter table public.crm_staff_profiles enable row level security;
alter table public.crm_login_attempts enable row level security;

revoke all on table public.crm_staff_profiles from anon, authenticated;
revoke all on table public.crm_login_attempts from anon, authenticated;
revoke all on table public.crm_revenue_daily from anon, authenticated;

comment on table public.crm_staff_profiles is
  'Authorized SoulBloom CRM staff accounts. Access is mediated by Edge Functions.';

comment on table public.crm_login_attempts is
  'Short-lived PIN login audit used for rate limiting. No PIN values are stored.';

comment on view public.crm_revenue_daily is
  'Recorded paid consultation revenue grouped by date in India Standard Time.';
