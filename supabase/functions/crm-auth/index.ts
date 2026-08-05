import "@supabase/functions-js/edge-runtime.d.ts"

type Json = Record<string, unknown>

type AuthTokenResponse = {
  access_token: string
  refresh_token: string
  expires_in: number
  token_type: string
  user?: {
    id: string
    email?: string
  }
}

const SUPABASE_URL = requireEnv("SUPABASE_URL")
const SUPABASE_ANON_KEY = requireEnv("SUPABASE_ANON_KEY")
const SUPABASE_SERVICE_ROLE_KEY = requireEnv("SUPABASE_SERVICE_ROLE_KEY")
const CRM_ADMIN_EMAIL = (
  Deno.env.get("CRM_ADMIN_EMAIL") ?? "soulbloom02@gmail.com"
).toLowerCase()
const CRM_PIN = requireEnv("CRM_PIN")
const CRM_AUTH_PASSWORD = requireEnv("CRM_AUTH_PASSWORD")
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
    "Access-Control-Allow-Methods": "POST, OPTIONS",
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

function safeEqual(left: string, right: string) {
  if (left.length !== right.length) return false
  let mismatch = 0
  for (let index = 0; index < left.length; index += 1) {
    mismatch |= left.charCodeAt(index) ^ right.charCodeAt(index)
  }
  return mismatch === 0
}

async function fingerprintRequest(request: Request) {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
  const ip = forwarded || request.headers.get("x-real-ip") || "unknown"
  const userAgent = request.headers.get("user-agent") || "unknown"
  const bytes = new TextEncoder().encode(
    `${FINGERPRINT_SALT}|crm|${ip}|${userAgent}`,
  )
  const hash = await crypto.subtle.digest("SHA-256", bytes)
  return Array.from(new Uint8Array(hash))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("")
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
    throw new Error(`Database request failed (${response.status})`)
  }

  const text = await response.text()
  return text ? JSON.parse(text) as T : undefined as T
}

async function recordAttempt(
  email: string,
  fingerprint: string,
  success: boolean,
) {
  await databaseRequest("crm_login_attempts", {
    method: "POST",
    headers: { Prefer: "return=minimal" },
    body: JSON.stringify({ email, fingerprint, success }),
  })
}

async function exchangePassword() {
  const response = await fetch(
    `${SUPABASE_URL}/auth/v1/token?grant_type=password`,
    {
      method: "POST",
      headers: {
        apikey: SUPABASE_ANON_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: CRM_ADMIN_EMAIL,
        password: CRM_AUTH_PASSWORD,
      }),
    },
  )

  if (!response.ok) {
    throw new Error("The staff account could not be authenticated.")
  }

  return await response.json() as AuthTokenResponse
}

async function exchangeRefreshToken(refreshToken: string) {
  const response = await fetch(
    `${SUPABASE_URL}/auth/v1/token?grant_type=refresh_token`,
    {
      method: "POST",
      headers: {
        apikey: SUPABASE_ANON_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ refresh_token: refreshToken }),
    },
  )

  if (!response.ok) {
    throw new Error("Your CRM session has expired. Please sign in again.")
  }

  return await response.json() as AuthTokenResponse
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: responseHeaders(request) })
  }

  if (request.method !== "POST") {
    return json(request, { ok: false, error: "Method not allowed." }, 405)
  }

  if (!isAllowedOrigin(request)) {
    return json(request, { ok: false, error: "Origin not allowed." }, 403)
  }

  try {
    const payload = await request.json().catch(() => ({})) as {
      mode?: string
      email?: string
      pin?: string
      refreshToken?: string
    }

    if (payload.mode === "refresh") {
      const refreshToken = String(payload.refreshToken ?? "").trim()
      if (!refreshToken) {
        return json(
          request,
          { ok: false, error: "Please sign in again." },
          401,
        )
      }

      const session = await exchangeRefreshToken(refreshToken)
      if (session.user?.email?.toLowerCase() !== CRM_ADMIN_EMAIL) {
        return json(request, { ok: false, error: "Access denied." }, 403)
      }

      return json(request, {
        ok: true,
        accessToken: session.access_token,
        refreshToken: session.refresh_token,
        expiresIn: session.expires_in,
        email: CRM_ADMIN_EMAIL,
      })
    }

    const email = String(payload.email ?? "").trim().toLowerCase()
    const pin = String(payload.pin ?? "").replace(/\D/g, "").slice(0, 4)
    const fingerprint = await fingerprintRequest(request)
    const since = new Date(Date.now() - 15 * 60_000).toISOString()
    const recentFailures = await databaseRequest<Array<{ id: number }>>(
      `crm_login_attempts?fingerprint=eq.${encodeURIComponent(fingerprint)}&success=eq.false&attempted_at=gte.${encodeURIComponent(since)}&select=id&limit=5`,
    )

    if (recentFailures.length >= 5) {
      return json(
        request,
        {
          ok: false,
          error: "Too many attempts. Please wait 15 minutes and try again.",
        },
        429,
      )
    }

    const credentialsMatch =
      safeEqual(email, CRM_ADMIN_EMAIL) &&
      /^\d{4}$/.test(pin) &&
      safeEqual(pin, CRM_PIN)

    if (!credentialsMatch) {
      await recordAttempt(email || "unknown", fingerprint, false)
      return json(
        request,
        { ok: false, error: "The email or PIN is incorrect." },
        401,
      )
    }

    const session = await exchangePassword()
    await recordAttempt(email, fingerprint, true)

    if (session.user?.id) {
      await databaseRequest(
        `crm_staff_profiles?user_id=eq.${encodeURIComponent(session.user.id)}`,
        {
          method: "PATCH",
          headers: { Prefer: "return=minimal" },
          body: JSON.stringify({ last_login_at: new Date().toISOString() }),
        },
      )
    }

    return json(request, {
      ok: true,
      accessToken: session.access_token,
      refreshToken: session.refresh_token,
      expiresIn: session.expires_in,
      email: CRM_ADMIN_EMAIL,
    })
  } catch (error) {
    console.error("CRM auth error", error)
    return json(
      request,
      {
        ok: false,
        error:
          error instanceof Error
            ? error.message
            : "Sign-in is temporarily unavailable.",
      },
      500,
    )
  }
})
