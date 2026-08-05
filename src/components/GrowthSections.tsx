import {
  ArrowRight,
  CalendarDays,
  HeartHandshake,
  Mic2,
  Quote,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { siteContent, type InterestSetter } from "../content";
import { ActionButton, SectionHeading } from "./ui";

export function WomensHealthPrograms({
  onConsult,
}: {
  onConsult: InterestSetter;
}) {
  return (
    <section id="womens-health" className="section womens-health">
      <div className="shell">
        <div className="womens-health__intro">
          <SectionHeading
            label={siteContent.womensHealth.label}
            title={siteContent.womensHealth.heading}
            body={siteContent.womensHealth.intro}
          />
          <aside className="womens-health__philosophy reveal">
            <Sparkles aria-hidden="true" size={24} strokeWidth={1.5} />
            <p>{siteContent.womensHealth.philosophy}</p>
          </aside>
        </div>

        <div className="womens-health__expertise">
          <div className="womens-health__expertise-heading">
            <p className="section-label">Our Areas of Expertise</p>
            <h3>Care that evolves with every season of life.</h3>
          </div>
          <ul>
            {siteContent.womensHealth.expertise.map((area, index) => (
              <li key={area} className="reveal">
                <span>{String(index + 1).padStart(2, "0")}</span>
                {area}
              </li>
            ))}
          </ul>
        </div>

        <div className="womens-health__principles">
          <article className="reveal">
            <span aria-hidden="true">
              <HeartHandshake size={24} strokeWidth={1.5} />
            </span>
            <p className="section-label">Our Holistic Approach</p>
            <h3>Personalized, practical and built for lasting change.</h3>
            <p>{siteContent.womensHealth.approach}</p>
          </article>
          <article className="reveal">
            <span aria-hidden="true">
              <ShieldCheck size={24} strokeWidth={1.5} />
            </span>
            <p className="section-label">Designed For</p>
            <h3>A supportive space for women across life stages.</h3>
            <p>{siteContent.womensHealth.designedFor}</p>
          </article>
          <article className="reveal">
            <span aria-hidden="true">
              <Sparkles size={24} strokeWidth={1.5} />
            </span>
            <p className="section-label">Our Commitment</p>
            <h3>Strength, confidence and vitality—not symptoms alone.</h3>
            <p>{siteContent.womensHealth.commitment}</p>
          </article>
        </div>

        <div className="womens-health__cta">
          <p>
            Because when a woman blooms, her family, her community and the world
            around her bloom with her.
          </p>
          <ActionButton onClick={() => onConsult("Women’s Wellness Program")}>
            Explore Women’s Wellness
          </ActionButton>
        </div>
      </div>
    </section>
  );
}

export function SuccessStories({
  onConsult,
}: {
  onConsult: InterestSetter;
}) {
  return (
    <section id="stories" className="section stories">
      <div className="shell">
        <div className="stories__heading">
          <SectionHeading
            label={siteContent.stories.label}
            title={siteContent.stories.heading}
            body={siteContent.stories.body}
          />
          <ActionButton onClick={() => onConsult("Share a success story")}>
            Share Your Experience
          </ActionButton>
        </div>

        <div className="stories__cards">
          {siteContent.stories.examples.map((example) => (
            <article className="story-card reveal" key={example.title}>
              <div className="story-card__topline">
                <Quote aria-hidden="true" size={25} strokeWidth={1.35} />
                <span>{example.category}</span>
              </div>
              <h3>{example.title}</h3>
              <p>{example.quote}</p>
              <small>Fictional scenario - not a client review</small>
            </article>
          ))}
        </div>

        <div className="stories__standards">
          <p>{siteContent.stories.note}</p>
          <span>
            <ShieldCheck aria-hidden="true" size={18} />
            Approved stories only
          </span>
          <span>
            <HeartHandshake aria-hidden="true" size={18} />
            Consent and dignity protected
          </span>
        </div>
      </div>
    </section>
  );
}

export function MediaSpeaking({
  onConsult,
}: {
  onConsult: InterestSetter;
}) {
  return (
    <section id="media" className="section media-speaking">
      <div className="shell media-speaking__panel">
        <div className="media-speaking__copy">
          <SectionHeading
            label={siteContent.media.label}
            title={siteContent.media.heading}
            body={siteContent.media.body}
          />
          <ActionButton onClick={() => onConsult("Media or speaking enquiry")}>
            Invite Dr. Ankita
          </ActionButton>
        </div>

        <div className="media-speaking__formats reveal">
          <span className="media-speaking__icon" aria-hidden="true">
            <Mic2 size={28} strokeWidth={1.45} />
          </span>
          <ul>
            {siteContent.media.formats.map((format) => (
              <li key={format}>
                <span>{format}</span>
                {format === "Events" ? (
                  <CalendarDays aria-hidden="true" size={18} />
                ) : (
                  <ArrowRight aria-hidden="true" size={18} />
                )}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
