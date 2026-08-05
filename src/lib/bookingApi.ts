export type AvailabilityResponse = {
  ok: true;
  date: string;
  timezone: string;
  provider: string;
  offering: {
    title: string;
    description: string;
    durationMinutes: number;
    priceMinor: number;
    currency: string;
    deliveryMethod: string;
    paymentRequiredNow: boolean;
  };
  slots: string[];
};

export type BookingRequest = {
  submissionType: "online_consultation";
  name: string;
  email: string;
  phone: string;
  issueCategory: string;
  serviceInterest: string;
  message: string;
  desiredOutcome: string;
  scheduledStart: string;
  timezone: string;
  consent: boolean;
  marketingConsent: boolean;
  website: string;
  sourceUrl: string;
  utm: Record<string, string>;
};

export type BookingResponse = {
  ok: true;
  reference: string;
  appointment: string | null;
  paymentTaken: false;
  emailsAccepted: {
    customer: boolean;
    client: boolean;
  };
  message: string;
};

type ApiError = {
  ok?: false;
  error?: string;
};

const bookingApiUrl =
  import.meta.env.VITE_BOOKING_API_URL ??
  "https://wrcoqirwiywgkduorwns.supabase.co/functions/v1/booking";

async function parseResponse<T>(response: Response): Promise<T> {
  const data = (await response.json().catch(() => ({}))) as T & ApiError;
  if (!response.ok) {
    throw new Error(
      data.error ??
        "We could not complete that request. Please try again shortly.",
    );
  }
  return data;
}

export async function getAvailableSlots(
  date: string,
  signal?: AbortSignal,
) {
  const response = await fetch(
    `${bookingApiUrl}?date=${encodeURIComponent(date)}`,
    {
      method: "GET",
      signal,
      headers: { Accept: "application/json" },
    },
  );
  return parseResponse<AvailabilityResponse>(response);
}

export async function createBooking(payload: BookingRequest) {
  const response = await fetch(bookingApiUrl, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
  return parseResponse<BookingResponse>(response);
}
