import { useState } from "react";
import {
  Activity,
  BatteryCharging,
  Building2,
  ChevronDown,
  Dumbbell,
  Flower2,
  Heart,
  HeartHandshake,
  Medal,
  MessageCircleMore,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Sprout,
  type LucideIcon,
} from "lucide-react";
import { siteContent, type InterestSetter } from "../content";
import { AccordionPanel, ActionButton, SectionHeading } from "./ui";

const serviceIcons: Record<string, LucideIcon> = {
  activity: Activity,
  dumbbell: Dumbbell,
  heartHandshake: HeartHandshake,
  shieldHeart: ShieldCheck,
  messages: MessageCircleMore,
  sparkles: Sparkles,
  battery: BatteryCharging,
  flower: Flower2,
  building: Building2,
};

const programIcons: Record<string, LucideIcon> = {
  refresh: RefreshCw,
  sprout: Sprout,
  heart: Heart,
  medal: Medal,
  flower: Flower2,
};

export function Services({ onConsult }: { onConsult: InterestSetter }) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  return (
    <section id="services" className="section services">
      <div className="shell">
        <SectionHeading
          label="Ways We Can Support You"
          title="Begin with what you need most."
          body="Explore a starting point below. If you are not sure which service fits, a consultation can help you consider the options."
        />

        <div className="service-grid">
          {siteContent.services.map((service, index) => {
            const Icon = serviceIcons[service.icon];
            const open = openIndex === index;
            const panelId = `service-panel-${index}`;
            return (
              <article
                key={service.title}
                className={`service-card reveal ${open ? "is-open" : ""}`}
              >
                <div className="service-card__topline">
                  <span className="service-card__number">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span className="service-card__modality">{service.modality}</span>
                </div>
                <span className="service-card__icon" aria-hidden="true">
                  <Icon size={26} strokeWidth={1.55} />
                </span>
                <h3>{service.title}</h3>
                <p>{service.description}</p>
                <button
                  className="disclosure-button"
                  type="button"
                  aria-expanded={open}
                  aria-controls={panelId}
                  onClick={() => setOpenIndex(open ? null : index)}
                >
                  <span>{open ? "Close details" : "Learn more"}</span>
                  <ChevronDown aria-hidden="true" size={18} />
                </button>

                <AccordionPanel open={open} id={panelId}>
                  <dl className="service-details">
                    {service.details.map((detail) => (
                      <div key={detail.label}>
                        <dt>{detail.label}</dt>
                        <dd>{detail.value}</dd>
                      </div>
                    ))}
                  </dl>
                  <ActionButton
                    className="w-full"
                    onClick={() => onConsult(service.title)}
                  >
                    Book this service
                  </ActionButton>
                </AccordionPanel>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function Programs({ onConsult }: { onConsult: InterestSetter }) {
  const [openIndex, setOpenIndex] = useState(-1);

  return (
    <section id="programs" className="section programs">
      <div className="shell">
        <SectionHeading
          label="Signature Programs"
          title="Structured journeys for deeper support."
          body="Explore structured support shaped around individual needs, clear goals and a sustainable pace."
        />

        <div className="programs__chooser" aria-label="How to explore the programs">
          <span>Choose one program</span>
          <p>
            Open a card to see who it is for, what it may include and what to
            expect. Only one card opens at a time.
          </p>
        </div>

        <div className="programs__layout">
          <div className="program-list">
            {siteContent.programs.map((program, index) => {
              const Icon = programIcons[program.icon];
              const open = openIndex === index;
              const panelId = `program-panel-${index}`;
              return (
                <article
                  key={program.title}
                  className={`program-row reveal ${open ? "is-open" : ""}`}
                >
                  <button
                    type="button"
                    className="program-row__button"
                    aria-expanded={open}
                    aria-controls={panelId}
                    onClick={() => setOpenIndex(open ? -1 : index)}
                  >
                    <span className="program-row__icon" aria-hidden="true">
                      <Icon size={23} strokeWidth={1.5} />
                    </span>
                    <span className="program-row__title">{program.title}</span>
                    <span className="program-row__meta">
                      <small>Duration</small>
                      {program.duration}
                    </span>
                    <span className="program-row__meta">
                      <small>Format</small>
                      {program.format}
                    </span>
                    <ChevronDown aria-hidden="true" size={19} />
                  </button>
                  <AccordionPanel open={open} id={panelId}>
                    <div className="program-row__overview">
                      {program.tagline ? (
                        <p className="program-row__tagline">
                          {program.tagline}
                        </p>
                      ) : null}
                      <p className="program-row__description">
                        {program.description}
                      </p>
                      <div>
                        <small>Who it’s for</small>
                        <p>{program.whoFor}</p>
                      </div>
                      <div>
                        <small>Benefits</small>
                        <p>{program.benefits}</p>
                      </div>
                      <div>
                        <small>What to expect</small>
                        <p>{program.expectation}</p>
                      </div>
                      {program.includes?.length ? (
                        <div className="program-row__expanded">
                          <div>
                            <small>What the program may include</small>
                            <ul>
                              {program.includes.map((item) => (
                                <li key={item}>{item}</li>
                              ))}
                            </ul>
                          </div>
                          <div className="program-row__philosophy">
                            <small>Our philosophy</small>
                            <p>{program.philosophy}</p>
                            {program.closing ? (
                              <strong>{program.closing}</strong>
                            ) : null}
                          </div>
                        </div>
                      ) : null}
                      <ActionButton
                        variant="quiet"
                        onClick={() => onConsult(program.title)}
                      >
                        Register Interest
                      </ActionButton>
                    </div>
                  </AccordionPanel>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
