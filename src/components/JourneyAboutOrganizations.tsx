import { useState } from "react";
import {
  ArrowRight,
  Award,
  BriefcaseBusiness,
  ChevronDown,
  ExternalLink,
  GraduationCap,
  Quote,
  ShieldCheck,
  Sparkles,
  UserRound,
} from "lucide-react";
import { siteContent, type InterestSetter } from "../content";
import { AccordionPanel, ActionButton, SectionHeading } from "./ui";

export function Journey({ onConsult }: { onConsult: InterestSetter }) {
  return (
    <section className="section journey">
      <div className="shell">
        <SectionHeading
          label="Your Journey"
          title="A gentle beginning, made simple."
          centered
        />
        <ol className="journey__steps">
          {siteContent.journey.map((step, index) => (
            <li key={step.title} className="reveal">
              <span className="journey__number">{String(index + 1).padStart(2, "0")}</span>
              <div>
                <h3>{step.title}</h3>
                <p>{step.description}</p>
              </div>
            </li>
          ))}
        </ol>
        <div className="journey__cta">
          <ActionButton onClick={() => onConsult()}>
            Book a Consultation
          </ActionButton>
        </div>
      </div>
    </section>
  );
}

export function Founder() {
  const [open, setOpen] = useState(false);

  return (
    <section id="about" className="section founder">
      <div className="shell founder__grid">
        <div className="founder__portrait reveal">
          <img
            className="founder__portrait-image"
            src="/assets/dr-ankita-portrait.jpg"
            alt="Dr. Ankita speaking at an event"
            loading="lazy"
          />
          <span className="founder__portrait-orbit" aria-hidden="true">
            <strong>15+</strong>
            years of experience
          </span>
        </div>

        <div className="founder__content">
          <SectionHeading
            label={siteContent.founder.label}
            title={siteContent.founder.heading}
            body={siteContent.founder.intro}
          />
          <dl className="credential-list">
            {siteContent.founder.credentials.map(([label, value], index) => (
              <div key={label}>
                <dt>
                  {index === 0 ? (
                    <Award aria-hidden="true" />
                  ) : index === 1 ? (
                    <UserRound aria-hidden="true" />
                  ) : index === 2 ? (
                    <ShieldCheck aria-hidden="true" />
                  ) : (
                    <Sparkles aria-hidden="true" />
                  )}
                  {label}
                </dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          <button
            type="button"
            className="founder__disclosure"
            aria-expanded={open}
            aria-controls="founder-biography"
            onClick={() => setOpen((value) => !value)}
          >
            <span>Biography, Education & Qualifications</span>
            <ChevronDown aria-hidden="true" size={18} />
          </button>
        </div>

        <AccordionPanel open={open} id="founder-biography">
          <div className="founder__expanded">
            <div className="founder__biography">
              {siteContent.founder.biography.map(([title, value]) => (
                <article key={title}>
                  <Quote aria-hidden="true" size={21} />
                  <h3>{title}</h3>
                  <p>{value}</p>
                </article>
              ))}
            </div>

            <div className="founder__qualifications">
              <div className="founder__qualifications-copy">
                <span className="founder__qualifications-icon" aria-hidden="true">
                  <GraduationCap size={25} strokeWidth={1.5} />
                </span>
                <p className="section-label">Education & Qualifications</p>
                <h3>Professional development across care, coaching and education.</h3>
                <p className="founder__qualifications-note">
                  Selected education, certifications and qualifications — not an
                  exhaustive list.
                </p>
                <ul>
                  {siteContent.founder.qualifications.map((qualification) => (
                    <li key={qualification}>{qualification}</li>
                  ))}
                </ul>
              </div>

              <div className="founder__certificate-gallery">
                <p className="section-label">Selected Certificates</p>
                <div className="founder__certificate-grid">
                  {siteContent.founder.certificates.map((certificate) => (
                    <a
                      className="founder__certificate"
                      href={certificate.document}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`View ${certificate.title} certificate`}
                      key={certificate.title}
                    >
                      <img
                        src={certificate.image}
                        alt={`${certificate.title} certificate awarded to Dr. Ankita`}
                        loading="lazy"
                      />
                      <span className="founder__certificate-copy">
                        <small>Certificate on file</small>
                        <strong>{certificate.title}</strong>
                        <span>
                          {certificate.issuer} · {certificate.date}
                        </span>
                        <span>{certificate.detail}</span>
                      </span>
                      <ExternalLink aria-hidden="true" size={19} />
                    </a>
                  ))}
                </div>
                <p className="founder__certificate-note">
                  Select a certificate to view the supplied document or image.
                  This is a representative gallery, not an exhaustive list.
                </p>
              </div>
            </div>
          </div>
        </AccordionPanel>
      </div>
    </section>
  );
}

export function Organizations({ onConsult }: { onConsult: InterestSetter }) {
  return (
    <section id="organizations" className="section organizations">
      <div className="shell">
        <div className="organizations__panel">
          <div className="organizations__copy">
            <SectionHeading
              label={siteContent.organizations.label}
              title={siteContent.organizations.heading}
              body={siteContent.organizations.body}
            />
            <div className="organizations__actions">
              <ActionButton onClick={() => onConsult("Workshop enquiry")}>
                Plan a Workshop
              </ActionButton>
              <ActionButton
                variant="secondary"
                onClick={() => onConsult("Corporate Wellness Programs")}
              >
                Discuss a Corporate Program
              </ActionButton>
            </div>
          </div>
          <div className="organizations__topics reveal">
            <div className="organizations__topics-heading">
              <BriefcaseBusiness aria-hidden="true" size={24} strokeWidth={1.5} />
              <span>Topics we can shape together</span>
            </div>
            <ul>
              {siteContent.organizations.topics.map((topic) => (
                <li key={topic}>
                  <span>{topic}</span>
                  <ArrowRight aria-hidden="true" size={17} />
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="organizations__formats">
          {siteContent.organizations.formats.map((format, index) => (
            <article key={format.title} className="reveal">
              <span>{String(index + 1).padStart(2, "0")}</span>
              <div>
                <h3>{format.title}</h3>
                <p>{format.description}</p>
                <small>{format.meta}</small>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
