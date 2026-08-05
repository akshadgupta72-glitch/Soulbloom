create extension if not exists citext with schema extensions;
create extension if not exists btree_gist with schema extensions;

create type public.lead_stage as enum (
  'new',
  'contacted',
  'qualified',
  'booked',
  'won',
  'lost'
);

create type public.lead_priority as enum (
  'low',
  'normal',
  'high',
  'urgent'
);

create type public.appointment_status as enum (
  'requested',
  'confirmed',
  'completed',
  'cancelled',
  'no_show'
);

create type public.payment_status as enum (
  'not_requested',
  'pending',
  'paid',
  'failed',
  'refunded'
);

create type public.email_delivery_status as enum (
  'queued',
  'sent',
  'failed'
);

create table public.providers (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  display_name text not null,
  email extensions.citext,
  timezone text not null default 'Asia/Kolkata',
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.contacts (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  email extensions.citext not null unique,
  phone text,
  timezone text,
  source text not null default 'website',
  marketing_consent boolean not null default false,
  privacy_consent_at timestamptz,
  first_seen_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint contacts_full_name_length check (char_length(full_name) between 2 and 120),
  constraint contacts_email_length check (char_length(email::text) between 5 and 254)
);

create table public.consultation_offerings (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  description text not null,
  duration_minutes integer not null,
  price_minor integer not null,
  currency char(3) not null default 'INR',
  delivery_method text not null default 'online',
  payment_provider text,
  payment_required boolean not null default false,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint consultation_duration_positive check (duration_minutes between 15 and 240),
  constraint consultation_price_nonnegative check (price_minor >= 0),
  constraint consultation_delivery_method check (
    delivery_method in ('online', 'in_person', 'hybrid')
  )
);

create table public.availability_rules (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.providers(id) on delete cascade,
  day_of_week smallint not null,
  start_time time not null,
  end_time time not null,
  slot_interval_minutes integer not null default 30,
  active boolean not null default true,
  valid_from date,
  valid_until date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint availability_day_of_week check (day_of_week between 0 and 6),
  constraint availability_time_order check (end_time > start_time),
  constraint availability_interval check (slot_interval_minutes between 15 and 240)
);

create table public.availability_exceptions (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.providers(id) on delete cascade,
  exception_date date not null,
  unavailable_all_day boolean not null default true,
  unavailable_start time,
  unavailable_end time,
  reason text,
  created_at timestamptz not null default now(),
  constraint availability_exception_window check (
    unavailable_all_day
    or (
      unavailable_start is not null
      and unavailable_end is not null
      and unavailable_end > unavailable_start
    )
  )
);

create table public.leads (
  id uuid primary key default gen_random_uuid(),
  contact_id uuid not null references public.contacts(id) on delete restrict,
  submission_type text not null default 'general_enquiry',
  service_interest text,
  issue_category text,
  message text not null,
  desired_outcome text,
  preferred_format text,
  stage public.lead_stage not null default 'new',
  priority public.lead_priority not null default 'normal',
  assigned_to uuid references auth.users(id) on delete set null,
  source text not null default 'website',
  source_url text,
  utm jsonb not null default '{}'::jsonb,
  request_fingerprint text,
  user_agent text,
  privacy_consent_at timestamptz not null,
  marketing_consent boolean not null default false,
  last_contacted_at timestamptz,
  next_follow_up_at timestamptz,
  closed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint leads_submission_type check (
    submission_type in ('general_enquiry', 'online_consultation')
  ),
  constraint leads_message_length check (char_length(message) between 10 and 5000),
  constraint leads_utm_is_object check (jsonb_typeof(utm) = 'object')
);

create table public.appointments (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.leads(id) on delete restrict,
  contact_id uuid not null references public.contacts(id) on delete restrict,
  provider_id uuid not null references public.providers(id) on delete restrict,
  offering_id uuid not null references public.consultation_offerings(id) on delete restrict,
  scheduled_start timestamptz not null,
  scheduled_end timestamptz not null,
  customer_timezone text not null,
  status public.appointment_status not null default 'requested',
  payment_status public.payment_status not null default 'not_requested',
  amount_minor integer not null,
  currency char(3) not null default 'INR',
  meeting_provider text,
  meeting_url text,
  external_calendar_event_id text,
  confirmed_at timestamptz,
  cancelled_at timestamptz,
  cancellation_reason text,
  internal_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint appointments_time_order check (scheduled_end > scheduled_start),
  constraint appointments_amount_nonnegative check (amount_minor >= 0),
  constraint appointments_meeting_provider check (
    meeting_provider is null
    or meeting_provider in ('zoom', 'google_meet', 'manual')
  ),
  exclude using gist (
    provider_id with =,
    tstzrange(scheduled_start, scheduled_end, '[)') with &&
  )
  where (status in ('requested', 'confirmed'))
);

create table public.payment_transactions (
  id uuid primary key default gen_random_uuid(),
  appointment_id uuid not null references public.appointments(id) on delete restrict,
  provider text not null default 'razorpay',
  provider_order_id text,
  provider_payment_id text,
  provider_signature text,
  status public.payment_status not null default 'pending',
  amount_minor integer not null,
  currency char(3) not null default 'INR',
  idempotency_key text unique,
  provider_payload jsonb not null default '{}'::jsonb,
  failure_reason text,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint payments_amount_positive check (amount_minor > 0),
  constraint payments_payload_is_object check (
    jsonb_typeof(provider_payload) = 'object'
  )
);

create table public.crm_activities (
  id bigint generated always as identity primary key,
  lead_id uuid not null references public.leads(id) on delete cascade,
  appointment_id uuid references public.appointments(id) on delete cascade,
  activity_type text not null,
  actor_user_id uuid references auth.users(id) on delete set null,
  actor_label text,
  summary text not null,
  metadata jsonb not null default '{}'::jsonb,
  occurred_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  constraint crm_activity_metadata_is_object check (
    jsonb_typeof(metadata) = 'object'
  )
);

create table public.email_deliveries (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.leads(id) on delete cascade,
  appointment_id uuid references public.appointments(id) on delete cascade,
  audience text not null,
  recipient extensions.citext not null,
  template_key text not null,
  subject text not null,
  provider text not null default 'resend',
  provider_message_id text,
  status public.email_delivery_status not null default 'queued',
  error_message text,
  sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint email_audience check (audience in ('customer', 'client', 'internal'))
);

create table public.integration_events (
  id uuid primary key default gen_random_uuid(),
  provider text not null,
  event_id text,
  event_type text not null,
  payload jsonb not null default '{}'::jsonb,
  processing_status text not null default 'received',
  processed_at timestamptz,
  error_message text,
  created_at timestamptz not null default now(),
  constraint integration_event_unique unique nulls not distinct (provider, event_id),
  constraint integration_payload_is_object check (jsonb_typeof(payload) = 'object'),
  constraint integration_processing_status check (
    processing_status in ('received', 'processed', 'failed', 'ignored')
  )
);

create index contacts_phone_idx on public.contacts(phone) where phone is not null;
create index contacts_last_seen_idx on public.contacts(last_seen_at desc);
create index leads_stage_created_idx on public.leads(stage, created_at desc);
create index leads_contact_idx on public.leads(contact_id, created_at desc);
create index leads_follow_up_idx on public.leads(next_follow_up_at)
  where next_follow_up_at is not null and stage not in ('won', 'lost');
create index leads_fingerprint_idx on public.leads(request_fingerprint, created_at desc)
  where request_fingerprint is not null;
create index appointments_provider_start_idx
  on public.appointments(provider_id, scheduled_start);
create index appointments_contact_idx
  on public.appointments(contact_id, scheduled_start desc);
create index appointments_status_start_idx
  on public.appointments(status, scheduled_start);
create index crm_activities_lead_idx
  on public.crm_activities(lead_id, occurred_at desc);
create index email_deliveries_lead_idx
  on public.email_deliveries(lead_id, created_at desc);
create index email_deliveries_status_idx
  on public.email_deliveries(status, created_at)
  where status <> 'sent';

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = pg_catalog, public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger providers_set_updated_at
before update on public.providers
for each row execute function public.set_updated_at();

create trigger contacts_set_updated_at
before update on public.contacts
for each row execute function public.set_updated_at();

create trigger offerings_set_updated_at
before update on public.consultation_offerings
for each row execute function public.set_updated_at();

create trigger availability_rules_set_updated_at
before update on public.availability_rules
for each row execute function public.set_updated_at();

create trigger leads_set_updated_at
before update on public.leads
for each row execute function public.set_updated_at();

create trigger appointments_set_updated_at
before update on public.appointments
for each row execute function public.set_updated_at();

create trigger payments_set_updated_at
before update on public.payment_transactions
for each row execute function public.set_updated_at();

create trigger email_deliveries_set_updated_at
before update on public.email_deliveries
for each row execute function public.set_updated_at();

create or replace function public.capture_website_lead(
  p_submission_type text,
  p_full_name text,
  p_email text,
  p_phone text,
  p_timezone text,
  p_service_interest text,
  p_issue_category text,
  p_message text,
  p_desired_outcome text,
  p_preferred_format text,
  p_scheduled_start timestamptz,
  p_offering_slug text,
  p_provider_slug text,
  p_source_url text,
  p_utm jsonb,
  p_request_fingerprint text,
  p_user_agent text,
  p_marketing_consent boolean
)
returns table (lead_id uuid, appointment_id uuid, contact_id uuid)
language plpgsql
security invoker
set search_path = pg_catalog, public, extensions
as $$
declare
  v_contact_id uuid;
  v_lead_id uuid;
  v_appointment_id uuid;
  v_offering public.consultation_offerings%rowtype;
  v_provider public.providers%rowtype;
begin
  if p_submission_type not in ('general_enquiry', 'online_consultation') then
    raise exception 'invalid_submission_type';
  end if;

  if char_length(trim(p_full_name)) < 2 then
    raise exception 'invalid_name';
  end if;

  if char_length(trim(p_email)) < 5 then
    raise exception 'invalid_email';
  end if;

  if char_length(trim(p_message)) < 10 then
    raise exception 'invalid_message';
  end if;

  insert into public.contacts (
    full_name,
    email,
    phone,
    timezone,
    source,
    marketing_consent,
    privacy_consent_at,
    last_seen_at
  )
  values (
    trim(p_full_name),
    lower(trim(p_email))::extensions.citext,
    nullif(trim(p_phone), ''),
    nullif(trim(p_timezone), ''),
    'website',
    coalesce(p_marketing_consent, false),
    now(),
    now()
  )
  on conflict (email) do update
  set
    full_name = excluded.full_name,
    phone = coalesce(excluded.phone, public.contacts.phone),
    timezone = coalesce(excluded.timezone, public.contacts.timezone),
    marketing_consent = public.contacts.marketing_consent or excluded.marketing_consent,
    privacy_consent_at = excluded.privacy_consent_at,
    last_seen_at = now()
  returning id into v_contact_id;

  insert into public.leads (
    contact_id,
    submission_type,
    service_interest,
    issue_category,
    message,
    desired_outcome,
    preferred_format,
    source,
    source_url,
    utm,
    request_fingerprint,
    user_agent,
    privacy_consent_at,
    marketing_consent
  )
  values (
    v_contact_id,
    p_submission_type,
    nullif(trim(p_service_interest), ''),
    nullif(trim(p_issue_category), ''),
    trim(p_message),
    nullif(trim(p_desired_outcome), ''),
    nullif(trim(p_preferred_format), ''),
    'website',
    nullif(trim(p_source_url), ''),
    coalesce(p_utm, '{}'::jsonb),
    nullif(trim(p_request_fingerprint), ''),
    left(nullif(trim(p_user_agent), ''), 500),
    now(),
    coalesce(p_marketing_consent, false)
  )
  returning id into v_lead_id;

  insert into public.crm_activities (
    lead_id,
    activity_type,
    actor_label,
    summary,
    metadata
  )
  values (
    v_lead_id,
    'lead_created',
    'Website',
    'New website request received',
    jsonb_build_object('submission_type', p_submission_type)
  );

  if p_submission_type = 'online_consultation' then
    if p_scheduled_start is null then
      raise exception 'missing_schedule';
    end if;

    select *
    into v_offering
    from public.consultation_offerings
    where slug = p_offering_slug and active = true;

    if not found then
      raise exception 'offering_not_found';
    end if;

    select *
    into v_provider
    from public.providers
    where slug = p_provider_slug and active = true;

    if not found then
      raise exception 'provider_not_found';
    end if;

    insert into public.appointments (
      lead_id,
      contact_id,
      provider_id,
      offering_id,
      scheduled_start,
      scheduled_end,
      customer_timezone,
      status,
      payment_status,
      amount_minor,
      currency
    )
    values (
      v_lead_id,
      v_contact_id,
      v_provider.id,
      v_offering.id,
      p_scheduled_start,
      p_scheduled_start + make_interval(mins => v_offering.duration_minutes),
      coalesce(nullif(trim(p_timezone), ''), v_provider.timezone),
      'requested',
      'not_requested',
      v_offering.price_minor,
      v_offering.currency
    )
    returning id into v_appointment_id;

    insert into public.crm_activities (
      lead_id,
      appointment_id,
      activity_type,
      actor_label,
      summary,
      metadata
    )
    values (
      v_lead_id,
      v_appointment_id,
      'appointment_requested',
      'Website',
      'Online consultation slot requested',
      jsonb_build_object(
        'scheduled_start', p_scheduled_start,
        'offering_slug', p_offering_slug
      )
    );
  end if;

  return query select v_lead_id, v_appointment_id, v_contact_id;
end;
$$;

create view public.crm_lead_overview
with (security_invoker = true)
as
select
  l.id as lead_id,
  l.created_at,
  l.stage,
  l.priority,
  l.submission_type,
  l.service_interest,
  l.issue_category,
  c.id as contact_id,
  c.full_name,
  c.email,
  c.phone,
  a.id as appointment_id,
  a.scheduled_start,
  a.status as appointment_status,
  a.payment_status,
  a.amount_minor,
  a.currency,
  l.next_follow_up_at,
  l.assigned_to
from public.leads l
join public.contacts c on c.id = l.contact_id
left join public.appointments a on a.lead_id = l.id;

alter table public.providers enable row level security;
alter table public.contacts enable row level security;
alter table public.consultation_offerings enable row level security;
alter table public.availability_rules enable row level security;
alter table public.availability_exceptions enable row level security;
alter table public.leads enable row level security;
alter table public.appointments enable row level security;
alter table public.payment_transactions enable row level security;
alter table public.crm_activities enable row level security;
alter table public.email_deliveries enable row level security;
alter table public.integration_events enable row level security;

revoke all on table public.providers from anon, authenticated;
revoke all on table public.contacts from anon, authenticated;
revoke all on table public.consultation_offerings from anon, authenticated;
revoke all on table public.availability_rules from anon, authenticated;
revoke all on table public.availability_exceptions from anon, authenticated;
revoke all on table public.leads from anon, authenticated;
revoke all on table public.appointments from anon, authenticated;
revoke all on table public.payment_transactions from anon, authenticated;
revoke all on table public.crm_activities from anon, authenticated;
revoke all on table public.email_deliveries from anon, authenticated;
revoke all on table public.integration_events from anon, authenticated;
revoke all on table public.crm_lead_overview from anon, authenticated;

revoke all on function public.capture_website_lead(
  text,
  text,
  text,
  text,
  text,
  text,
  text,
  text,
  text,
  text,
  timestamptz,
  text,
  text,
  text,
  jsonb,
  text,
  text,
  boolean
) from public, anon, authenticated;

grant execute on function public.capture_website_lead(
  text,
  text,
  text,
  text,
  text,
  text,
  text,
  text,
  text,
  text,
  timestamptz,
  text,
  text,
  text,
  jsonb,
  text,
  text,
  boolean
) to service_role;

insert into public.providers (
  slug,
  display_name,
  email,
  timezone
)
values (
  'dr-ankita',
  'Dr. Ankita',
  'soulbloom02@gmail.com',
  'Asia/Kolkata'
);

insert into public.consultation_offerings (
  slug,
  title,
  description,
  duration_minutes,
  price_minor,
  currency,
  delivery_method,
  payment_provider,
  payment_required
)
values (
  'online-consultation',
  'Online Consultation with Dr. Ankita',
  'A focused first conversation to understand your concern and identify an appropriate next step.',
  30,
  150000,
  'INR',
  'online',
  'razorpay',
  false
);

insert into public.availability_rules (
  provider_id,
  day_of_week,
  start_time,
  end_time,
  slot_interval_minutes
)
select
  p.id,
  schedule.day_of_week,
  schedule.start_time,
  schedule.end_time,
  30
from public.providers p
cross join (
  values
    (1::smallint, '10:00'::time, '17:00'::time),
    (2::smallint, '10:00'::time, '17:00'::time),
    (3::smallint, '10:00'::time, '17:00'::time),
    (4::smallint, '10:00'::time, '17:00'::time),
    (5::smallint, '10:00'::time, '17:00'::time),
    (6::smallint, '10:00'::time, '14:00'::time)
) as schedule(day_of_week, start_time, end_time)
where p.slug = 'dr-ankita';
