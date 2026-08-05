# SoulBloom Landing Page Audit

Audit date: 27 July 2026  
Live page: https://soulbloom-kohl.vercel.app/

## Verdict

The live page is a strong visual interpretation of the brief, but it is not an exact match in either structure or content completeness.

- The hero wording, all nine service names, all five signature-program names, all six workshop topics, the seven planned blog themes, and the main FAQ themes match the supplied requirements closely.
- The page order is different from the supplied structure.
- Founder information, service details, program details, FAQs, contact information, and the booking flow are still placeholders or incomplete.
- Success Stories and Media & Speaking are missing.
- The future product ideas—assessment, mood check-in, progress journal, newsletter, audio library, event calendar, and gift vouchers—are not present.

## Source structure versus live structure

### Structure requested in the images

1. Homepage
2. About Dr. Ankita
3. Services
4. Signature Programs
5. Workshops & Corporate Programs
6. Success Stories
7. Blog
8. Book Online
9. Media & Speaking
10. FAQ
11. Contact
12. Premium features and future differentiators

### Structure currently live

1. Hero
2. SoulBloom Approach
3. Services
4. Signature Programs
5. Your Journey
6. About Dr. Ankita
7. For Teams & Communities
8. SoulBloom Journal
9. FAQ
10. Consultation enquiry
11. Footer

The live page therefore preserves much of the subject matter but reorders it and omits several required sections.

## Requirement comparison

| Requirement | Status | Audit finding |
|---|---|---|
| “Heal. Grow. Bloom.” | Match | Exact wording is used as the H1. |
| “Where Science Meets Holistic Healing.” | Near-exact | Same words, with sentence-case capitalization. |
| SoulBloom introduction | Match in intent | Uses newly written whole-person-support copy. |
| Book a Consultation CTA | Visual match, functional mismatch | CTA works and scrolls to the form, but the form explicitly does not confirm a booking. |
| About Dr. Ankita | Partial | Section exists but appears late and contains owner-supplied placeholders instead of qualifications, experience, journey, founder story, and approach. |
| Nine services | Match | All nine requested service names are present. |
| Who it is for, benefits, expectations, duration and booking | Structural match only | Expandable fields exist, but every field says the details must be confirmed. |
| Five signature programs | Match | All five requested program names are present. |
| Program details | Partial | Duration, format and suitability are placeholders. |
| Six workshop/corporate topics | Match | All six topics are present. |
| Success Stories | Missing | No testimonial section exists. |
| Seven blog topics | Match as taxonomy | All seven topic names appear; only three draft cards are displayed and nothing is published. |
| Book Online workflow | Missing as specified | Visitors cannot select a date/time or pay. The page offers a non-sending enquiry form. |
| Media & Speaking | Missing | Talks, podcasts, events, press and awards are absent. |
| FAQ | Partial | Required themes and additional useful questions are present, but all answers are generic placeholders. |
| Contact methods | Missing | WhatsApp, email, clinic locations, Maps and social links are not supplied. |
| Premium visual feel | Strong partial match | Lavender, ivory, gold, charcoal, typography and motion are strong; professional founder photography is missing. |
| Future differentiators | Missing/deferred | Assessment, check-in, journal, newsletter, audio, calendar and gift wellness are not exposed. This is acceptable only if intentionally deferred from the MVP. |

## Flow steps

1. **Header and hero — healthy**
   - Clear brand promise and strong primary action.
   - Headline hierarchy is excellent.
   - Hero CTA successfully scrolls toward the consultation form.
   - The illustration is polished, but it does not satisfy the requirement for professional photography.

2. **SoulBloom Approach — healthy**
   - Clearly explains the combined science and holistic position.
   - Evidence-informed, whole-person and personalized principles improve credibility.
   - This is a useful addition to the source brief.

3. **Services — structurally healthy, content incomplete**
   - All requested services are present and responsibly labelled as clinical, coaching, complementary, wellness, or organizational.
   - Expand/collapse interaction works.
   - The required detail fields exist but contain no real information.

