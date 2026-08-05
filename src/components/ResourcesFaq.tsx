import { useState } from "react";
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  ChevronDown,
  Clock3,
} from "lucide-react";
import { siteContent, type InterestSetter } from "../content";
import { AccordionPanel, ActionButton, SectionHeading } from "./ui";
import { Modal } from "./Modal";

export function Resources() {
  const [selectedArticle, setSelectedArticle] = useState<
    (typeof siteContent.resources)[number] | null
  >(null);

  return (
    <section id="resources" className="section resources">
      <div className="shell">
        <div className="resources__heading-row">
          <SectionHeading
            label="Soul Bloom Blog"
            title="Practical guidance for everyday wellbeing."
            body="Choose an article below to read the full guide without leaving the page."
          />
        </div>

        <div className="editorial-grid">
          {siteContent.resources.map((article, index) => (
            <article
              key={article.title}
              className={`article-card article-card--${index + 1} reveal`}
            >
              <button
                type="button"
                className="article-card__button"
                onClick={() => setSelectedArticle(article)}
                aria-label={`Read ${article.title}`}
              >
                <div className="article-card__art">
                  <img
                    src={article.image}
                    alt={article.imageAlt}
                    loading="lazy"
                    width="1456"
                    height="1092"
                  />
                </div>
                <div className="article-card__content">
                  <p>{article.category}</p>
                  <h3>{article.title}</h3>
                  <span>{article.excerpt}</span>
                  <small>
                    {article.readTime}
                    <ArrowRight aria-hidden="true" size={16} />
                  </small>
                </div>
              </button>
            </article>
          ))}
        </div>

        <div className="resource-categories">
          <div className="resource-categories__label">
            <BookOpen aria-hidden="true" size={19} strokeWidth={1.5} />
            Explore by topic
          </div>
          <ul>
            {siteContent.resourceCategories.map((category) => (
              <li key={category}>{category}</li>
            ))}
          </ul>
        </div>
      </div>

      <Modal
        open={Boolean(selectedArticle)}
        onClose={() => setSelectedArticle(null)}
        eyebrow={selectedArticle?.category}
        title={selectedArticle?.title ?? "Soul Bloom article"}
        className="article-modal"
      >
        {selectedArticle ? (
          <article className="article-reader">
            <img
              className="article-reader__hero"
              src={selectedArticle.image}
              alt={selectedArticle.imageAlt}
              width="1456"
              height="1092"
            />
            <div className="article-reader__meta">
              <span>
                <CalendarDays aria-hidden="true" size={16} />
                {selectedArticle.published}
              </span>
              <span>
                <Clock3 aria-hidden="true" size={16} />
                {selectedArticle.readTime}
              </span>
            </div>
            <p className="article-reader__lead">
              {selectedArticle.introduction}
            </p>
            {selectedArticle.sections.map((section) => (
              <section key={section.heading}>
                <h3>{section.heading}</h3>
                {section.paragraphs.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
              </section>
            ))}
            <aside className="article-reader__takeaways">
              <p className="section-label">Gentle takeaways</p>
              <ul>
                {selectedArticle.takeaways.map((takeaway) => (
                  <li key={takeaway}>{takeaway}</li>
                ))}
              </ul>
            </aside>
            <p className="article-reader__disclaimer">
              This article is general education, not individualized medical or
              mental-health advice. Seek appropriate professional support for
              persistent, severe or concerning symptoms.
            </p>
          </article>
        ) : null}
      </Modal>
    </section>
  );
}

export function FAQ({ onConsult }: { onConsult: InterestSetter }) {
  const [openIndex, setOpenIndex] = useState(0);

  return (
    <section id="faq" className="section faq">
      <div className="shell faq__grid">
        <div className="faq__aside">
          <SectionHeading label="FAQ" title="Frequently asked questions." />
          <p>
            If your question is not covered here, a consultation is a gentle
            place to begin.
          </p>
          <ActionButton variant="secondary" onClick={() => onConsult("General question")}>
            Ask a Question
          </ActionButton>
        </div>

        <div className="faq-list">
          {siteContent.faqs.map((faq, index) => {
            const open = openIndex === index;
            const panelId = `faq-panel-${index}`;
            return (
              <article key={faq.question} className={open ? "is-open" : ""}>
                <h3>
                  <button
                    type="button"
                    aria-expanded={open}
                    aria-controls={panelId}
                    onClick={() => setOpenIndex(open ? -1 : index)}
                  >
                    <span>{faq.question}</span>
                    <ChevronDown aria-hidden="true" size={20} />
                  </button>
                </h3>
                <AccordionPanel open={open} id={panelId}>
                  <p>{faq.answer}</p>
                </AccordionPanel>
              </article>
            );
          })}
          <button
            className="faq-list__consult"
            type="button"
            onClick={() => onConsult()}
          >
            <span>Still have questions? Book a consultation.</span>
            <ArrowRight aria-hidden="true" size={18} />
          </button>
        </div>
      </div>
    </section>
  );
}
