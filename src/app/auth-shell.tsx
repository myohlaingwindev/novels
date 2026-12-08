import type { ReactNode } from "react";
import Link from "next/link";

const copy = {
  login: {
    headline: "Pick up your story right where you left it.",
    lede: "Your library, bookmarks and reading progress follow you on every device.",
  },
  signup: {
    headline: "Read free, one chapter at a time.",
    lede: "Save novels to your library and carry on from your last chapter.",
  },
};

export function AuthShell({ page, children }: { page: keyof typeof copy; children: ReactNode }) {
  return (
    <div className={`auth auth-${page}`}>
      <section className="auth-aside">
        <div className="auth-brand">
          {page === "signup" ? (
            <Link href="/login" className="auth-back" aria-label="Back to sign in">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M15 6l-6 6 6 6" />
              </svg>
            </Link>
          ) : null}
          <Link href="/" className="wordmark">
            Novelle
          </Link>
        </div>
        <div>
          <h2>{copy[page].headline}</h2>
          <p className="auth-lede">{copy[page].lede}</p>
        </div>
        <div className="auth-covers" aria-hidden="true">
          <span style={{ background: "#2F4858" }} />
          <span style={{ background: "#7A3B2E" }} />
          <span style={{ background: "#5B3A6B" }} />
        </div>
      </section>
      <section className="auth-panel">
        <div className="auth-card">{children}</div>
      </section>
    </div>
  );
}
