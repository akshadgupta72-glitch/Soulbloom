import "@supabase/functions-js/edge-runtime.d.ts"

type Json = Record<string, unknown>

type BookingPayload = {
  submissionType?: "online_consultation" | "general_enquiry"
  name?: string
  email?: string
  phone?: string
  issueCategory?: string
  serviceInterest?: string
  message?: string
  desiredOutcome?: string
  scheduledStart?: string
  timezone?: string
  consent?: boolean
  marketingConsent?: boolean
  website?: string
  sourceUrl?: string
  utm?: Record<string, string>
}

type Offering = {
  id: string
  slug: string
  title: string
  description: string
  duration_minutes: number
  price_minor: number
  currency: string
  delivery_method: string
}

type Provider = {
  id: string
  slug: string
  display_name: string
  timezone: string
}

type AvailabilityRule = {
  start_time: string
  end_time: string
  slot_interval_minutes: number
  valid_from: string | null
  valid_until: string | null
}

type AvailabilityException = {
  unavailable_all_day: boolean
  unavailable_start: string | null
  unavailable_end: string | null
}

type ExistingAppointment = {
  scheduled_start: string
  scheduled_end: string
}

const BOOKING_SLUG = "online-consultation"
const PROVIDER_SLUG = "dr-ankita"
const IST_OFFSET = "+05:30"
const IST_TIMEZONE = "Asia/Kolkata"
const MAX_BOOKING_DAYS = 45
const MAX_REQUESTS_PER_HOUR = 5

function requireEnv(name: string) {
  const value = Deno.env.get(name)
  if (!value) throw new Error(`Missing required environment variable: ${name}`)
  return value
}

function resolveSupabaseSecretKey() {
  const legacyKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")
  if (legacyKey) return legacyKey

  const secretKeys = Deno.env.get("SUPABASE_SECRET_KEYS")
  if (secretKeys) {
    const parsed = JSON.parse(secretKeys) as Record<string, string>
    if (parsed.default) return parsed.default
  }

  throw new Error("Supabase secret key is not available")
}

const SUPABASE_URL = requireEnv("SUPABASE_URL")
const SUPABASE_SECRET_KEY = resolveSupabaseSecretKey()
const RESEND_API_KEY = requireEnv("RESEND_API_KEY")
const CLIENT_EMAIL = Deno.env.get("CLIENT_EMAIL") ?? "soulbloom02@gmail.com"
const FROM_EMAIL =
  Deno.env.get("FROM_EMAIL") ?? "Soul Bloom <consultations@soulbloom.in>"
const FINGERPRINT_SALT = requireEnv("FINGERPRINT_SALT")

const allowedOrigins = new Set(
  (
    Deno.env.get("ALLOWED_ORIGINS") ??
      "https://www.soulbloom.in,https://soulbloom.in,http://localhost:5173"
  )
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean),
)

function isAllowedOrigin(request: Request) {
  const origin = request.headers.get("origin")
  return !origin || allowedOrigins.has(origin)
}

function responseHeaders(request: Request) {
  const origin = request.headers.get("origin")
  return {
    "Access-Control-Allow-Origin":
      origin && allowedOrigins.has(origin)
        ? origin
        : "https://www.soulbloom.in",
    "Access-Control-Allow-Headers": "content-type",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Max-Age": "86400",
    "Content-Type": "application/json; charset=utf-8",
    "Vary": "Origin",
  }
}

function json(
  request: Request,
  body: Json,
  status = 200,
  extraHeaders: Record<string, string> = {},
) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...responseHeaders(request), ...extraHeaders },
  })
}

async function databaseRequest<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    ...init,
    headers: {
      apikey: SUPABASE_SECRET_KEY,
      Authorization: `Bearer ${SUPABASE_SECRET_KEY}`,
      "Content-Type": "application/json",
      ...(init.headers ?? {}),
    },
  })

  if (!response.ok) {
    const detail = await response.text()
    throw new Error(`Database request failed (${response.status}): ${detail}`)
  }

  const body = await response.text()
  if (!body) return undefined as T
  return JSON.parse(body) as T
}

function encodeFilter(value: string) {
  return encodeURIComponent(value)
}

function todayInIndia() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: IST_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date())
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]))
  return `${values.year}-${values.month}-${values.day}`
}

