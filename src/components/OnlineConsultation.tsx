import {
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronLeft,
  Clock3,
  CreditCard,
  LoaderCircle,
  MailCheck,
  ShieldCheck,
  Video,
} from "lucide-react";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";
import {
  createBooking,
  getAvailableSlots,
  type AvailabilityResponse,
  type BookingResponse,
} from "../lib/bookingApi";

type BookingForm = {
  name: string;
  email: string;
  phone: string;
  issueCategory: string;
  message: string;
  desiredOutcome: string;
  preferredDate: string;
  selectedSlot: string;
  consent: boolean;
  marketingConsent: boolean;
  website: string;
};

type FieldErrors = Partial<Record<keyof BookingForm, string>>;

const initialForm: BookingForm = {
  name: "",
  email: "",
  phone: "",
  issueCategory: "",
  message: "",
  desiredOutcome: "",
  preferredDate: "",
  selectedSlot: "",
  consent: false,
  marketingConsent: false,
  website: "",
};

const issueCategories = [
  "Pain, injury or rehabilitation",
  "Stress or burnout",
  "Emotional wellbeing",
  "Women’s health",
  "Mind & Body Reset",
  "Sports & orthopaedic recovery",
  "Not sure yet",
];

function dateInputValue(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function addDays(date: Date, days: number) {
  const value = new Date(date);
  value.setDate(value.getDate() + days);
  return value;
}

function formatSlot(slot: string) {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(slot));
}

function formatDateChoice(date: Date) {
  return {
    weekday: new Intl.DateTimeFormat("en-IN", { weekday: "short" }).format(date),
    date: new Intl.DateTimeFormat("en-IN", {
      day: "numeric",
      month: "short",
    }).format(date),
  };
}

function formatSelectedAppointment(slot: string) {
  const value = new Date(slot);
  if (Number.isNaN(value.getTime())) return "Please choose an available time";
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    weekday: "long",
    day: "numeric",
    month: "long",
    hour: "numeric",
    minute: "2-digit",
  }).format(value);
}

function collectUtmParameters() {
  const search = new URLSearchParams(window.location.search);
  return Object.fromEntries(
    [
      "utm_source",
      "utm_medium",
      "utm_campaign",
      "utm_term",
      "utm_content",
    ]
      .map((key) => [key, search.get(key) ?? ""] as const)
      .filter(([, value]) => value),
  );
}

