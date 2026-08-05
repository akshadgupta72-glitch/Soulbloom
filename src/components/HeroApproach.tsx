import { Heart, HeartHandshake, Sprout } from "lucide-react";
import { siteContent, type InterestSetter } from "../content";
import { ActionButton, SectionHeading } from "./ui";

const trustIcons = [Heart, HeartHandshake, Sprout];

export function Hero({ onConsult }: { onConsult: InterestSetter }) {
  return (
    <section id="top" className="hero" aria-labelledby="hero-title">
      <div className="shell hero__grid">
        <div className="hero__copy reveal">
          <p className="hero__eyebrow">{siteContent.hero.eyebrow}</p>
          <h1 id="hero-title">{siteContent.brand.promise}</h1>
          <p className="hero__subhead">{siteContent.brand.positioning}</p>
          <p className="hero__body">{siteContent.hero.body}</p>
          <div className="hero__actions">
            <ActionButton onClick={() => onConsult()}>
              Book a Consultation
            </ActionButton>
            <ActionButton
              variant="secondary"
              onClick={() =>
                document
                  .getElementById("services")
                  ?.scrollIntoView({ behavior: "smooth" })
              }
            >
              Explore How We Can Help
            </ActionButton>
          </div>
          <ul className="hero__trust" aria-label="SoulBloom care principles">
            {siteContent.hero.trust.map((item, index) => {
              const Icon = trustIcons[index];
              return (
                <li key={item}>
                  <span aria-hidden="true">
                    <Icon size={15} strokeWidth={1.7} />
                  </span>
                  {item}
                </li>
              );
            })}
          </ul>
        </div>

        <div className="hero__art reveal" aria-label="Illustration of mind-body integration">
          <span className="hero__orbit hero__orbit--one" aria-hidden="true" />
          <span className="hero__orbit hero__orbit--two" aria-hidden="true" />
          <img
            src="/assets/soulbloom-mind-body-transparent.png"
            alt="Abstract editorial illustration of a person moving along a winding path within a calm profile, surrounded by growing leaves"
            width="1024"
            height="1536"
            fetchPriority="high"
          />
        </div>
      </div>
    </section>
  );
}

export function Approach() {
  return (
    <section id="approach" className="section approach">
      <div className="shell approach__panel reveal">
        <SectionHeading
          label={siteContent.approach.label}
          title={siteContent.approach.heading}
          body={siteContent.approach.body}
        />
        <div className="approach__principles">
          {siteContent.approach.principles.map((principle, index) => (
            <article key={principle.title}>
              <span className="principle-number">0{index + 1}</span>
              <h3>{principle.title}</h3>
              <p>{principle.description}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
