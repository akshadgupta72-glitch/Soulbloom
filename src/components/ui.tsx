import type { ButtonHTMLAttributes, ReactNode } from "react";
import { ArrowRight } from "lucide-react";

type ButtonProps = {
  children: ReactNode;
  variant?: "primary" | "secondary" | "quiet";
  className?: string;
  onClick?: () => void;
  type?: ButtonHTMLAttributes<HTMLButtonElement>["type"];
  ariaLabel?: string;
};

export function ActionButton({
  children,
  variant = "primary",
  className = "",
  onClick,
  type = "button",
  ariaLabel,
}: ButtonProps) {
  return (
    <button
      type={type}
      onClick={onClick}
      aria-label={ariaLabel}
      className={`action-button action-button--${variant} ${className}`}
    >
      <span>{children}</span>
      <ArrowRight aria-hidden="true" size={17} strokeWidth={1.8} />
    </button>
  );
}

export function SectionHeading({
  label,
  title,
  body,
  centered = false,
}: {
  label?: string;
  title: string;
  body?: string;
  centered?: boolean;
}) {
  return (
    <div className={`section-heading ${centered ? "section-heading--centered" : ""}`}>
      {label ? <p className="section-label">{label}</p> : null}
      <h2>{title}</h2>
      {body ? <p className="section-intro">{body}</p> : null}
    </div>
  );
}

export function AccordionPanel({
  open,
  children,
  id,
}: {
  open: boolean;
  children: ReactNode;
  id?: string;
}) {
  return (
    <div
      id={id}
      className={`accordion-panel ${open ? "is-open" : ""}`}
      aria-hidden={!open}
      inert={!open}
    >
      <div>
        <div className="accordion-panel__inner">{children}</div>
      </div>
    </div>
  );
}