function addDays(date: string, days: number) {
  const value = new Date(`${date}T00:00:00Z`)
  value.setUTCDate(value.getUTCDate() + days)
  return value.toISOString().slice(0, 10)
}

function isValidDate(date: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(date) &&
    new Date(`${date}T00:00:00Z`).toISOString().slice(0, 10) === date
}

function timeToMinutes(time: string) {
  const [hours, minutes] = time.split(":").map(Number)
  return hours * 60 + minutes
}

function minutesToTime(minutes: number) {
  const hours = Math.floor(minutes / 60).toString().padStart(2, "0")
  const rest = (minutes % 60).toString().padStart(2, "0")
  return `${hours}:${rest}`
}

function dateTimeInIndia(date: string, time: string) {
  return new Date(`${date}T${time.slice(0, 5)}:00${IST_OFFSET}`)
}

function dateFromIsoInIndia(value: string) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: IST_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date(value))
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]))
  return `${values.year}-${values.month}-${values.day}`
}

function formatAppointment(value: string) {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: IST_TIMEZONE,
    dateStyle: "full",
    timeStyle: "short",
  }).format(new Date(value))
}

function formatPrice(amountMinor: number, currency: string) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amountMinor / 100)
}

async function loadOfferingAndProvider() {
  const [offerings, providers] = await Promise.all([
    databaseRequest<Offering[]>(
      `consultation_offerings?slug=eq.${BOOKING_SLUG}&active=eq.true&select=id,slug,title,description,duration_minutes,price_minor,currency,delivery_method`,
    ),
    databaseRequest<Provider[]>(
      `providers?slug=eq.${PROVIDER_SLUG}&active=eq.true&select=id,slug,display_name,timezone`,
    ),
  ])

  if (!offerings[0] || !providers[0]) {
    throw new Error("Booking configuration is not available")
  }

  return { offering: offerings[0], provider: providers[0] }
}

async function getAvailability(date: string) {
  const today = todayInIndia()
  if (
    !isValidDate(date) ||
    date < today ||
    date > addDays(today, MAX_BOOKING_DAYS)
  ) {
    throw new Error("Please choose a date within the next 45 days.")
  }

  const { offering, provider } = await loadOfferingAndProvider()
  const dayOfWeek = new Date(`${date}T00:00:00Z`).getUTCDay()
  const dayStart = dateTimeInIndia(date, "00:00")
  const dayEnd = dateTimeInIndia(addDays(date, 1), "00:00")

  const [rules, exceptions, appointments] = await Promise.all([
    databaseRequest<AvailabilityRule[]>(
      `availability_rules?provider_id=eq.${provider.id}&day_of_week=eq.${dayOfWeek}&active=eq.true&select=start_time,end_time,slot_interval_minutes,valid_from,valid_until`,
    ),
    databaseRequest<AvailabilityException[]>(
      `availability_exceptions?provider_id=eq.${provider.id}&exception_date=eq.${date}&select=unavailable_all_day,unavailable_start,unavailable_end`,
    ),
    databaseRequest<ExistingAppointment[]>(
      `appointments?provider_id=eq.${provider.id}&status=in.(requested,confirmed)&scheduled_end=gt.${encodeFilter(dayStart.toISOString())}&scheduled_start=lt.${encodeFilter(dayEnd.toISOString())}&select=scheduled_start,scheduled_end`,
    ),
  ])

  if (exceptions.some((exception) => exception.unavailable_all_day)) {
    return { offering, provider, date, slots: [] as string[] }
  }

  const now = new Date()
  const slots: string[] = []

  for (const rule of rules) {
    if (rule.valid_from && date < rule.valid_from) continue
    if (rule.valid_until && date > rule.valid_until) continue

    const opening = timeToMinutes(rule.start_time)
    const closing = timeToMinutes(rule.end_time)

    for (
      let cursor = opening;
      cursor + offering.duration_minutes <= closing;
      cursor += rule.slot_interval_minutes
    ) {
      const slotStart = dateTimeInIndia(date, minutesToTime(cursor))
      const slotEnd = new Date(
        slotStart.getTime() + offering.duration_minutes * 60_000,
      )

      if (slotStart <= now) continue

      const blockedByException = exceptions.some((exception) => {
        if (!exception.unavailable_start || !exception.unavailable_end) {
          return false
        }
        const exceptionStart = dateTimeInIndia(date, exception.unavailable_start)
        const exceptionEnd = dateTimeInIndia(date, exception.unavailable_end)
        return slotStart < exceptionEnd && slotEnd > exceptionStart
      })

      const blockedByAppointment = appointments.some((appointment) => {
        const existingStart = new Date(appointment.scheduled_start)
        const existingEnd = new Date(appointment.scheduled_end)
        return slotStart < existingEnd && slotEnd > existingStart
      })

      if (!blockedByException && !blockedByAppointment) {
        slots.push(slotStart.toISOString())
      }
    }
  }

  return { offering, provider, date, slots }
}

