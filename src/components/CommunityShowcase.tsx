import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
} from "lucide-react";
import { useEffect, useState } from "react";

const slides = [
  {
    src: "/assets/community/movement-community-session.jpeg",
    alt: "A community movement session with participants exercising together in a studio",
    title: "Movement, learning and shared progress",
    description:
      "Creating welcoming spaces where people can learn, move and build confidence together.",
  },
  {
    src: "/assets/community/wellbeing-community-group.jpeg",
    alt: "Dr. Ankita with a group of participants after a wellbeing session",
    title: "A community built around wellbeing",
    description:
      "Meaningful wellbeing work grows through connection, encouragement and shared experience.",
  },
  {
    src: "/assets/community/pilates-festival-teaching.jpeg",
    alt: "Dr. Ankita teaching beside the FSSA Pilates Festival course banner in New Delhi",
    title: "Teaching at the FSSA Pilates Festival",
    description:
      "Sharing professional knowledge through practical, movement-led education in New Delhi.",
  },
  {
    src: "/assets/community/group-movement-workshop.jpeg",
    alt: "Participants following a guided movement workshop on exercise mats",
    title: "Hands-on movement education",
    description:
      "Guided group sessions turn knowledge into practical skills participants can carry forward.",
  },
  {
    src: "/assets/community/professional-education-panel.jpeg",
    alt: "Dr. Ankita taking part in a professional education and collaboration session",
    title: "Professional education and collaboration",
    description:
      "Contributing to thoughtful conversations that strengthen health and wellbeing practice.",
  },
  {
    src: "/assets/community/dr-ankita-speaking.jpeg",
    alt: "Dr. Ankita speaking at a professional event",
    title: "Speaking, teaching and starting conversations",
    description:
      "Bringing clear, practical health education to professional and community audiences.",
  },
  {
    src: "/assets/community/fssa-certification-community-01.jpg",
    alt: "Dr. Ankita with an FSSA learning community holding their course certificates",
    title: "Celebrating learning milestones",
    description:
      "Recognising the commitment, confidence and practical skills built through professional education.",
  },
  {
    src: "/assets/community/sports-wellness-speaking.jpg",
    alt: "Dr. Ankita speaking from the podium at a sports and wellness event",
    title: "Sharing wellbeing on a wider stage",
    description:
      "Making evidence-led health and movement knowledge accessible through public speaking and events.",
  },
  {
    src: "/assets/community/tinrug-fitness-education-graduates.jpg",
    alt: "A fitness education group displaying certificates at an FSSA learning event",
    title: "Growing the next generation of professionals",
    description:
      "Education becomes meaningful when participants leave ready to apply what they have learned.",
  },
  {
    src: "/assets/community/max-healthcare-community-care.jpg",
    alt: "Dr. Ankita supporting a participant at a women’s health community event",
    title: "Care that meets people where they are",
    description:
      "Community health work creates space for practical support, dignity and human connection.",
  },
  {
    src: "/assets/community/soulbloom-speaking-session.jpg",
    alt: "Dr. Ankita presenting a SoulBloom health education session",
    title: "Practical ideas, thoughtfully explained",
    description:
      "Turning complex health topics into clear conversations people can use in everyday life.",
  },
  {
    src: "/assets/community/womens-fitness-certification.jpg",
    alt: "Women celebrating the completion of a professional fitness education course",
    title: "Women learning and leading together",
    description:
      "Supporting women as they strengthen their knowledge, professional skills and confidence.",
  },
  {
    src: "/assets/community/fitness-event-keynote.jpg",
    alt: "Dr. Ankita delivering a talk at a fitness and sports event",
    title: "Starting important health conversations",
    description:
      "Speaking engagements help bring mental, physical and emotional wellbeing into the same conversation.",
  },
  {
    src: "/assets/community/mental-health-priority-workshop.jpg",
    alt: "A women’s workshop group gathered after a mental health awareness session",
    title: "Making mental health a priority",
    description:
      "Creating supportive spaces where awareness, conversation and practical wellbeing tools can grow.",
  },
  {
    src: "/assets/community/mental-health-talk-fssa.jpg",
    alt: "Dr. Ankita leading an FSSA session about mental health",
    title: "Let’s talk about mental health",
    description:
      "Open, informed discussion helps reduce stigma and gives people a clearer path toward support.",
  },
  {
    src: "/assets/community/professional-event-participation.jpg",
    alt: "Dr. Ankita participating in a professional fitness and wellbeing event",
    title: "Learning through professional exchange",
    description:
      "Listening, contributing and collaborating keeps wellbeing education connected to real communities.",
  },
  {
    src: "/assets/community/fssa-certification-community-02.jpg",
    alt: "An FSSA course community celebrating together with their certificates",
    title: "A shared sense of achievement",
    description:
      "Every certificate represents time invested, skills practised and a community that learned together.",
  },
  {
    src: "/assets/community/womens-fitness-community.jpg",
    alt: "A group of women gathered in a gym after a community fitness session",
    title: "Movement is better with community",
    description:
      "Welcoming group environments can make movement feel more confident, consistent and enjoyable.",
  },
  {
    src: "/assets/community/movement-community-training.jpg",
    alt: "A mixed group of participants gathered after a movement training session",
    title: "Building confidence through practice",
    description:
      "Shared training gives people room to learn, ask questions and progress at their own pace.",
  },
  {
    src: "/assets/community/womens-movement-workshop.jpg",
    alt: "A women’s movement workshop group gathered in a studio",
    title: "Stronger through shared experience",
    description:
      "Group workshops combine guided practice with the encouragement of learning alongside others.",
  },
  {
    src: "/assets/community/fitness-community-selfie.jpg",
    alt: "Participants smiling together during a community fitness session",
    title: "The people behind every session",
    description:
      "Warmth, trust and shared effort are at the heart of every lasting wellbeing community.",
  },
  {
    src: "/assets/community/pilates-community-training.jpg",
    alt: "A Pilates training group with rings and exercise balls after a practical session",
    title: "Hands-on Pilates education",
    description:
      "Practical sessions help participants understand movement by experiencing, observing and applying it.",
  },
  {
    src: "/assets/community/professional-fitness-education-group.jpg",
    alt: "A professional fitness education group gathered after a learning session",
    title: "Connected by a commitment to learning",
    description:
      "Professional communities grow when knowledge is shared generously and put into practice together.",
  },
] as const;

