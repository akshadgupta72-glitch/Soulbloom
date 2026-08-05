import { useEffect, useRef, useState, type FormEvent } from "react";
import { Check, CheckCircle2, ChevronDown, Circle } from "lucide-react";
import { legalDocuments, siteContent } from "../content";
import { Modal } from "./Modal";
import { ActionButton } from "./ui";

type FormState = {
  name: string;
  contact: string;
  interest: string;
  sessionType: string;
  preferredDate: string;
  preferredTime: string;
  paymentPreference: string;
  message: string;
  consent: boolean;
};

const initialForm: FormState = {
  name: "",
  contact: "",
  interest: "",
  sessionType: "",
  preferredDate: "",
  preferredTime: "",
  paymentPreference: "",
  message: "",
  consent: false,
};

export function Consultation({
  preselectedInterest,
}: {
  preselectedInterest: string;
}) {
  const [form, setForm] = useState<FormState>(initialForm);
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const [submitted, setSubmitted] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);
  const messageRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (preselectedInterest) {
      setForm((current) => ({ ...current, interest: preselectedInterest }));
    }
  }, [preselectedInterest]);

  const update = <Key extends keyof FormState>(key: Key, value: FormState[Key]) => {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
    setSubmitted(false);
  };

  const validate = () => {
    const next: Partial<Record<keyof FormState, string>> = {};
    if (!form.name.trim()) next.name = "Please enter your name.";
    if (!form.contact.trim()) {
      next.contact = "Please enter an email address or phone number.";
    } else if (
      !form.contact.includes("@") &&
      form.contact.replace(/\D/g, "").length < 8
    ) {
      next.contact = "Please enter a valid email address or phone number.";
    }
    if (!form.interest) next.interest = "Please choose an area of interest.";
    if (!form.sessionType)
      next.sessionType = "Please choose a preferred session type.";
    if (!form.message.trim())
      next.message = "Please share a little about what you are looking for.";
    if (!form.consent)
      next.consent = "Please confirm your consent before continuing.";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!validate()) return;
    setSubmitted(true);
  };

  const askQuestion = () => {
    update("interest", "General question");
    requestAnimationFrame(() => messageRef.current?.focus());
  };

  const interests = [
    ...siteContent.services.map((service) => service.title),
    ...siteContent.programs.map((program) => program.title),
    "Workshop enquiry",
    "Media or speaking enquiry",
    "Share a success story",
    "General question",
    "Not sure yet",
  ];

  return (
    <section id="consultation" className="section consultation">
      <div className="shell consultation__grid">
        <div className="consultation__intro">
          <p className="section-label">Begin your journey</p>
          <h2>Your next chapter can begin gently.</h2>
          <p>
            Choose a service and share your preferred format, date and time.
            Availability is confirmed personally before an appointment or payment
            is finalized.
          </p>
          <div className="consultation__assurance">
            <CheckCircle2 aria-hidden="true" size={22} />
            <p>
              <strong>A safe first step</strong>
              No payment is taken here. An online payment link can be requested
              after the appointment is confirmed.
            </p>
          </div>
          <p className="consultation__contact-note">
            Contact details will appear here once confirmed.
          </p>
        </div>

        <form className="enquiry-form" noValidate onSubmit={submit}>
          {submitted ? (
            <div className="form-success" role="status" tabIndex={-1}>
              <span aria-hidden="true">
                <Check size={30} strokeWidth={1.5} />
              </span>
              <p className="section-label">Enquiry ready</p>
              <h3>Thank you.</h3>
              <p>
                Your enquiry has been saved in this browser preview. The booking
                connection is being finalized, and no message has been sent yet.
              </p>
              <ActionButton
                variant="secondary"
                onClick={() => {
                  setSubmitted(false);
                  requestAnimationFrame(() => nameRef.current?.focus());
                }}
              >
                Edit your enquiry
              </ActionButton>
            </div>
          ) : (
            <>
              <div className="enquiry-form__heading">
                <h3>Request an appointment</h3>
                <p>
                  <span aria-hidden="true">*</span> Required fields
                </p>
              </div>

              <div className="field">
                <label htmlFor="name">Name *</label>
                <input
                  ref={nameRef}
                  id="name"
                  name="name"
                  autoComplete="name"
                  value={form.name}
                  onChange={(event) => update("name", event.target.value)}
                  aria-invalid={Boolean(errors.name)}
                  aria-describedby={errors.name ? "name-error" : undefined}
                />
                {errors.name ? (
                  <span id="name-error" className="field-error">
                    {errors.name}
                  </span>
                ) : null}
              </div>

              <div className="field">
                <label htmlFor="contact">Email or phone *</label>
                <input
                  id="contact"
                  name="contact"
                  autoComplete="email"
                  value={form.contact}
                  onChange={(event) => update("contact", event.target.value)}
                  aria-invalid={Boolean(errors.contact)}
                  aria-describedby={errors.contact ? "contact-error" : undefined}
                />
                {errors.contact ? (
                  <span id="contact-error" className="field-error">
                    {errors.contact}
                  </span>
                ) : null}
              </div>

              <div className="field">
                <label htmlFor="interest">Area of interest *</label>
                <div className="select-wrap">
                  <select
                    id="interest"
                    name="interest"
                    value={form.interest}
                    onChange={(event) => update("interest", event.target.value)}
                    aria-invalid={Boolean(errors.interest)}
                    aria-describedby={errors.interest ? "interest-error" : undefined}
                  >
                    <option value="">Choose a starting point</option>
                    {interests.map((interest) => (
                      <option value={interest} key={interest}>
                        {interest}
                      </option>
                    ))}
                  </select>
                  <ChevronDown aria-hidden="true" />
                </div>
                {errors.interest ? (
                  <span id="interest-error" className="field-error">
                    {errors.interest}
                  </span>
                ) : null}
              </div>

              <fieldset
                className="field session-field"
                aria-describedby={
                  errors.sessionType ? "session-type-error" : undefined
                }
              >
                <legend>Preferred session type *</legend>
                <div className="session-options">
                  {["Online", "In-person"].map((option) => (
                    <label key={option}>
                      <input
                        type="radio"
                        name="sessionType"
                        value={option}
                        checked={form.sessionType === option}
                        onChange={(event) =>
                          update("sessionType", event.target.value)
                        }
                      />
                      {form.sessionType === option ? (
                        <CheckCircle2 aria-hidden="true" />
                      ) : (
                        <Circle aria-hidden="true" />
                      )}
                      {option}
                    </label>
                  ))}
                </div>
                {errors.sessionType ? (
                  <span id="session-type-error" className="field-error">
                    {errors.sessionType}
                  </span>
                ) : null}
              </fieldset>

              <div className="booking-preferences">
                <div className="field">
                  <label htmlFor="preferred-date">Preferred date</label>
                  <input
                    id="preferred-date"
                    name="preferredDate"
                    type="date"
                    value={form.preferredDate}
                    onChange={(event) =>
                      update("preferredDate", event.target.value)
                    }
                  />
                </div>

                <div className="field">
                  <label htmlFor="preferred-time">Preferred time</label>
                  <input
                    id="preferred-time"
                    name="preferredTime"
                    type="time"
                    value={form.preferredTime}
                    onChange={(event) =>
                      update("preferredTime", event.target.value)
                    }
                  />
                </div>
              </div>

              <div className="field">
                <label htmlFor="payment-preference">Payment preference</label>
                <div className="select-wrap">
                  <select
                    id="payment-preference"
                    name="paymentPreference"
                    value={form.paymentPreference}
                    onChange={(event) =>
                      update("paymentPreference", event.target.value)
                    }
                  >
                    <option value="">Choose an option</option>
                    <option value="Request an online payment link">
                      Request an online payment link
                    </option>
                    <option value="Discuss after confirmation">
                      Discuss payment after confirmation
                    </option>
                  </select>
                  <ChevronDown aria-hidden="true" />
                </div>
              </div>

              <div className="field">
                <label htmlFor="message">Message *</label>
                <textarea
                  ref={messageRef}
                  id="message"
                  name="message"
                  rows={4}
                  value={form.message}
                  onChange={(event) => update("message", event.target.value)}
                  aria-invalid={Boolean(errors.message)}
                  aria-describedby={errors.message ? "message-error" : undefined}
                />
                {errors.message ? (
                  <span id="message-error" className="field-error">
                    {errors.message}
                  </span>
                ) : null}
              </div>

              <div className="field consent-field">
                <label>
                  <input
                    type="checkbox"
                    checked={form.consent}
                    onChange={(event) => update("consent", event.target.checked)}
                    aria-invalid={Boolean(errors.consent)}
                    aria-describedby={errors.consent ? "consent-error" : undefined}
                  />
                  <span aria-hidden="true">
                    {form.consent ? <Check size={15} /> : null}
                  </span>
                  I consent to SoulBloom using these details to respond to my
                  enquiry. I understand this does not confirm a booking.
                </label>
                {errors.consent ? (
                  <span id="consent-error" className="field-error">
                    {errors.consent}
                  </span>
                ) : null}
              </div>

              <div className="enquiry-form__actions">
                <ActionButton type="submit">Request Appointment</ActionButton>
                <ActionButton variant="secondary" onClick={askQuestion}>
                  Ask a Question
                </ActionButton>
              </div>
            </>
          )}
        </form>
      </div>
    </section>
  );
}

