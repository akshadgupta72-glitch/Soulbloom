-- SoulBloom CRM operations reference
-- Run these from Supabase Studio or a future authenticated CRM service.

-- New leads requiring follow-up
select *
from public.crm_lead_overview
where stage = 'new'
order by created_at asc;

-- Today's requested and confirmed appointments in India Standard Time
select
  a.id,
  c.full_name,
  c.email,
  c.phone,
  a.scheduled_start at time zone 'Asia/Kolkata' as starts_at_ist,
  a.status,
  a.payment_status
from public.appointments a
join public.contacts c on c.id = a.contact_id
where (a.scheduled_start at time zone 'Asia/Kolkata')::date
  = (now() at time zone 'Asia/Kolkata')::date
  and a.status in ('requested', 'confirmed')
order by a.scheduled_start;

-- Mark a lead as contacted and record the CRM activity
begin;

update public.leads
set
  stage = 'contacted',
  last_contacted_at = now(),
  next_follow_up_at = now() + interval '24 hours'
where id = :lead_id;

insert into public.crm_activities (
  lead_id,
  activity_type,
  actor_user_id,
  actor_label,
  summary
)
values (
  :lead_id,
  'outbound_contact',
  :actor_user_id,
  :actor_label,
  :summary
);

commit;

-- Confirm an appointment after speaking with the customer
update public.appointments
set
  status = 'confirmed',
  confirmed_at = now(),
  meeting_provider = 'zoom',
  meeting_url = :meeting_url
where id = :appointment_id
  and status = 'requested';

-- Revenue pipeline for the future Razorpay integration
select
  date_trunc('month', scheduled_start) as month,
  count(*) filter (where payment_status = 'paid') as paid_consultations,
  sum(amount_minor) filter (where payment_status = 'paid') / 100.0
    as paid_revenue_inr,
  sum(amount_minor) filter (where payment_status = 'pending') / 100.0
    as pending_revenue_inr
from public.appointments
group by 1
order by 1 desc;

-- CRM status labels used by the staff dashboard
-- new                  -> leads.stage = 'new'
-- contacted            -> leads.stage in ('contacted', 'qualified')
-- meeting_confirmed    -> leads.stage = 'booked' or appointment = 'confirmed'
-- consulted            -> leads.stage = 'won' or appointment = 'completed'
-- closed               -> leads.stage = 'lost'

-- Recorded revenue used by the dashboard line graph
select
  revenue_date,
  revenue_minor / 100.0 as revenue_inr,
  transaction_count
from public.crm_revenue_daily
order by revenue_date;

-- Full customer timeline for a customer detail page
select
  activity_type,
  actor_label,
  summary,
  metadata,
  occurred_at
from public.crm_activities
where lead_id = :lead_id
order by occurred_at desc;
