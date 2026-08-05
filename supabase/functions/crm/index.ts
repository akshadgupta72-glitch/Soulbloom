import "@supabase/functions-js/edge-runtime.d.ts"

type Json = Record<string, unknown>

type StaffUser = {
  id: string
  email?: string
}

type StaffProfile = {
  user_id: string
  email: string
  display_name: string
  role: "owner" | "admin" | "team"
  active: boolean
}

type RawAppointment = {
  id: string
  scheduled_start: string
  scheduled_end: string
  status: "requested" | "confirmed" | "completed" | "cancelled" | "no_show"
  payment_status: "not_requested" | "pending" | "paid" | "failed" | "refunded"
  amount_minor: number
  currency: string
  meeting_url: string | null
  meeting_provider: string | null
  confirmed_at: string | null
  internal_notes: string | null
  created_at: string
}

type RawLead = {
  id: string
  contact_id: string
  submission_type: string
  service_interest: string | null
  issue_category: string | null
  message: string
  desired_outcome: string | null
  preferred_format: string | null
  stage: "new" | "contacted" | "qualified" | "booked" | "won" | "lost"
  priority: "low" | "normal" | "high" | "urgent"
  source: string
  source_url: string | null
  marketing_consent: boolean
  last_contacted_at: string | null
  next_follow_up_at: string | null
  closed_at: string | null
  created_at: string
  updated_at: string
  contacts: {
    id: string
    full_name: string
    email: string
    phone: string | null
    timezone: string | null
    source: string
    first_seen_at: string
    last_seen_at: string
    marketing_consent: boolean
  }
  appointments: RawAppointment[]
}

type Activity = {
  id: number
  activity_type: string
  actor_label: string | null
  summary: string
  metadata: Record<string, unknown>
  occurred_at: string
}

const SUPABASE_URL = requireEnv("SUPABASE_URL")
const SUPABASE_ANON_KEY = requireEnv("SUPABASE_ANON_KEY")
const SUPABASE_SERVICE_ROLE_KEY = requireEnv("SUPABASE_SERVICE_ROLE_KEY")
const CRM_ADMIN_EMAIL = (
  Deno.env.get("CRM_ADMIN_EMAIL") ?? "soulbloom02@gmail.com"
).toLowerCase()

const LEAD_SELECT = [
  "id",
  "contact_id",
  "submission_type",
  "service_interest",
  "issue_category",
  "message",
  "desired_outcome",
  "preferred_format",
  "stage",
  "priority",
  "source",
  "source_url",
  "marketing_consent",
  "last_contacted_at",
  "next_follow_up_at",
  "closed_at",
  "created_at",
  "updated_at",
  "contacts!inner(id,full_name,email,phone,timezone,source,first_seen_at,last_seen_at,marketing_consent)",
  "appointments(id,scheduled_start,scheduled_end,status,payment_status,amount_minor,currency,meeting_url,meeting_provider,confirmed_at,internal_notes,created_at)",
].join(",")

const allowedOrigins = new Set(
  (
    Deno.env.get("ALLOWED_ORIGINS") ??
      "https://www.soulbloom.in,https://soulbloom.in,http://localhost:5173"
  )
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean),
)

function requireEnv(name: string) {
  const value = Deno.env.get(name)
  if (!value) throw new Error(`Missing required environment variable: ${name}`)
  return value
}

function responseHeaders(request: Request) {
  const origin = request.headers.get("origin")
  return {
    "Access-Control-Allow-Origin":
      origin && allowedOrigins.has(origin)
        ? origin
        : "https://www.soulbloom.in",
    "Access-Control-Allow-Headers":
      "authorization, apikey, content-type, x-client-info",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Max-Age": "86400",
    "Content-Type": "application/json; charset=utf-8",
    "Vary": "Origin",
  }
}

function json(request: Request, body: Json, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: responseHeaders(request),
  })
}

function isAllowedOrigin(request: Request) {
  const origin = request.headers.get("origin")
  return !origin || allowedOrigins.has(origin)
}

async function databaseRequest<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    ...init,
    headers: {
      apikey: SUPABASE_SERVICE_ROLE_KEY,
      Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
      "Content-Type": "application/json",
      ...(init.headers ?? {}),
    },
  })

  if (!response.ok) {
    const detail = await response.text()
    throw new Error(`Database request failed (${response.status}): ${detail}`)
  }

  const body = await response.text()
  return body ? JSON.parse(body) as T : undefined as T
}

