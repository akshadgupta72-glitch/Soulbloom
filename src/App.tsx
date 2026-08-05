import { lazy, Suspense, useEffect, useState } from "react";
import { Header } from "./components/Header";
import { Approach, Hero } from "./components/HeroApproach";
import { Programs, Services } from "./components/ServicesPrograms";
import {
  Founder,
  Journey,
  Organizations,
} from "./components/JourneyAboutOrganizations";
import { FAQ, Resources } from "./components/ResourcesFaq";
import { Footer } from "./components/ConsultationFooter";
import { OnlineConsultation } from "./components/OnlineConsultation";
import { CommunityShowcase } from "./components/CommunityShowcase";
import {
  MediaSpeaking,
  SuccessStories,
  WomensHealthPrograms,
} from "./components/GrowthSections";

const CrmApp = lazy(() =>
  import("./components/crm/CrmApp").then((module) => ({
    default: module.CrmApp,
  })),
);

function MarketingSite() {
  const [interest, setInterest] = useState("");

  useEffect(() => {
    const reveals = Array.from(document.querySelectorAll<HTMLElement>(".reveal"));
    const markVisible = (element: HTMLElement) => {
      element.dataset.revealed = "true";
      element.classList.add("is-visible");
    };

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      reveals.forEach(markVisible);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            markVisible(entry.target as HTMLElement);
            observer.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
    );
    reveals.forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, []);

  const consult = (nextInterest = "") => {
    setInterest(nextInterest);
    requestAnimationFrame(() => {
      document.getElementById("consultation")?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    });
  };

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to main content
      </a>
      <Header onConsult={consult} />
      <main id="main">
        <Hero onConsult={consult} />
        <Approach />
        <Journey onConsult={consult} />
        <Services onConsult={consult} />
        <Programs onConsult={consult} />
        <WomensHealthPrograms onConsult={consult} />
        <Founder />
        <Organizations onConsult={consult} />
        <CommunityShowcase />
        <SuccessStories onConsult={consult} />
        <Resources />
        <MediaSpeaking onConsult={consult} />
        <FAQ onConsult={consult} />
        <OnlineConsultation preselectedInterest={interest} />
      </main>
      <Footer />
    </>
  );
}

function App() {
  if (window.location.pathname.startsWith("/crm")) {
    return (
      <Suspense
        fallback={
          <main className="crm-app-loading">
            <span aria-hidden="true" />
            <p>Opening the SoulBloom CRM…</p>
          </main>
        }
      >
        <CrmApp />
      </Suspense>
    );
  }

  return <MarketingSite />;
}

export default App;