export function CommunityShowcase() {
  const [current, setCurrent] = useState(0);
  const [userPaused, setUserPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(() =>
    window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );

  const paused = userPaused || reducedMotion;

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updatePreference = () => setReducedMotion(mediaQuery.matches);

    updatePreference();
    mediaQuery.addEventListener("change", updatePreference);
    return () => mediaQuery.removeEventListener("change", updatePreference);
  }, []);

  const showPrevious = () => {
    setCurrent((value) => (value - 1 + slides.length) % slides.length);
  };

  const showNext = () => {
    setCurrent((value) => (value + 1) % slides.length);
  };

  const slide = slides[current];

  return (
    <section
      id="community"
      className="section community-showcase reveal"
      aria-roledescription="carousel"
      aria-label="SoulBloom community and work"
    >
      <div className="shell">
        <div className="community-showcase__heading">
          <div className="section-heading">
            <p className="section-label">Our Community &amp; Work</p>
            <h2>Wellbeing grows when we grow together.</h2>
          </div>
          <p>
            A glimpse into SoulBloom’s workshops, professional education,
            movement sessions and the communities Dr. Ankita has supported.
          </p>
        </div>

        <div className="community-showcase__stage">
          <div
            className={`community-showcase__progress ${
              paused ? "is-paused" : ""
            }`}
            aria-label="Choose a community story"
          >
            {slides.map((item, index) => (
              <button
                type="button"
                className={
                  index < current
                    ? "is-complete"
                    : index === current
                      ? "is-current"
                      : ""
                }
                onClick={() => setCurrent(index)}
                aria-label={`Show story ${index + 1}: ${item.title}`}
                aria-pressed={index === current}
                key={item.src}
              >
                <span
                  onAnimationEnd={
                    index === current && !paused ? showNext : undefined
                  }
                />
              </button>
            ))}
          </div>

          <figure className="community-showcase__media">
            {slides.map((item, index) => (
              <div
                className={`community-slide ${
                  index === current ? "is-active" : ""
                }`}
                aria-hidden={index !== current}
                key={item.src}
              >
                <img
                  className="community-slide__backdrop"
                  src={item.src}
                  alt=""
                  aria-hidden="true"
                  loading={index === 0 ? "eager" : "lazy"}
                  decoding="async"
                />
                <img
                  className="community-slide__image"
                  src={item.src}
                  alt={index === current ? item.alt : ""}
                  loading={index === 0 ? "eager" : "lazy"}
                  decoding="async"
                />
              </div>
            ))}
          </figure>

          <div className="community-showcase__story">
            <div className="community-showcase__count" aria-hidden="true">
              <span>{String(current + 1).padStart(2, "0")}</span>
              <i />
              <span>{String(slides.length).padStart(2, "0")}</span>
            </div>

            <div className="community-showcase__copy">
              <p className="section-label">Community in action</p>
              <h3>{slide.title}</h3>
              <p>{slide.description}</p>
            </div>

            <div className="community-showcase__controls">
              <div className="community-showcase__arrows">
                <button
                  type="button"
                  onClick={showPrevious}
                  aria-label="Show previous community photograph"
                >
                  <ChevronLeft aria-hidden="true" size={20} />
                </button>
                <button
                  type="button"
                  onClick={() => setUserPaused((value) => !value)}
                  aria-label={
                    userPaused
                      ? "Resume community slideshow"
                      : "Pause community slideshow"
                  }
                  aria-pressed={userPaused}
                >
                  {userPaused ? (
                    <Play aria-hidden="true" size={18} />
                  ) : (
                    <Pause aria-hidden="true" size={18} />
                  )}
                </button>
                <button
                  type="button"
                  onClick={showNext}
                  aria-label="Show next community photograph"
                >
                  <ChevronRight aria-hidden="true" size={20} />
                </button>
              </div>

              <span className="community-showcase__auto-note">
                {reducedMotion
                  ? "Manual story controls"
                  : userPaused
                    ? "Story paused"
                    : "Next story in 4 seconds"}
              </span>
            </div>
          </div>
        </div>

        <p className="sr-only" aria-live="polite" aria-atomic="true">
          Photograph {current + 1} of {slides.length}: {slide.title}.{" "}
          {slide.description}
        </p>
      </div>
    </section>
  );
}