function cleanText(value: unknown, maxLength: number) {
  return typeof value === "string"
    ? value.trim().replace(/\r\n/g, "\n").slice(0, maxLength)
    : ""
}

function cleanEmail(value: unknown) {
  return cleanText(value, 254).toLowerCase()
}

function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;")
}

function paragraph(value: string) {
  return escapeHtml(value).replaceAll("\n", "<br>")
}

async function fingerprintRequest(request: Request) {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
  const ip = forwarded || request.headers.get("x-real-ip") || "unknown"
  const userAgent = request.headers.get("user-agent") || "unknown"
  const bytes = new TextEncoder().encode(
    `${FINGERPRINT_SALT}|${ip}|${userAgent}`,
  )
  const hash = await crypto.subtle.digest("SHA-256", bytes)
  return Array.from(new Uint8Array(hash))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("")
}

async function enforceRateLimit(fingerprint: string) {
  const since = new Date(Date.now() - 60 * 60 * 1000).toISOString()
  const rows = await databaseRequest<Array<{ id: string }>>(
    `leads?request_fingerprint=eq.${fingerprint}&created_at=gte.${encodeFilter(since)}&select=id&limit=${MAX_REQUESTS_PER_HOUR}`,
  )
  if (rows.length >= MAX_REQUESTS_PER_HOUR) throw new Error("RATE_LIMITED")
}

async function recordEmailDelivery(input: {
  leadId: string
  appointmentId: string | null
  audience: "customer" | "client"
  recipient: string
  templateKey: string
  subject: string
  providerMessageId?: string
  error?: string
}) {
  await databaseRequest("email_deliveries", {
    method: "POST",
    headers: { Prefer: "return=minimal" },
    body: JSON.stringify({
      lead_id: input.leadId,
      appointment_id: input.appointmentId,
      audience: input.audience,
      recipient: input.recipient,
      template_key: input.templateKey,
      subject: input.subject,
      provider: "resend",
      provider_message_id: input.providerMessageId ?? null,
      status: input.error ? "failed" : "sent",
      error_message: input.error ?? null,
      sent_at: input.error ? null : new Date().toISOString(),
    }),
  })
}

async function sendEmail(input: {
  leadId: string
  appointmentId: string | null
  audience: "customer" | "client"
  to: string
  replyTo: string
  subject: string
  html: string
  text: string
  templateKey: string
}) {
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: FROM_EMAIL,
        to: [input.to],
        reply_to: input.replyTo,
        subject: input.subject,
        html: input.html,
        text: input.text,
        tags: [
          { name: "audience", value: input.audience },
          { name: "source", value: "website-booking" },
        ],
      }),
    })

    const data = (await response.json()) as {
      id?: string
      message?: string
      error?: { message?: string }
    }

    if (!response.ok || !data.id) {
      throw new Error(
        data.message || data.error?.message || `Resend error ${response.status}`,
      )
    }

    await recordEmailDelivery({
      leadId: input.leadId,
      appointmentId: input.appointmentId,
      audience: input.audience,
      recipient: input.to,
      templateKey: input.templateKey,
      subject: input.subject,
      providerMessageId: data.id,
    })

    return { accepted: true }
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown email error"
    try {
      await recordEmailDelivery({
        leadId: input.leadId,
        appointmentId: input.appointmentId,
        audience: input.audience,
        recipient: input.to,
        templateKey: input.templateKey,
        subject: input.subject,
        error: message.slice(0, 500),
      })
    } catch (recordingError) {
      console.error("Could not record failed email", recordingError)
    }
    return { accepted: false }
  }
}