export function Footer() {
  const [legalKey, setLegalKey] = useState<
    keyof typeof legalDocuments | null
  >(null);
  const legalDocument = legalKey ? legalDocuments[legalKey] : null;

  return (
    <>
      <footer className="site-footer">
        <div className="shell">
          <div className="site-footer__top">
            <div>
              <a
                className="wordmark wordmark--official"
                href="#top"
                aria-label="Soul Bloom by Dr. Ankita — home"
              >
                <img
                  className="wordmark__official-image"
                  src="/assets/soulbloom-wordmark.png"
                  alt=""
                  aria-hidden="true"
                />
              </a>
              <p>{siteContent.brand.positioning}</p>
            </div>
            <nav aria-label="Footer navigation">
              {siteContent.footerNavigation.map((item) => (
                <a href={item.href} key={item.href}>
                  {item.label}
                </a>
              ))}
            </nav>
            <div className="site-footer__legal">
              <button type="button" onClick={() => setLegalKey("privacy")}>
                Privacy Policy
              </button>
              <button type="button" onClick={() => setLegalKey("terms")}>
                Website Terms
              </button>
              <button type="button" onClick={() => setLegalKey("cookies")}>
                Cookie Notice
              </button>
              <button type="button" onClick={() => setLegalKey("disclaimer")}>
                Health Disclaimer
              </button>
              <span>© 2026 SoulBloom. All rights reserved.</span>
            </div>
          </div>
          <p className="site-footer__disclaimer">{siteContent.disclaimer}</p>
        </div>
      </footer>

      <Modal
        open={Boolean(legalDocument)}
        onClose={() => setLegalKey(null)}
        eyebrow={
          legalDocument ? `Last updated ${legalDocument.updated}` : undefined
        }
        title={legalDocument?.title ?? "Soul Bloom policy"}
        className="legal-modal"
      >
        {legalDocument ? (
          <div className="legal-document">
            <p className="legal-document__summary">{legalDocument.summary}</p>
            {legalDocument.sections.map((section) => (
              <section key={section.heading}>
                <h3>{section.heading}</h3>
                <p>{section.body}</p>
              </section>
            ))}
          </div>
        ) : null}
      </Modal>
    </>
  );
}
