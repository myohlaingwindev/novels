import type { ReactNode } from "react";

const icons = {
  search: ["M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14z", "M20 20l-4-4"],
  library: ["M4 4h6a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H4zM20 4h-6a3 3 0 0 0-3 3", "M20 4v14h-7"],
  star: ["M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"],
  credit: ["M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z", "M12 8v8M9.5 10.5L12 8"],
  chapter: ["M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"],
  check: ["M5 12l5 5 9-10"],
  warning: ["M12 3l10 18H2z", "M12 10v5M12 18h.01"],
  missing: ["M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z", "M9 9l6 6M15 9l-6 6"],
  offline: ["M2 8.5a15 15 0 0 1 20 0M5 12a10 10 0 0 1 14 0M8.5 15.5a5 5 0 0 1 7 0M12 19h.01M3 3l18 18"],
};

// An empty or failed screen: what happened, and what to do next (the children).
export function StateCard({
  icon,
  title,
  text,
  error = false,
  heading: Heading = "h3",
  children,
}: {
  icon: keyof typeof icons;
  title: string;
  text: ReactNode;
  error?: boolean;
  heading?: "h1" | "h3";
  children?: ReactNode;
}) {
  return (
    <section className={error ? "state-card state-error" : "state-card"}>
      <span className="state-icon" aria-hidden="true">
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          {icons[icon].map((path) => (
            <path key={path} d={path} />
          ))}
        </svg>
      </span>
      <Heading>{title}</Heading>
      <p>{text}</p>
      {children ? <div className="state-actions">{children}</div> : null}
    </section>
  );
}
