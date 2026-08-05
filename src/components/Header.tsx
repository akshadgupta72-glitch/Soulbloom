import { useEffect, useRef, useState } from "react";
import { ArrowRight, Menu, X } from "lucide-react";
import { siteContent, type InterestSetter } from "../content";

export function Header({ onConsult }: { onConsult: InterestSetter }) {
  const [open, setOpen] = useState(false);
  const [solid, setSolid] = useState(false);
  const firstLinkRef = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 18);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  useEffect(() => {
    document.body.classList.toggle("menu-open", open);
    if (open) requestAnimationFrame(() => firstLinkRef.current?.focus());
    return () => document.body.classList.remove("menu-open");
  }, [open]);

  const close = () => setOpen(false);

  return (
    <header className={`site-header ${solid || open ? "is-solid" : ""}`}>
      <div className="shell site-header__inner">
        <a
          className="wordmark wordmark--official"
          href="#top"
          aria-label="Soul Bloom by Dr. Ankita — home"
          onClick={close}
        >
          <img
            className="wordmark__official-image"
            src="/assets/soulbloom-wordmark.png"
            alt=""
            aria-hidden="true"
          />
        </a>

        <nav className="desktop-nav" aria-label="Primary navigation">
          {siteContent.navigation.map((item) => (
            <a key={item.href} href={item.href}>
              {item.label}
            </a>
          ))}
        </nav>

        <button
          className="header-cta"
          type="button"
          onClick={() => onConsult()}
        >
          <span>Book a Consultation</span>
          <ArrowRight aria-hidden="true" size={16} />
        </button>

        <button
          className="menu-toggle"
          type="button"
          aria-expanded={open}
          aria-controls="mobile-menu"
          aria-label={open ? "Close navigation menu" : "Open navigation menu"}
          onClick={() => setOpen((value) => !value)}
        >
          {open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
        </button>
      </div>

      <div
        id="mobile-menu"
        className={`mobile-menu ${open ? "is-open" : ""}`}
      >
        <nav className="shell" aria-label="Mobile navigation">
          {siteContent.navigation.map((item, index) => (
            <a
              key={item.href}
              href={item.href}
              ref={index === 0 ? firstLinkRef : undefined}
              onClick={close}
            >
              <span>{item.label}</span>
              <ArrowRight aria-hidden="true" size={18} />
            </a>
          ))}
          <button
            type="button"
            className="action-button action-button--primary"
            onClick={() => {
              close();
              onConsult();
            }}
          >
            <span>Book a Consultation</span>
            <ArrowRight aria-hidden="true" size={18} />
          </button>
        </nav>
      </div>
    </header>
  );
}
