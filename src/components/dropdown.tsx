"use client";

import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { flushSync } from "react-dom";

export type DropdownOption = { value: string; label: string };

// Used instead of <select>, because a browser draws a select's open menu itself. It follows the
// same rules: `name` posts the value with its form, and a form reset brings back the default.
export function Dropdown({
  id,
  name,
  options,
  value,
  defaultValue,
  onChange,
  submitOnChange = false,
  disabled = false,
}: {
  id: string;
  name?: string;
  options: DropdownOption[];
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  submitOnChange?: boolean;
  disabled?: boolean;
}) {
  const initial = defaultValue ?? options[0]?.value ?? "";
  const [own, setOwn] = useState(initial);
  const [lastInitial, setLastInitial] = useState(initial);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLUListElement>(null);
  const typed = useRef({ text: "", at: 0 });
  if (initial !== lastInitial) {
    setLastInitial(initial);
    setOwn(initial);
  }
  const current = value ?? own;
  const selected = Math.max(0, options.findIndex((option) => option.value === current));

  useEffect(() => {
    const form = trigger.current?.form;
    if (!form) return;
    const reset = () => setOwn(initial);
    form.addEventListener("reset", reset);
    return () => form.removeEventListener("reset", reset);
  }, [initial]);

  useEffect(() => {
    if (!open) return;
    const closeOnOutside = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", closeOnOutside);
    return () => document.removeEventListener("pointerdown", closeOnOutside);
  }, [open]);

  // Opens upwards when the menu would not fit below and there is more room above.
  useLayoutEffect(() => {
    const list = menu.current;
    const button = trigger.current;
    if (!open || !list || !button) return;
    const box = button.getBoundingClientRect();
    const below = window.innerHeight - box.bottom;
    list.classList.toggle("is-above", below < list.offsetHeight + 8 && box.top > below);
  }, [open]);

  useEffect(() => {
    if (open) menu.current?.children[active]?.scrollIntoView({ block: "nearest" });
  }, [open, active]);

  function show(index = selected) {
    setActive(index);
    setOpen(true);
  }

  function choose(index: number) {
    const next = options[index];
    setOpen(false);
    if (!next || next.value === current) return;
    // The hidden input must hold the new value before the form is submitted.
    flushSync(() => setOwn(next.value));
    onChange?.(next.value);
    if (submitOnChange) trigger.current?.form?.requestSubmit();
  }

  function search(key: string) {
    const now = Date.now();
    const text = (now - typed.current.at < 600 ? typed.current.text : "") + key.toLowerCase();
    typed.current = { text, at: now };
    const found = options.findIndex((option) => option.label.toLowerCase().startsWith(text));
    if (found < 0) return;
    if (open) setActive(found);
    else show(found);
  }

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    const last = options.length - 1;
    if (event.key === "Escape") {
      if (!open) return;
      // Only the menu closes, not a sheet or dialog around it.
      event.preventDefault();
      event.nativeEvent.stopImmediatePropagation();
      setOpen(false);
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!open) show();
      else setActive(Math.min(last, Math.max(0, active + (event.key === "ArrowDown" ? 1 : -1))));
    } else if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      show(event.key === "Home" ? 0 : last);
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (open) choose(active);
      else show();
    } else if (event.key === "Tab") {
      setOpen(false);
    } else if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      search(event.key);
    }
  }

  return (
    <div className="dropdown" ref={root}>
      {name ? <input type="hidden" name={name} value={current} disabled={disabled} /> : null}
      <button
        ref={trigger}
        id={id}
        type="button"
        className="select-in"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${id}-menu`}
        aria-activedescendant={open ? `${id}-option-${active}` : undefined}
        disabled={disabled}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={onKeyDown}
        onBlur={() => setOpen(false)}
      >
        {/* Every label takes the same cell, so the button is as wide as the longest one. */}
        <span className="dropdown-value">
          {options.map((option, index) => (
            <span key={option.value} className={index === selected ? undefined : "is-off"}>
              {option.label}
            </span>
          ))}
        </span>
      </button>
      <ul ref={menu} id={`${id}-menu`} className="dropdown-menu" role="listbox" hidden={!open}>
        {options.map((option, index) => (
          <li
            key={option.value}
            id={`${id}-option-${index}`}
            role="option"
            aria-selected={index === selected}
            className={index === active ? "is-active" : undefined}
            // Keeps focus on the button, so the menu does not close before the click lands.
            onMouseDown={(event) => event.preventDefault()}
            onMouseMove={() => setActive(index)}
            onClick={() => choose(index)}
          >
            {option.label}
          </li>
        ))}
      </ul>
    </div>
  );
}