export function OnlineConsultation({
  preselectedInterest,
}: {
  preselectedInterest: string;
}) {
  const [step, setStep] = useState(1);
  const [form, setForm] = useState<BookingForm>(initialForm);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [availability, setAvailability] =
    useState<AvailabilityResponse | null>(null);
  const [availabilityState, setAvailabilityState] = useState<
    "idle" | "loading" | "ready" | "error"
  >("idle");
  const [availabilityError, setAvailabilityError] = useState("");
  const [submitState, setSubmitState] = useState<
    "idle" | "submitting" | "success" | "error"
  >("idle");
  const [submitError, setSubmitError] = useState("");
  const [result, setResult] = useState<BookingResponse | null>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  const today = useMemo(() => new Date(), []);
  const dateChoices = useMemo(
    () =>
      Array.from({ length: 14 }, (_, index) => addDays(today, index + 1))
        .filter((date) => date.getDay() !== 0)
        .slice(0, 8)
        .map((date) => ({
          value: dateInputValue(date),
          ...formatDateChoice(date),
        })),
    [today],
  );

  useEffect(() => {
    if (!preselectedInterest) return;
    setForm((current) => ({
      ...current,
      issueCategory:
        issueCategories.find((category) =>
          preselectedInterest
            .toLowerCase()
            .includes(category.split(" ")[0].toLowerCase()),
        ) ?? current.issueCategory,
      message:
        current.message ||
        `I’m interested in ${preselectedInterest} and would like to understand the right next step.`,
    }));
  }, [preselectedInterest]);

  useEffect(() => {
    if (!form.preferredDate || step !== 2) return;

    const controller = new AbortController();
    setAvailabilityState("loading");
    setAvailabilityError("");
    setAvailability(null);
    setForm((current) => ({ ...current, selectedSlot: "" }));

    getAvailableSlots(form.preferredDate, controller.signal)
      .then((data) => {
        setAvailability(data);
        setAvailabilityState("ready");
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setAvailabilityError(
          error instanceof Error
            ? error.message
            : "Availability could not be loaded.",
        );
        setAvailabilityState("error");
      });

    return () => controller.abort();
  }, [form.preferredDate, step]);

  const update = <Key extends keyof BookingForm>(
    key: Key,
    value: BookingForm[Key],
  ) => {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
    setSubmitError("");
  };

  const validateDetails = () => {
    const next: FieldErrors = {};
    if (form.name.trim().length < 2) next.name = "Please enter your full name.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      next.email = "Please enter a valid email address.";
    }
    if (!form.issueCategory) {
      next.issueCategory = "Please choose the area you need support with.";
    }
    if (form.message.trim().length < 10) {
      next.message = "Please share a little more about what you are navigating.";
    }
    if (!form.consent) {
      next.consent = "Please confirm your consent before continuing.";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const continueFromDetails = () => {
    if (!validateDetails()) return;
    setStep(2);
    requestAnimationFrame(() => headingRef.current?.focus());
  };

  const continueFromSchedule = () => {
    const next: FieldErrors = {};
    if (!form.preferredDate) next.preferredDate = "Please choose a date.";
    if (!form.selectedSlot) next.selectedSlot = "Please choose an available time.";
    setErrors(next);
    if (Object.keys(next).length > 0) return;
    setStep(3);
    requestAnimationFrame(() => headingRef.current?.focus());
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!validateDetails() || !form.selectedSlot) return;

    setSubmitState("submitting");
    setSubmitError("");

    try {
      const response = await createBooking({
        submissionType: "online_consultation",
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        issueCategory: form.issueCategory,
        serviceInterest: "Online Consultation with Dr. Ankita",
        message: form.message.trim(),
        desiredOutcome: form.desiredOutcome.trim(),
        scheduledStart: form.selectedSlot,
        timezone:
          Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Kolkata",
        consent: form.consent,
        marketingConsent: form.marketingConsent,
        website: form.website,
        sourceUrl: window.location.href,
        utm: collectUtmParameters(),
      });
      setResult(response);
      setSubmitState("success");
      requestAnimationFrame(() => headingRef.current?.focus());
    } catch (error) {
      setSubmitState("error");
      setSubmitError(
        error instanceof Error
          ? error.message
          : "We could not send your request. Please try again.",
      );
      if (
        error instanceof Error &&
        error.message.toLowerCase().includes("time")
      ) {
        setStep(2);
        setForm((current) => ({ ...current, selectedSlot: "" }));
      }
    }
  };

  const reset = () => {
    setForm(initialForm);
    setErrors({});
    setAvailability(null);
    setAvailabilityState("idle");
    setResult(null);
    setSubmitState("idle");
    setStep(1);
    requestAnimationFrame(() => headingRef.current?.focus());
  };

  return (
    <section
      ref={sectionRef}
      id="consultation"
      className="section online-booking"
    >
      <div className="shell online-booking__grid">
        <aside className="booking-summary">
          <p className="section-label">Book online</p>
          <h2>A focused first conversation with Dr. Ankita.</h2>
          <p className="booking-summary__intro">
            Share what you are navigating, choose a preferred time, and receive
            a clear next step from SoulBloom.
          </p>

          <div className="booking-summary__price">
            <span>Consultation fee</span>
            <strong>₹1,500</strong>
            <small>for 30 minutes</small>
          </div>

          <ul className="booking-summary__facts">
            <li>
              <Video aria-hidden="true" size={19} />
              Online consultation
            </li>
            <li>
              <Clock3 aria-hidden="true" size={19} />
              30 focused minutes
            </li>
            <li>
              <MailCheck aria-hidden="true" size={19} />
              Response within 24 hours
            </li>
            <li>
              <ShieldCheck aria-hidden="true" size={19} />
              Your details stay private
            </li>
          </ul>

          <div className="booking-summary__payment">
            <CreditCard aria-hidden="true" size={20} />
            <div>
              <strong>No payment today</strong>
              <p>
                Razorpay checkout will be added once activated. Your preferred
                time is requested now and confirmed personally. A secure video
                meeting link will be sent after confirmation.
              </p>
            </div>
          </div>
        </aside>

        <div className="booking-panel">
          {submitState === "success" && result ? (
            <div className="booking-success" role="status">
              <span className="booking-success__icon" aria-hidden="true">
                <CheckCircle2 size={36} strokeWidth={1.6} />
              </span>
              <p className="section-label">Request received</p>
              <h3 ref={headingRef} tabIndex={-1}>
                You’ve taken the first step.
              </h3>
              <p>
                We sent a confirmation to <strong>{form.email}</strong>. Dr.
                Ankita’s team will review your request and respond within 24
                hours.
              </p>
              <div className="booking-success__details">
                <span>Preferred time</span>
                <strong>{result.appointment}</strong>
                <span>Reference</span>
                <strong>{result.reference}</strong>
                <span>Payment</span>
                <strong>Not taken</strong>
              </div>
              {!result.emailsAccepted.customer ? (
                <p className="booking-notice">
                  Your request is safely saved, but the email is delayed. Keep
                  your reference above.
                </p>
              ) : null}
              <button
                className="booking-button booking-button--secondary"
                type="button"
                onClick={reset}
              >
                Make another request
              </button>
            </div>
          ) : (
            <form noValidate onSubmit={submit}>
              <div className="booking-progress" aria-label="Booking progress">
                {[
                  ["1", "About you"],
                  ["2", "Choose time"],
                  ["3", "Review"],
                ].map(([number, label], index) => {
                  const itemStep = index + 1;
                  return (
                    <div
                      className={
                        itemStep === step
                          ? "is-current"
                          : itemStep < step
                            ? "is-complete"
                            : ""
                      }
                      key={number}
                    >
                      <span aria-hidden="true">
                        {itemStep < step ? <Check size={14} /> : number}
                      </span>
                      <small>{label}</small>
                    </div>
                  );
                })}
              </div>

              {step === 1 ? (
                <div className="booking-step">
                  <div className="booking-step__heading">
                    <p>Step 1 of 3</p>
                    <h3 ref={headingRef} tabIndex={-1}>
                      Tell us how we can help.
                    </h3>
                    <span>
                      A few thoughtful details help Dr. Ankita prepare for your
                      first conversation.
                    </span>
                  </div>

                  <div className="booking-field-grid">
                    <div className="field">
                      <label htmlFor="booking-name">Full name *</label>
                      <input
                        id="booking-name"
                        autoComplete="name"
                        value={form.name}
                        onChange={(event) => update("name", event.target.value)}
                        aria-invalid={Boolean(errors.name)}
                      />
                      {errors.name ? (
                        <span className="field-error">{errors.name}</span>
                      ) : null}
                    </div>
                    <div className="field">
                      <label htmlFor="booking-email">Email *</label>
                      <input
                        id="booking-email"
                        type="email"
                        autoComplete="email"
                        value={form.email}
                        onChange={(event) => update("email", event.target.value)}
                        aria-invalid={Boolean(errors.email)}
                      />
                      {errors.email ? (
                        <span className="field-error">{errors.email}</span>
                      ) : null}
                    </div>
                  </div>

                  <div className="field">
                    <label htmlFor="booking-phone">Phone number</label>
                    <input
                      id="booking-phone"
                      type="tel"
                      autoComplete="tel"
                      value={form.phone}
                      onChange={(event) => update("phone", event.target.value)}
                      placeholder="+91"
                    />
                  </div>

                  <div className="field">
                    <label htmlFor="booking-category">
                      What would you like support with? *
                    </label>
                    <select
                      id="booking-category"
                      value={form.issueCategory}
                      onChange={(event) =>
                        update("issueCategory", event.target.value)
                      }
                      aria-invalid={Boolean(errors.issueCategory)}
                    >
                      <option value="">Choose the closest option</option>
                      {issueCategories.map((category) => (
                        <option value={category} key={category}>
                          {category}
                        </option>
                      ))}
                    </select>
                    {errors.issueCategory ? (
                      <span className="field-error">
                        {errors.issueCategory}
                      </span>
                    ) : null}
                  </div>

                  <div className="field">
                    <label htmlFor="booking-message">
                      What are you currently navigating? *
                    </label>
                    <textarea
                      id="booking-message"
                      rows={5}
                      value={form.message}
                      onChange={(event) =>
                        update("message", event.target.value)
                      }
                      placeholder="Share only what feels comfortable. Please do not use this form for emergencies."
                      aria-invalid={Boolean(errors.message)}
                    />
                    {errors.message ? (
                      <span className="field-error">{errors.message}</span>
                    ) : null}
                  </div>

                  <div className="field">
                    <label htmlFor="booking-outcome">
                      What would feel like a helpful next step?
                    </label>
                    <textarea
                      id="booking-outcome"
                      rows={3}
                      value={form.desiredOutcome}
                      onChange={(event) =>
                        update("desiredOutcome", event.target.value)
                      }
                    />
                  </div>

                  <div className="field consent-field">
                    <label>
                      <input
                        type="checkbox"
                        checked={form.consent}
                        onChange={(event) =>
                          update("consent", event.target.checked)
                        }
                        aria-invalid={Boolean(errors.consent)}
                      />
                      <span aria-hidden="true">
                        {form.consent ? <Check size={15} /> : null}
                      </span>
                      I consent to SoulBloom using these details to respond to my
                      request. I understand this is not an emergency service and
                      does not yet confirm an appointment.
                    </label>
                    {errors.consent ? (
                      <span className="field-error">{errors.consent}</span>
                    ) : null}
                  </div>

                  <div className="booking-honeypot" aria-hidden="true">
                    <label htmlFor="booking-website">Website</label>
                    <input
                      id="booking-website"
                      tabIndex={-1}
                      autoComplete="off"
                      value={form.website}
                      onChange={(event) =>
                        update("website", event.target.value)
                      }
                    />
                  </div>

                  <button
                    className="booking-button"
                    type="button"
                    onClick={continueFromDetails}
                  >
                    Continue to schedule
                    <CalendarDays aria-hidden="true" size={18} />
                  </button>
                </div>
              ) : null}

              {step === 2 ? (
                <div className="booking-step">
                  <div className="booking-step__heading">
                    <p>Step 2 of 3</p>
                    <h3 ref={headingRef} tabIndex={-1}>
                      Choose a preferred time.
                    </h3>
                    <span>
                      Times are shown in India Standard Time. Your choice is held
                      as a request until Dr. Ankita’s team confirms it.
                    </span>
                  </div>

                  <fieldset className="booking-dates">
                    <legend>Preferred date *</legend>
                    <div className="booking-dates__grid">
                      {dateChoices.map((choice) => (
                        <button
                          className={
                            form.preferredDate === choice.value
                              ? "is-selected"
                              : ""
                          }
                          type="button"
                          onClick={() =>
                            update("preferredDate", choice.value)
                          }
                          aria-pressed={form.preferredDate === choice.value}
                          key={choice.value}
                        >
                          <span>{choice.weekday}</span>
                          <strong>{choice.date}</strong>
                        </button>
                      ))}
                    </div>
                    {errors.preferredDate ? (
                      <span className="field-error">
                        {errors.preferredDate}
                      </span>
                    ) : null}
                  </fieldset>

                  <div className="booking-slots" aria-live="polite">
                    {!form.preferredDate ? (
                      <div className="booking-slots__empty">
                        <CalendarDays aria-hidden="true" size={26} />
                        <p>Choose a date to see available times.</p>
                      </div>
                    ) : null}
                    {availabilityState === "loading" ? (
                      <div className="booking-slots__empty">
                        <LoaderCircle
                          className="is-spinning"
                          aria-hidden="true"
                          size={26}
                        />
                        <p>Checking Dr. Ankita’s schedule…</p>
                      </div>
                    ) : null}
                    {availabilityState === "error" ? (
                      <div className="booking-slots__empty is-error">
                        <p>{availabilityError}</p>
                      </div>
                    ) : null}
                    {availabilityState === "ready" &&
                    availability?.slots.length === 0 ? (
                      <div className="booking-slots__empty">
                        <p>
                          No times are available on this date. Please choose
                          another day.
                        </p>
                      </div>
                    ) : null}
                    {availability?.slots.length ? (
                      <fieldset>
                        <legend>Available times *</legend>
                        <div className="booking-slots__grid">
                          {availability.slots.map((slot) => (
                            <button
                              className={
                                form.selectedSlot === slot ? "is-selected" : ""
                              }
                              type="button"
                              onClick={() => update("selectedSlot", slot)}
                              aria-pressed={form.selectedSlot === slot}
                              key={slot}
                            >
                              <Clock3 aria-hidden="true" size={16} />
                              {formatSlot(slot)}
                            </button>
                          ))}
                        </div>
                      </fieldset>
                    ) : null}
                    {errors.selectedSlot ? (
                      <span className="field-error">
                        {errors.selectedSlot}
                      </span>
                    ) : null}
                  </div>

                  <div className="booking-step__actions">
                    <button
                      className="booking-button booking-button--back"
                      type="button"
                      onClick={() => setStep(1)}
                    >
                      <ChevronLeft aria-hidden="true" size={17} />
                      Back
                    </button>
                    <button
                      className="booking-button"
                      type="button"
                      onClick={continueFromSchedule}
                    >
                      Review request
                      <CheckCircle2 aria-hidden="true" size={18} />
                    </button>
                  </div>
                </div>
              ) : null}

              {step === 3 ? (
                <div className="booking-step">
                  <div className="booking-step__heading">
                    <p>Step 3 of 3</p>
                    <h3 ref={headingRef} tabIndex={-1}>
                      Review your request.
                    </h3>
                    <span>
                      Nothing is charged now. We will email you immediately and
                      confirm the appointment within 24 hours.
                    </span>
                  </div>

                  <dl className="booking-review">
                    <div>
                      <dt>Name</dt>
                      <dd>{form.name}</dd>
                    </div>
                    <div>
                      <dt>Email</dt>
                      <dd>{form.email}</dd>
                    </div>
                    <div>
                      <dt>Support area</dt>
                      <dd>{form.issueCategory}</dd>
                    </div>
                    <div>
                      <dt>Preferred time</dt>
                      <dd>{formatSelectedAppointment(form.selectedSlot)} IST</dd>
                    </div>
                    <div>
                      <dt>Consultation</dt>
                      <dd>30 minutes · Online · ₹1,500</dd>
                    </div>
                    <div>
                      <dt>Payment today</dt>
                      <dd>₹0 — Razorpay to be connected later</dd>
                    </div>
                    <div>
                      <dt>Meeting link</dt>
                      <dd>Sent after confirmation · video provider to be connected</dd>
                    </div>
                  </dl>

                  <div className="booking-payment-preview">
                    <CreditCard aria-hidden="true" size={22} />
                    <div>
                      <strong>Future payment step</strong>
                      <p>
                        Once Razorpay is connected, secure payment will appear
                        here after the appointment is confirmed. The same
                        workflow is ready for a future Zoom or other secure video
                        meeting link.
                      </p>
                    </div>
                    <span>Coming soon</span>
                  </div>

                  <label className="booking-marketing">
                    <input
                      type="checkbox"
                      checked={form.marketingConsent}
                      onChange={(event) =>
                        update("marketingConsent", event.target.checked)
                      }
                    />
                    Send me occasional SoulBloom wellbeing updates. Optional.
                  </label>

                  {submitError ? (
                    <div className="booking-submit-error" role="alert">
                      {submitError}
                    </div>
                  ) : null}

                  <div className="booking-step__actions">
                    <button
                      className="booking-button booking-button--back"
                      type="button"
                      onClick={() => setStep(2)}
                      disabled={submitState === "submitting"}
                    >
                      <ChevronLeft aria-hidden="true" size={17} />
                      Back
                    </button>
                    <button
                      className="booking-button"
                      type="submit"
                      disabled={submitState === "submitting"}
                    >
                      {submitState === "submitting" ? (
                        <>
                          Sending request
                          <LoaderCircle
                            className="is-spinning"
                            aria-hidden="true"
                            size={18}
                          />
                        </>
                      ) : (
                        <>
                          Request consultation
                          <CheckCircle2 aria-hidden="true" size={18} />
                        </>
                      )}
                    </button>
                  </div>
                </div>
              ) : null}
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