async function authenticate(request: Request) {
  const authorization = request.headers.get("authorization")
  if (!authorization?.startsWith("Bearer ")) {
    throw new Response("Unauthorized", { status: 401 })
  }

  const token = authorization.slice("Bearer ".length)
  const authResponse = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${token}`,
    },
  })

  if (!authResponse.ok) {
    throw new Response("Unauthorized", { status: 401 })
  }

  const user = await authResponse.json() as StaffUser
  if (user.email?.toLowerCase() !== CRM_ADMIN_EMAIL) {
    throw new Response("Forbidden", { status: 403 })
  }

  const profiles = await databaseRequest<StaffProfile[]>(
    `crm_staff_profiles?user_id=eq.${encodeURIComponent(user.id)}&active=eq.true&select=user_id,email,display_name,role,active&limit=1`,
  )

  if (!profiles[0]) {
    throw new Response("Forbidden", { status: 403 })
  }

  return { user, profile: profiles[0] }
}

async function getLeads() {
  return await databaseRequest<RawLead[]>(
    `leads?select=${encodeURIComponent(LEAD_SELECT)}&order=created_at.desc&limit=500`,
  )
}

function latestAppointment(lead: RawLead) {
  return [...(lead.appointments ?? [])].sort(
    (left, right) =>
      new Date(right.scheduled_start).getTime() -
      new Date(left.scheduled_start).getTime(),
  )[0] ?? null
}

function customerStatus(lead: RawLead) {
  const appointment = latestAppointment(lead)
  if (lead.stage === "won" || appointment?.status === "completed") {
    return "consulted"
  }
  if (lead.stage === "booked" || appointment?.status === "confirmed") {
    return "meeting_confirmed"
  }
  if (lead.stage === "lost") return "lost"
  if (lead.stage === "contacted" || lead.stage === "qualified") {
    return "contacted"
  }
  return "new"
}

function normalizeLead(lead: RawLead) {
  const appointment = latestAppointment(lead)
  return {
    id: lead.id,
    contactId: lead.contact_id,
    createdAt: lead.created_at,
    updatedAt: lead.updated_at,
    status: customerStatus(lead),
    databaseStage: lead.stage,
    priority: lead.priority,
    submissionType: lead.submission_type,
    serviceInterest: lead.service_interest,
    issueCategory: lead.issue_category,
    message: lead.message,
    desiredOutcome: lead.desired_outcome,
    preferredFormat: lead.preferred_format,
    source: lead.source,
    sourceUrl: lead.source_url,
    marketingConsent: lead.marketing_consent,
    lastContactedAt: lead.last_contacted_at,
    nextFollowUpAt: lead.next_follow_up_at,
    closedAt: lead.closed_at,
    customer: {
      id: lead.contacts.id,
      fullName: lead.contacts.full_name,
      email: lead.contacts.email,
      phone: lead.contacts.phone,
      timezone: lead.contacts.timezone,
      firstSeenAt: lead.contacts.first_seen_at,
      lastSeenAt: lead.contacts.last_seen_at,
    },
    appointment: appointment
      ? {
          id: appointment.id,
          scheduledStart: appointment.scheduled_start,
          scheduledEnd: appointment.scheduled_end,
          status: appointment.status,
          paymentStatus: appointment.payment_status,
          amountMinor: appointment.amount_minor,
          currency: appointment.currency,
          meetingUrl: appointment.meeting_url,
          meetingProvider: appointment.meeting_provider,
          confirmedAt: appointment.confirmed_at,
          internalNotes: appointment.internal_notes,
        }
      : null,
  }
}

function buildDashboard(leads: RawLead[]) {
  const normalized = leads.map(normalizeLead)
  const appointments = leads.flatMap((lead) => lead.appointments ?? [])
  const paidAppointments = appointments.filter(
    (appointment) => appointment.payment_status === "paid",
  )
  const totalRevenueMinor = paidAppointments.reduce(
    (sum, appointment) => sum + appointment.amount_minor,
    0,
  )
  const today = new Date()
  const start = new Date(today)
  start.setDate(start.getDate() - 29)
  start.setHours(0, 0, 0, 0)
  const totalsByDate = new Map<string, number>()

  paidAppointments.forEach((appointment) => {
    const date = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date(appointment.scheduled_start))
    totalsByDate.set(
      date,
      (totalsByDate.get(date) ?? 0) + appointment.amount_minor,
    )
  })

  const revenueSeries = Array.from({ length: 30 }, (_, index) => {
    const date = new Date(start)
    date.setDate(start.getDate() + index)
    const key = date.toISOString().slice(0, 10)
    return { date: key, revenueMinor: totalsByDate.get(key) ?? 0 }
  })

  const now = Date.now()
  const upcomingMeetings = normalized
    .filter(
      (lead) =>
        lead.appointment &&
        lead.appointment.status === "confirmed" &&
        new Date(lead.appointment.scheduledStart).getTime() >= now,
    )
    .sort(
      (left, right) =>
        new Date(left.appointment!.scheduledStart).getTime() -
        new Date(right.appointment!.scheduledStart).getTime(),
    )
    .slice(0, 5)

  return {
    leads: normalized,
    stats: {
      totalLeads: normalized.length,
      newLeads: normalized.filter((lead) => lead.status === "new").length,
      meetingsConfirmed: normalized.filter(
        (lead) => lead.status === "meeting_confirmed",
      ).length,
      consulted: normalized.filter((lead) => lead.status === "consulted")
        .length,
      totalRevenueMinor,
      currency: paidAppointments[0]?.currency ?? "INR",
    },
    revenueSeries,
    upcomingMeetings,
  }
}

async function recordActivity(
  leadId: string,
  profile: StaffProfile,
  user: StaffUser,
  activityType: string,
  summary: string,
  metadata: Record<string, unknown> = {},
  appointmentId?: string | null,
) {
  await databaseRequest("crm_activities", {
    method: "POST",
    headers: { Prefer: "return=minimal" },
    body: JSON.stringify({
      lead_id: leadId,
      appointment_id: appointmentId ?? null,
      activity_type: activityType,
      actor_user_id: user.id,
      actor_label: profile.display_name,
      summary,
      metadata,
    }),
  })
}

async function loadLead(leadId: string) {
  const leads = await databaseRequest<RawLead[]>(
    `leads?id=eq.${encodeURIComponent(leadId)}&select=${encodeURIComponent(LEAD_SELECT)}&limit=1`,
  )
  if (!leads[0]) throw new Error("Customer record not found.")
  return leads[0]
}

async function ensureMeeting(
  lead: RawLead,
  meetingStart: string | null,
  meetingUrl: string | null,
) {
  const existing = latestAppointment(lead)
  const scheduledStart = meetingStart || existing?.scheduled_start

  if (!scheduledStart || Number.isNaN(new Date(scheduledStart).getTime())) {
    throw new Error("Choose a meeting date and time before confirming.")
  }

  if (existing) {
    const duration =
      new Date(existing.scheduled_end).getTime() -
      new Date(existing.scheduled_start).getTime()
    const scheduledEnd = new Date(
      new Date(scheduledStart).getTime() + Math.max(duration, 30 * 60_000),
    ).toISOString()

    const updated = await databaseRequest<RawAppointment[]>(
      `appointments?id=eq.${encodeURIComponent(existing.id)}`,
      {
        method: "PATCH",
        headers: { Prefer: "return=representation" },
        body: JSON.stringify({
          scheduled_start: new Date(scheduledStart).toISOString(),
          scheduled_end: scheduledEnd,
          status: "confirmed",
          confirmed_at: new Date().toISOString(),
          meeting_provider: meetingUrl ? "manual" : existing.meeting_provider,
          meeting_url: meetingUrl || existing.meeting_url,
        }),
      },
    )
    return updated[0]
  }

  const [providers, offerings] = await Promise.all([
    databaseRequest<Array<{ id: string; timezone: string }>>(
      "providers?slug=eq.dr-ankita&active=eq.true&select=id,timezone&limit=1",
    ),
    databaseRequest<
      Array<{
        id: string
        duration_minutes: number
        price_minor: number
        currency: string
      }>
    >(
      "consultation_offerings?slug=eq.online-consultation&active=eq.true&select=id,duration_minutes,price_minor,currency&limit=1",
    ),
  ])

  if (!providers[0] || !offerings[0]) {
    throw new Error("Meeting configuration is not available.")
  }

  const start = new Date(scheduledStart)
  const end = new Date(
    start.getTime() + offerings[0].duration_minutes * 60_000,
  )
  const created = await databaseRequest<RawAppointment[]>("appointments", {
    method: "POST",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify({
      lead_id: lead.id,
      contact_id: lead.contact_id,
      provider_id: providers[0].id,
      offering_id: offerings[0].id,
      scheduled_start: start.toISOString(),
      scheduled_end: end.toISOString(),
      customer_timezone: lead.contacts.timezone || providers[0].timezone,
      status: "confirmed",
      payment_status: "not_requested",
      amount_minor: offerings[0].price_minor,
      currency: offerings[0].currency,
      meeting_provider: meetingUrl ? "manual" : null,
      meeting_url: meetingUrl,
      confirmed_at: new Date().toISOString(),
    }),
  })
  return created[0]
}

async function handleAction(
  payload: Record<string, unknown>,
  user: StaffUser,
  profile: StaffProfile,
) {
  const action = String(payload.action ?? "")
  const leadId = String(payload.leadId ?? "")
  if (!leadId) throw new Error("A customer record is required.")

  const lead = await loadLead(leadId)
  const appointment = latestAppointment(lead)

  if (action === "update_status") {
    const status = String(payload.status ?? "")
    const meetingStart =
      typeof payload.meetingStart === "string" && payload.meetingStart
        ? payload.meetingStart
        : null
    const meetingUrl =
      typeof payload.meetingUrl === "string" && payload.meetingUrl.trim()
        ? payload.meetingUrl.trim().slice(0, 1000)
        : null
    let stage: RawLead["stage"]
    let updatedAppointment = appointment

    if (status === "new") stage = "new"
    else if (status === "contacted") stage = "contacted"
    else if (status === "meeting_confirmed") {
      stage = "booked"
      updatedAppointment = await ensureMeeting(lead, meetingStart, meetingUrl)
    } else if (status === "consulted") {
      stage = "won"
      if (appointment) {
        const updated = await databaseRequest<RawAppointment[]>(
          `appointments?id=eq.${encodeURIComponent(appointment.id)}`,
          {
            method: "PATCH",
            headers: { Prefer: "return=representation" },
            body: JSON.stringify({ status: "completed" }),
          },
        )
        updatedAppointment = updated[0]
      }
    } else if (status === "lost") stage = "lost"
    else throw new Error("Choose a valid customer status.")

    await databaseRequest(`leads?id=eq.${encodeURIComponent(leadId)}`, {
      method: "PATCH",
      headers: { Prefer: "return=minimal" },
      body: JSON.stringify({
        stage,
        closed_at:
          stage === "won" || stage === "lost" ? new Date().toISOString() : null,
      }),
    })

    await recordActivity(
      leadId,
      profile,
      user,
      "status_updated",
      `Customer status changed to ${status.replaceAll("_", " ")}`,
      { previous_status: customerStatus(lead), new_status: status },
      updatedAppointment?.id,
    )
  } else if (action === "update_lead") {
    const priority = String(payload.priority ?? "")
    if (!["low", "normal", "high", "urgent"].includes(priority)) {
      throw new Error("Choose a valid priority.")
    }
    const nextFollowUpAt =
      typeof payload.nextFollowUpAt === "string" && payload.nextFollowUpAt
        ? new Date(payload.nextFollowUpAt).toISOString()
        : null

    await databaseRequest(`leads?id=eq.${encodeURIComponent(leadId)}`, {
      method: "PATCH",
      headers: { Prefer: "return=minimal" },
      body: JSON.stringify({
        priority,
        next_follow_up_at: nextFollowUpAt,
      }),
    })

    await recordActivity(
      leadId,
      profile,
      user,
      "lead_updated",
      "Lead priority or follow-up details updated",
      { priority, next_follow_up_at: nextFollowUpAt },
      appointment?.id,
    )
  } else if (action === "add_note") {
    const note = String(payload.note ?? "").trim().slice(0, 5000)
    if (note.length < 2) throw new Error("Write a note before saving.")
    await recordActivity(
      leadId,
      profile,
      user,
      "internal_note",
      note,
      {},
      appointment?.id,
    )
  } else if (action === "log_contact") {
    const channel = String(payload.channel ?? "")
    if (!["whatsapp", "phone"].includes(channel)) {
      throw new Error("Choose a valid contact method.")
    }

    await databaseRequest(`leads?id=eq.${encodeURIComponent(leadId)}`, {
      method: "PATCH",
      headers: { Prefer: "return=minimal" },
      body: JSON.stringify({
        last_contacted_at: new Date().toISOString(),
        ...(lead.stage === "new" ? { stage: "contacted" } : {}),
      }),
    })

    await recordActivity(
      leadId,
      profile,
      user,
      `${channel}_opened`,
      channel === "whatsapp"
        ? "WhatsApp conversation opened"
        : "Phone call started",
      {},
      appointment?.id,
    )
  } else if (action === "record_payment") {
    if (!appointment) {
      throw new Error("Confirm a consultation before recording payment.")
    }
    if (appointment.payment_status === "paid") {
      return
    }

    const paidAt = new Date().toISOString()
    await databaseRequest(`appointments?id=eq.${appointment.id}`, {
      method: "PATCH",
      headers: { Prefer: "return=minimal" },
      body: JSON.stringify({ payment_status: "paid" }),
    })
    await databaseRequest(
      "payment_transactions?on_conflict=idempotency_key",
      {
        method: "POST",
        headers: {
          Prefer: "resolution=merge-duplicates,return=minimal",
        },
        body: JSON.stringify({
          appointment_id: appointment.id,
          provider: "manual",
          status: "paid",
          amount_minor: appointment.amount_minor,
          currency: appointment.currency,
          idempotency_key: `manual-${appointment.id}`,
          provider_payload: { recorded_in: "soulbloom_crm" },
          paid_at: paidAt,
        }),
      },
    )
    await recordActivity(
      leadId,
      profile,
      user,
      "payment_recorded",
      "Consultation payment recorded",
      {
        amount_minor: appointment.amount_minor,
        currency: appointment.currency,
      },
      appointment.id,
    )
  } else {
    throw new Error("This CRM action is not supported.")
  }
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: responseHeaders(request) })
  }

  if (!isAllowedOrigin(request)) {
    return json(request, { ok: false, error: "Origin not allowed." }, 403)
  }

  try {
    const { user, profile } = await authenticate(request)
    const url = new URL(request.url)

    if (request.method === "GET") {
      const resource = url.searchParams.get("resource") ?? "dashboard"

      if (resource === "dashboard") {
        const leads = await getLeads()
        return json(request, {
          ok: true,
          profile: {
            displayName: profile.display_name,
            email: profile.email,
            role: profile.role,
          },
          ...buildDashboard(leads),
        })
      }

      if (resource === "lead") {
        const leadId = url.searchParams.get("id") ?? ""
        const lead = await loadLead(leadId)
        const [activities, emails] = await Promise.all([
          databaseRequest<Activity[]>(
            `crm_activities?lead_id=eq.${encodeURIComponent(leadId)}&select=id,activity_type,actor_label,summary,metadata,occurred_at&order=occurred_at.desc&limit=100`,
          ),
          databaseRequest<
            Array<{
              id: string
              audience: string
              subject: string
              status: string
              sent_at: string | null
              created_at: string
            }>
          >(
            `email_deliveries?lead_id=eq.${encodeURIComponent(leadId)}&select=id,audience,subject,status,sent_at,created_at&order=created_at.desc&limit=20`,
          ),
        ])
        return json(request, {
          ok: true,
          lead: normalizeLead(lead),
          activities,
          emails,
        })
      }

      return json(request, { ok: false, error: "Resource not found." }, 404)
    }

    if (request.method === "POST") {
      const payload = await request.json().catch(() => ({})) as Record<
        string,
        unknown
      >
      await handleAction(payload, user, profile)
      const updatedLead = await loadLead(String(payload.leadId ?? ""))
      return json(request, {
        ok: true,
        lead: normalizeLead(updatedLead),
      })
    }

    return json(request, { ok: false, error: "Method not allowed." }, 405)
  } catch (error) {
    if (error instanceof Response) {
      const message =
        error.status === 401
          ? "Your CRM session has expired. Please sign in again."
          : "You do not have access to the SoulBloom CRM."
      return json(request, { ok: false, error: message }, error.status)
    }

    console.error("CRM error", error)
    return json(
      request,
      {
        ok: false,
        error:
          error instanceof Error
            ? error.message
            : "The CRM could not complete that request.",
      },
      500,
    )
  }
})
