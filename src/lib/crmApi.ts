export type CrmStatus =
  | "new"
  | "contacted"
  | "meeting_confirmed"
  | "consulted"
  | "lost";

export type CrmPriority = "low" | "normal" | "high" | "urgent";

export type CrmSession = {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  email: string;
};

export type CrmAppointment = {
  id: string;
  scheduledStart: string;
  scheduledEnd: string;
  status: "requested" | "confirmed" | "completed" | "cancelled" | "no_show";
  paymentStatus: "not_requested" | "pending" | "paid" | "failed" | "refunded";
  amountMinor: number;
  currency: string;
  meetingUrl: string | null;
  meetingProvider: string | null;
  confirmedAt: string | null;
  internalNotes: string | null;
};

export type CrmLead = {
  id: string;
  contactId: string;
  createdAt: string;
  updatedAt: string;
  status: CrmStatus;
  databaseStage: string;
  priority: CrmPriority;
  submissionType: string;
  serviceInterest: string | null;
  issueCategory: string | null;
  message: string;
  desiredOutcome: string | null;
  preferredFormat: string | null;
  source: string;
  sourceUrl: string | null;
  marketingConsent: boolean;
  lastContactedAt: string | null;
  nextFollowUpAt: string | null;
  closedAt: string | null;
  customer: {
    id: string;
    fullName: string;
    email: string;
    phone: string | null;
    timezone: string | null;
    firstSeenAt: string;
    lastSeenAt: string;
  };
  appointment: CrmAppointment | null;
};

export type CrmDashboard = {
  ok: true;
  profile: {
    displayName: string;
    email: string;
    role: string;
  };
  leads: CrmLead[];
  stats: {
    totalLeads: number;
    newLeads: number;
    meetingsConfirmed: number;
    consulted: number;
    totalRevenueMinor: number;
    currency: string;
  };
  revenueSeries: Array<{
    date: string;
    revenueMinor: number;
  }>;
  upcomingMeetings: CrmLead[];
};

export type CrmActivity = {
  id: number;
  activity_type: string;
  actor_label: string | null;
  summary: string;
  metadata: Record<string, unknown>;
  occurred_at: string;
};

export type CrmLeadDetail = {
  ok: true;
  lead: CrmLead;
  activities: CrmActivity[];
  emails: Array<{
    id: string;
    audience: string;
    subject: string;
    status: string;
    sent_at: string | null;
    created_at: string;
  }>;
};

type ApiError = {
  ok?: false;
  error?: string;
};

const projectUrl = "https://wrcoqirwiywgkduorwns.supabase.co";
const crmAuthUrl =
  import.meta.env.VITE_CRM_AUTH_URL ??
  `${projectUrl}/functions/v1/crm-auth`;
const crmApiUrl =
  import.meta.env.VITE_CRM_API_URL ??
  `${projectUrl}/functions/v1/crm`;
const sessionKey = "soulbloom-crm-session";

function parseStoredSession(value: string | null): CrmSession | null {
  if (!value) return null;
  try {
    const parsed = JSON.parse(value) as Partial<CrmSession>;
    if (
      typeof parsed.accessToken !== "string" ||
      typeof parsed.refreshToken !== "string" ||
      typeof parsed.email !== "string"
    ) {
      return null;
    }
    return parsed as CrmSession;
  } catch {
    return null;
  }
}

export function getCrmSession() {
  return parseStoredSession(sessionStorage.getItem(sessionKey));
}

function saveCrmSession(session: CrmSession) {
  sessionStorage.setItem(sessionKey, JSON.stringify(session));
  return session;
}

export function clearCrmSession() {
  sessionStorage.removeItem(sessionKey);
}

async function parseResponse<T>(response: Response): Promise<T> {
  const data = (await response.json().catch(() => ({}))) as T & ApiError;
  if (!response.ok) {
    throw new Error(
      data.error ?? "The CRM could not complete that request. Please try again.",
    );
  }
  return data;
}

export async function signInToCrm(email: string, pin: string) {
  const response = await fetch(crmAuthUrl, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ email, pin }),
  });
  const session = await parseResponse<CrmSession & { ok: true }>(response);
  return saveCrmSession(session);
}

async function refreshCrmSession(session: CrmSession) {
  const response = await fetch(crmAuthUrl, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      mode: "refresh",
      refreshToken: session.refreshToken,
    }),
  });
  const refreshed = await parseResponse<CrmSession & { ok: true }>(response);
  return saveCrmSession(refreshed);
}

async function crmRequest<T>(
  path: string,
  init: RequestInit = {},
  retry = true,
): Promise<T> {
  const session = getCrmSession();
  if (!session) throw new Error("Please sign in to continue.");

  const response = await fetch(`${crmApiUrl}${path}`, {
    ...init,
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${session.accessToken}`,
      ...(init.body ? { "Content-Type": "application/json" } : {}),
      ...(init.headers ?? {}),
    },
  });

  if (response.status === 401 && retry) {
    try {
      await refreshCrmSession(session);
      return await crmRequest<T>(path, init, false);
    } catch (error) {
      clearCrmSession();
      throw error;
    }
  }

  return await parseResponse<T>(response);
}

export function loadCrmDashboard() {
  return crmRequest<CrmDashboard>("?resource=dashboard");
}

export function loadCrmLead(leadId: string) {
  return crmRequest<CrmLeadDetail>(
    `?resource=lead&id=${encodeURIComponent(leadId)}`,
  );
}

export async function runCrmAction(
  action: string,
  leadId: string,
  values: Record<string, unknown> = {},
) {
  return crmRequest<{ ok: true; lead: CrmLead }>("", {
    method: "POST",
    body: JSON.stringify({ action, leadId, ...values }),
  });
}