function buildCustomerEmail(input: {
  name: string
  appointment: string | null
  reference: string
}) {
  const scheduleLine = input.appointment
    ? `We have noted your preferred slot for ${input.appointment}. Dr. Ankita's team will confirm it personally.`
    : "Dr. Ankita's team will review your enquiry personally."
  const subject = input.appointment
    ? "We received your consultation request"
    : "We received your SoulBloom enquiry"

  return {
    subject,
    text: `Hello ${input.name},\n\nThank you for reaching out to SoulBloom. ${scheduleLine}\n\nWe will get back to you within 24 hours. No payment has been taken. Your reference is ${input.reference}.\n\nWarmly,\nSoulBloom by Dr. Ankita`,
    html: `<div style="font-family:Arial,sans-serif;line-height:1.65;color:#28212f;max-width:620px;margin:auto;padding:32px">
      <p style="color:#6f64d9;font-weight:700;letter-spacing:.08em;text-transform:uppercase">SoulBloom</p>
      <h1 style="font-family:Georgia,serif;font-size:30px;line-height:1.2">Thank you, ${escapeHtml(input.name)}.</h1>
      <p>We have received your request. ${escapeHtml(scheduleLine)}</p>
      <div style="background:#f4f0fb;border-radius:14px;padding:18px 20px;margin:24px 0">
        <strong>What happens next</strong>
        <p style="margin-bottom:0">We will get back to you within 24 hours. No payment has been taken at this stage.</p>
      </div>
      <p style="font-size:14px;color:#6f6875">Reference: ${escapeHtml(input.reference)}</p>
      <p>Warmly,<br><strong>SoulBloom by Dr. Ankita</strong></p>
      <p style="font-size:12px;color:#777">This service is not an emergency or crisis service. If you need urgent help, contact your local emergency services.</p>
    </div>`,
  }
}

function buildClientEmail(input: {
  name: string
  email: string
  phone: string
  issueCategory: string
  serviceInterest: string
  message: string
  desiredOutcome: string
  appointment: string | null
  price: string | null
  reference: string
}) {
  const subject = input.appointment
    ? `New consultation request — ${input.name}`
    : `New website enquiry — ${input.name}`
  const appointmentRows = input.appointment
    ? `<tr><td style="padding:8px 0;color:#6f6875">Preferred slot</td><td style="padding:8px 0"><strong>${escapeHtml(input.appointment)}</strong></td></tr>
       <tr><td style="padding:8px 0;color:#6f6875">Consultation fee</td><td style="padding:8px 0">${escapeHtml(input.price ?? "")} — not collected</td></tr>`
    : ""

  return {
    subject,
    text: `New SoulBloom request\n\nReference: ${input.reference}\nName: ${input.name}\nEmail: ${input.email}\nPhone: ${input.phone || "Not provided"}\nArea: ${input.issueCategory || input.serviceInterest || "Not specified"}\nPreferred slot: ${input.appointment || "Not applicable"}\n\nHow can Dr. Ankita help?\n${input.message}\n\nDesired outcome:\n${input.desiredOutcome || "Not provided"}`,
    html: `<div style="font-family:Arial,sans-serif;line-height:1.55;color:#28212f;max-width:680px;margin:auto;padding:32px">
      <p style="color:#6f64d9;font-weight:700;letter-spacing:.08em;text-transform:uppercase">New SoulBloom request</p>
      <h1 style="font-family:Georgia,serif;font-size:30px">${escapeHtml(input.name)}</h1>
      <table style="width:100%;border-collapse:collapse">
        <tr><td style="padding:8px 0;color:#6f6875;width:170px">Reference</td><td style="padding:8px 0">${escapeHtml(input.reference)}</td></tr>
        <tr><td style="padding:8px 0;color:#6f6875">Email</td><td style="padding:8px 0"><a href="mailto:${escapeHtml(input.email)}">${escapeHtml(input.email)}</a></td></tr>
        <tr><td style="padding:8px 0;color:#6f6875">Phone</td><td style="padding:8px 0">${escapeHtml(input.phone || "Not provided")}</td></tr>
        <tr><td style="padding:8px 0;color:#6f6875">Area</td><td style="padding:8px 0">${escapeHtml(input.issueCategory || input.serviceInterest || "Not specified")}</td></tr>
        ${appointmentRows}
      </table>
      <div style="background:#f4f0fb;border-radius:14px;padding:18px 20px;margin:24px 0">
        <strong>How can Dr. Ankita help?</strong>
        <p>${paragraph(input.message)}</p>
        <strong>What would feel helpful?</strong>
        <p style="margin-bottom:0">${paragraph(input.desiredOutcome || "Not provided")}</p>
      </div>
      <p><a href="mailto:${escapeHtml(input.email)}" style="color:#6f64d9;font-weight:700">Reply to ${escapeHtml(input.name)}</a></p>
    </div>`,
  }
}

