"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useTransition, type FormEvent, type MouseEvent, type ReactNode } from "react";

// Filtering, sorting and paging a list load in place, with a spinner, instead of reloading the page.
// It takes over GET forms and links that only change the query of the page you are on.
export function LiveList({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [loading, startLoading] = useTransition();
  const root = useRef<HTMLDivElement>(null);
  const page = `${usePathname()}?${useSearchParams()}`;

  // A reload would redraw the filters from the address. This does the same for fields already on screen.
  useEffect(() => {
    root.current?.querySelectorAll<HTMLFormElement>('form[method="get"]').forEach((form) => form.reset());
  }, [page]);

  function load(url: URL, scroll: boolean) {
    startLoading(() => router.push(url.pathname + url.search + url.hash, { scroll }));
  }

  function onSubmit(event: FormEvent<HTMLDivElement>) {
    const form = event.target as HTMLFormElement;
    if (event.defaultPrevented || form.getAttribute("method") !== "get") return;
    const url = new URL(form.getAttribute("action") ?? "", window.location.href);
    if (url.pathname !== window.location.pathname) return;
    event.preventDefault();
    const submitter = (event.nativeEvent as SubmitEvent).submitter;
    url.search = new URLSearchParams(new FormData(form, submitter) as unknown as Record<string, string>).toString();
    url.hash = window.location.hash;
    load(url, false);
  }

  // Capture, so this runs before the link's own handler, which then leaves the click alone.
  function onClick(event: MouseEvent<HTMLDivElement>) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = (event.target as Element).closest("a[href]") as HTMLAnchorElement | null;
    if (!link || link.target) return;
    const url = new URL(link.href);
    const here = window.location;
    if (url.origin !== here.origin || url.pathname !== here.pathname || url.search === here.search) return;
    event.preventDefault();
    // Tabs and filter chips stay put. Page numbers go back to the top, as before.
    load(url, !link.closest(".tabs, .chips"));
  }

  return (
    <div ref={root} className={loading ? "live is-loading" : "live"} aria-busy={loading} onSubmit={onSubmit} onClickCapture={onClick}>
      {children}
      {loading ? (
        <div className="live-spinner" role="status">
          <span className="sr">Loading</span>
        </div>
      ) : null}
    </div>
  );
}