4. **Signature Programs — structurally healthy, content incomplete**
   - All five program names are present.
   - Accordion presentation is attractive.
   - Duration, format, suitability and program structure are not ready.

5. **Your Journey — healthy addition**
   - The three-step explanation is useful and reduces uncertainty.
   - It was not explicitly required but improves the conversion flow.

6. **Founder section — incomplete**
   - Founder-led positioning is strong.
   - Portrait, qualifications, registrations, years of experience, specialities, journey, founder story and methodology remain placeholders.
   - The section appears later than requested.
   - The header’s “About” link goes to the philosophy section, not the founder section.

7. **Organizations — healthy**
   - All six requested workshop topics are present.
   - “Plan a Workshop” works and preselects “Workshop enquiry” in the consultation form.

8. **Resources — partial**
   - All requested content categories are supported.
   - The three cards are clearly marked as drafts.
   - “View All Resources” gives a status message instead of acting like a dead button.

9. **FAQ — interaction healthy, content incomplete**
   - Accordion interaction and expanded-state communication work.
   - All answers repeat the same placeholder response, so the section does not currently reduce uncertainty.

10. **Consultation form — visually healthy, promise misaligned**
    - Clear fields, modality choice and consent language.
    - The page says “Book a Consultation,” but the form says it does not send data or confirm a booking.
    - Actual contact methods are absent.

11. **Mobile navigation and reflow — healthy with an accessibility risk**
    - No horizontal overflow at 390px.
    - Menu opens and closes correctly.
    - Buttons stack well and remain easy to tap.
    - The page is extremely long on mobile—approximately 16,861px.

## UX and accessibility risks

1. **Misleading conversion wording**
   - “Book a Consultation” implies a completed booking action.
   - Until scheduling is connected, use “Request a Consultation” or “Send an Enquiry.”

2. **Public placeholder content harms trust**
   - “To be supplied,” “To be confirmed,” and “Replace with owner-supplied image” make the live page look unfinished.

3. **Hidden navigation appears to remain in the accessibility tree**
   - Desktop inspection found duplicate navigation links and booking buttons from the mobile navigation.
   - The closed mobile menu should be unmounted or use `hidden`/appropriate `aria-hidden` and remove its controls from the tab order.

4. **Collapsed service content appears exposed semantically**
   - Closed service cards still expose hidden detail labels and controls in the page structure.
   - Collapsed content should be removed from the accessibility tree until expanded.

5. **Program heading semantics are inconsistent**
   - “Mind–Body Reset” is represented as a heading, while other program names are primarily button text.
   - Give all five program cards equivalent heading structure.

6. **Very long mobile experience**
   - The mobile page height is approximately 16,861px.
   - Keep summaries concise and reveal secondary detail only on demand.

## Highest-priority changes

1. Replace or remove every public placeholder before presenting the site as finished.
2. Change “Book a Consultation” to “Request a Consultation” until actual scheduling works.
3. Move the founder section immediately after the approach section and make “About” link to it.
4. Add approved testimonials or deliberately hide Success Stories until genuine material exists.
5. Add Media & Speaking only when real talks, podcasts, events, press or awards exist.
6. Add verified WhatsApp, email, location, Maps and social links.
7. Replace the founder placeholder and ideally the hero illustration with professional brand photography.
8. Write useful service descriptions, program details and FAQ answers using Dr. Ankita’s verified information.
9. Fix hidden-menu and collapsed-panel accessibility behavior.

## Evidence limits

- Screenshots and live browser behavior were reviewed at 1280×720 and 390×844.
- Sampled interactions included the hero booking CTA, a service accordion, an FAQ accordion, the mobile menu, the Resources status message, and the workshop-enquiry preselection.
- The form was not submitted because the audit did not authorize sending data.
- Screenshots alone do not prove full WCAG compliance or performance targets.