async function handlePost(request: Request) {
  let payload: BookingPayload
  try {
    payload = (await request.json()) as BookingPayload
  } catch {
    return json(request, { ok: false, error: "Please submit a valid form." }, 400)
  }

  if (cleanText(payload.website, 100)) {
    return json(request, { ok: true, reference: "SB-RECEIVED" }, 202)
  }

  const submissionType = payload.submissionType ?? "online_consultation"
  const name = cleanText(payload.name, 120)
  const email = cleanEmail(payload.email)
  const phone = cleanText(payload.phone, 40)
  const issueCategory = cleanText(payload.issueCategory, 120)
  const serviceInterest = cleanText(payload.serviceInterest, 160)
  const message = cleanText(payload.message, 5000)
  const desiredOutcome = cleanText(payload.desiredOutcome, 2000)
  const timezone = cleanText(payload.timezone, 80) || IST_TIMEZONE
  const sourceUrl = cleanText(payload.sourceUrl, 500)
  const scheduledStart = cleanText(payload.scheduledStart, 80)

  if (name.length < 2) {
    return json(request, { ok: false, error: "Please enter your full name." }, 400)
  }
  if (!isValidEmail(email)) {
    return json(request, { ok: false, error: "Please enter a valid email address." }, 400)
  }
  if (!issueCategory && !serviceInterest) {
    return json(request, { ok: false, error: "Please choose what you need support with." }, 400)
  }
  if (message.length < 10) {
    return json(request, { ok: false, error: "Please share a little more about how we can help." }, 400)
  }
  if (!payload.consent) {
    return json(request, { ok: false, error: "Please confirm your consent before continuing." }, 400)
  }

  const fingerprint = await fingerprintRequest(request)
  try {
    await enforceRateLimit(fingerprint)
  } catch (error) {
    if (error instanceof Error && error.message === "RATE_LIMITED") {
      return json(
        request,
        { ok: false, error: "Too many requests were sent. Please try again in one hour." },
        429,
        { "Retry-After": "3600" },
      )
    }
    throw error
  }

  let availability: Awaited<ReturnType<typeof getAvailability>> | undefined
  let appointmentLabel: string | null = null

  if (submissionType === "online_consultation") {
    if (!scheduledStart || Number.isNaN(new Date(scheduledStart).getTime())) {
      return json(request, { ok: false, error: "Please choose an available time." }, 400)
    }

    const requestedDate = dateFromIsoInIndia(scheduledStart)
    try {
      availability = await getAvailability(requestedDate)
    } catch (error) {
      return json(
        request,
        { ok: false, error: error instanceof Error ? error.message : "That date is unavailable." },
        400,
      )
    }

    const canonicalStart = new Date(scheduledStart).toISOString()
    if (!availability.slots.includes(canonicalStart)) {
      return json(
        request,
        { ok: false, error: "That time is no longer available. Please choose another slot." },
        409,
      )
    }
    appointmentLabel = formatAppointment(canonicalStart)
  }

  const utm = payload.utm && typeof payload.utm === "object"
    ? Object.fromEntries(
        Object.entries(payload.utm)
          .slice(0, 10)
          .map(([key, value]) => [cleanText(key, 50), cleanText(value, 200)]),
      )
    : {}

  let captured: Array<{
    lead_id: string
    appointment_id: string | null
    contact_id: string
  }>

  try {
    captured = await databaseRequest(
      "rpc/capture_website_lead",
      {
        method: "POST",
        body: JSON.stringify({
          p_submission_type: submissionType,
          p_full_name: name,
          p_email: email,
          p_phone: phone,
          p_timezone: timezone,
          p_service_interest: serviceInterest ||
            (submissionType === "online_consultation"
              ? "Online Consultation with Dr. Ankita"
              : ""),
          p_issue_category: issueCategory,
          p_message: message,
          p_desired_outcome: desiredOutcome,
          p_preferred_format: submissionType === "online_consultation" ? "Online" : "",
          p_scheduled_start: scheduledStart
            ? new Date(scheduledStart).toISOString()
            : null,
          p_offering_slug: BOOKING_SLUG,
          p_provider_slug: PROVIDER_SLUG,
          p_source_url: sourceUrl,
          p_utm: utm,
          p_request_fingerprint: fingerprint,
          p_user_agent: request.headers.get("user-agent") ?? "",
          p_marketing_consent: Boolean(payload.marketingConsent),
        }),
      },
    )
  } catch (error) {
    const message = error instanceof Error ? error.message : ""
    if (
      message.includes("appointments_provider_id_tstzrange_excl") ||
      message.includes("conflicting key value violates exclusion constraint")
    ) {
      return json(
        request,
        { ok: false, error: "That time was just requested by someone else. Please choose another slot." },
        409,
      )
    }
    throw error
  }

  const result = captured[0]
  if (!result) throw new Error("Booking was not saved")

  const reference = `SB-${result.lead_id.slice(0, 8).toUpperCase()}`
  const customerEmail = buildCustomerEmail({ name, appointment: appointmentLabel, reference })
  const clientEmail = buildClientEmail({
    name,
    email,
    phone,
    issueCategory,
    serviceInterest,
    message,
    desiredOutcome,
    appointment: appointmentLabel,
    price: availability
      ? formatPrice(availability.offering.price_minor, availability.offering.currency)
      : null,
    reference,
  })

  const [customerDelivery, clientDelivery] = await Promise.all([
    sendEmail({
      leadId: result.lead_id,
      appointmentId: result.appointment_id,
      audience: "customer",
      to: email,
      replyTo: CLIENT_EMAIL,
      subject: customerEmail.subject,
      html: customerEmail.html,
      text: customerEmail.text,
      templateKey: submissionType === "online_consultation"
        ? "booking_acknowledgement"
        : "enquiry_acknowledgement",
    }),
    sendEmail({
      leadId: result.lead_id,
      appointmentId: result.appointment_id,
      audience: "client",
      to: CLIENT_EMAIL,
      replyTo: email,
      subject: clientEmail.subject,
      html: clientEmail.html,
      text: clientEmail.text,
      templateKey: submissionType === "online_consultation"
        ? "new_booking_notification"
        : "new_enquiry_notification",
    }),
  ])

  return json(
    request,
    {
      ok: true,
      reference,
      appointment: appointmentLabel,
      paymentTaken: false,
      emailsAccepted: {
        customer: customerDelivery.accepted,
        client: clientDelivery.accepted,
      },
      message: "Your request has been received. We will get back to you within 24 hours.",
    },
    201,
  )
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: responseHeaders(request) })
  }

  if (!isAllowedOrigin(request)) {
    return json(request, { ok: false, error: "Origin not allowed." }, 403)
  }

  try {
    if (request.method === "GET") {
      const date = new URL(request.url).searchParams.get("date") ?? ""
      const availability = await getAvailability(date)
      return json(request, {
        ok: true,
        date: availability.date,
        timezone: availability.provider.timezone,
        provider: availability.provider.display_name,
        offering: {
          title: availability.offering.title,
          description: availability.offering.description,
          durationMinutes: availability.offering.duration_minutes,
          priceMinor: availability.offering.price_minor,
          currency: availability.offering.currency,
          deliveryMethod: availability.offering.delivery_method,
          paymentRequiredNow: false,
        },
        slots: availability.slots,
      })
    }

    if (request.method === "POST") return await handlePost(request)
    return json(request, { ok: false, error: "Method not allowed." }, 405)
  } catch (error) {
    console.error(error)
    return json(
      request,
      { ok: false, error: "We could not send your request right now. Please try again shortly." },
      500,
    )
  }
})
