"use client";

import { useEffect, useLayoutEffect, useState, type ReactNode } from "react";
import Link from "next/link";

type FontSize = "small" | "default" | "large";
type Theme = "light" | "sepia" | "dark";
type Spacing = "compact" | "normal" | "relaxed";
type Face = "serif" | "sans";

const fontSizes: FontSize[] = ["small", "default", "large"];
const sizeLabels: Record<FontSize, string> = { small: "90%", default: "100%", large: "115%" };
const themes: { id: Theme; label: string; color: string }[] = [
  { id: "light", label: "Light theme", color: "#FBF8F3" },
  { id: "sepia", label: "Sepia theme", color: "#F4ECD8" },
  { id: "dark", label: "Dark theme", color: "#1A1814" },
];
const spacings: { id: Spacing; label: string }[] = [
  { id: "compact", label: "Compact" },
  { id: "normal", label: "Normal" },
  { id: "relaxed", label: "Relaxed" },
];
const faces: { id: Face; label: string }[] = [
  { id: "serif", label: "Serif" },
  { id: "sans", label: "Sans" },
];

export function readReaderPrefs(read: (key: string) => string | null): {
  fontSize: FontSize;
  theme: Theme;
} {
  const fontSize = read("novels-font-size");
  const theme = read("novels-theme");
  return {
    fontSize: fontSize === "small" || fontSize === "large" ? fontSize : "default",
    theme: theme === "sepia" || theme === "dark" ? theme : "light",
  };
}

export function readReaderLayout(read: (key: string) => string | null): {
  spacing: Spacing;
  face: Face;
} {
  const spacing = read("novels-line-spacing");
  return {
    spacing: spacing === "compact" || spacing === "relaxed" ? spacing : "normal",
    face: read("novels-font-face") === "sans" ? "sans" : "serif",
  };
}

// Runs while the browser parses a full page load, so saved settings apply before
// the first paint instead of flashing the defaults until React hydrates.
export const readerPrefsScript = `(function(){try{var d=document.currentScript.parentElement.dataset;[["theme","novels-theme",["sepia","dark"]],["font","novels-font-size",["small","large"]],["spacing","novels-line-spacing",["compact","relaxed"]],["face","novels-font-face",["sans"]]].forEach(function(p){var v=localStorage.getItem(p[1]);if(p[2].indexOf(v)>-1)d[p[0]]=v})}catch(e){}})()`;

export function stepFontSize(current: FontSize, direction: -1 | 1): FontSize {
  const index = fontSizes.indexOf(current);
  const next = index + direction;
  if (next < 0 || next >= fontSizes.length) return current;
  return fontSizes[next];
}

export function ReaderChrome({
  children,
  novelTitle,
  novelSlug,
  chapterPosition,
  chapterCount,
}: {
  children: ReactNode;
  novelTitle: string;
  novelSlug: string;
  chapterPosition: number;
  chapterCount: number;
}) {
  const [fontSize, setFontSize] = useState<FontSize>("default");
  const [theme, setTheme] = useState<Theme>("light");
  const [spacing, setSpacing] = useState<Spacing>("normal");
  const [face, setFace] = useState<Face>("serif");
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const percent = chapterCount > 0 ? Math.round((chapterPosition / chapterCount) * 100) : 0;

  // In-app navigation does not run the script, so this must also happen before paint.
  useLayoutEffect(() => {
    const read = (key: string) => localStorage.getItem(key);
    const prefs = readReaderPrefs(read);
    const layout = readReaderLayout(read);
    setFontSize(prefs.fontSize);
    setTheme(prefs.theme);
    setSpacing(layout.spacing);
    setFace(layout.face);
  }, []);

  // The button only appears once the reader is a screen or so down the chapter.
  useEffect(() => {
    function check() {
      setScrolled(window.scrollY > window.innerHeight);
    }
    check();
    window.addEventListener("scroll", check, { passive: true });
    return () => window.removeEventListener("scroll", check);
  }, []);

  useEffect(() => {
    if (!open) return;
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [open]);

  function store<T extends string>(key: string, value: T, apply: (value: T) => void) {
    localStorage.setItem(key, value);
    apply(value);
  }

  return (
    <div className="reader" data-font={fontSize} data-theme={theme} data-spacing={spacing} data-face={face} suppressHydrationWarning>
      {/* React never runs a script it renders on the client; text/plain also stops its dev warning. */}
      <script
        type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: readerPrefsScript }}
      />
      <header className="reader-bar">
        <div className="reader-bar-row">
          <Link className="reader-back" href={`/novels/${novelSlug}`}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M15 6l-6 6 6 6" />
            </svg>
            <span className="reader-back-title">{novelTitle}</span>
          </Link>
          <div className="reader-position">
            Chapter {chapterPosition} of {chapterCount}
          </div>
          <button
            type="button"
            className="icon-button"
            aria-label="Reading settings"
            aria-expanded={open}
            onClick={() => setOpen((value) => !value)}
          >
            Aa
          </button>
          <Link className="icon-button" href={`/novels/${novelSlug}`} aria-label="Chapter list">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01" />
            </svg>
          </Link>
        </div>
        {open ? (
          <section className="reader-settings" aria-label="Reading settings">
            <div className="reader-setting">
              <h2>Text size</h2>
              <div className="reader-sizes">
                <button type="button" className="btn2" aria-label="Smaller text" onClick={() => store("novels-font-size", stepFontSize(fontSize, -1), setFontSize)}>
                  A−
                </button>
                <span aria-live="polite">{sizeLabels[fontSize]}</span>
                <button type="button" className="btn2" aria-label="Larger text" onClick={() => store("novels-font-size", stepFontSize(fontSize, 1), setFontSize)}>
                  A+
                </button>
              </div>
            </div>
            <div className="reader-setting">
              <h2>Theme</h2>
              <div className="reader-swatches">
                {themes.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className="swatch"
                    aria-label={item.label}
                    aria-pressed={theme === item.id}
                    style={{ background: item.color }}
                    onClick={() => store("novels-theme", item.id, setTheme)}
                  />
                ))}
              </div>
            </div>
            <div className="reader-setting">
              <h2>Line spacing</h2>
              <div className="segmented">
                {spacings.map((item) => (
                  <button key={item.id} type="button" aria-pressed={spacing === item.id} onClick={() => store("novels-line-spacing", item.id, setSpacing)}>
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="reader-setting">
              <h2>Font</h2>
              <div className="segmented">
                {faces.map((item) => (
                  <button key={item.id} type="button" aria-pressed={face === item.id} onClick={() => store("novels-font-face", item.id, setFace)}>
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          </section>
        ) : null}
        <div
          className="reader-progress"
          role="progressbar"
          aria-valuenow={percent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Book progress"
        >
          <div style={{ width: `${percent}%` }} />
        </div>
      </header>
      <div className="reader-column">
        <div className="chapter-kicker">Chapter {chapterPosition}</div>
        {children}
      </div>
      {scrolled ? (
        <button
          type="button"
          className="to-top"
          aria-label="Back to top"
          onClick={() => window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })}
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M6 15l6-6 6 6" />
          </svg>
        </button>
      ) : null}
    </div>
  );
}
