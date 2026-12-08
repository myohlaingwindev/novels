"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

const SheetContext = createContext<{ open: boolean; setOpen: (open: boolean) => void }>({ open: false, setOpen: () => {} });

// On wide screens the filters sit beside the results. On a phone they become a bottom sheet.
export function DiscoverForm({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", close);
    document.body.classList.add("sheet-lock");
    return () => {
      document.removeEventListener("keydown", close);
      document.body.classList.remove("sheet-lock");
    };
  }, [open]);
  return (
    <SheetContext.Provider value={{ open, setOpen }}>
      <form className={open ? "discover is-sheet-open" : "discover"} method="get" onSubmit={() => setOpen(false)}>
        {children}
      </form>
    </SheetContext.Provider>
  );
}

export function FilterButton({ count }: { count: number }) {
  const { open, setOpen } = useContext(SheetContext);
  return (
    <button className="btn2 filter-button" type="button" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(true)}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M3 5h18l-7 8v6l-4 2v-8z" />
      </svg>
      Filters
      {count > 0 ? <span className="filter-count">{count}</span> : null}
    </button>
  );
}

export function FilterSheet({ children }: { children: ReactNode }) {
  const { open, setOpen } = useContext(SheetContext);
  return (
    <>
      <div className="sheet-backdrop" aria-hidden="true" onClick={() => setOpen(false)} />
      <aside className="filters" aria-label="Filters" role={open ? "dialog" : undefined} aria-modal={open ? true : undefined}>
        <span className="sheet-grip" aria-hidden="true" />
        {children}
        <button className="btn sheet-apply" type="submit">
          Show results
        </button>
      </aside>
    </>
  );
}

export function SheetClose() {
  const { setOpen } = useContext(SheetContext);
  return (
    <button className="ic sheet-close" type="button" aria-label="Close" onClick={() => setOpen(false)}>
      ✕
    </button>
  );
}
