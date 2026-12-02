"use client";

import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { Check, ChevronDown, Search } from "lucide-react";
import styles from "./select.module.css";

export type SelectOption = { value: string; label: string };
type SelectProps = {
  label: string;
  options: SelectOption[];
  name?: string;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  searchable?: boolean;
  className?: string;
};

export function Select({ label, options, name, value, defaultValue = "", onValueChange, placeholder = "Seçim yap", disabled = false, searchable = options.length > 6, className = "" }: SelectProps) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const popup = useRef<HTMLDivElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const typeahead = useRef({ text: "", time: 0 });
  const [internalValue, setInternalValue] = useState(defaultValue);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const selectedValue = value ?? internalValue;
  const selected = options.find(option => option.value === selectedValue);
  const visible = options.filter(option => option.label.toLocaleLowerCase("tr").includes(query.toLocaleLowerCase("tr")));
  const activeIndex = Math.min(active, Math.max(0, visible.length - 1));

  const position = useCallback(() => {
    if (!trigger.current || !popup.current) return;
    const rect = trigger.current.getBoundingClientRect();
    const width = Math.min(Math.max(rect.width, 190), window.innerWidth - 24);
    const below = window.innerHeight - rect.bottom - 16;
    const above = rect.top - 16;
    const height = Math.min(320, Math.max(below, above));
    const upward = below < 220 && above > below;
    Object.assign(popup.current.style, {
      width: `${width}px`, left: `${Math.max(12, Math.min(rect.left, window.innerWidth - width - 12))}px`,
      top: upward ? "auto" : `${rect.bottom + 6}px`, bottom: upward ? `${window.innerHeight - rect.top + 6}px` : "auto",
      maxHeight: `${Math.max(90, height)}px`,
    });
  }, []);

  const close = useCallback((restoreFocus = false) => {
    popup.current?.hidePopover();
    setOpen(false);
    if (restoreFocus) trigger.current?.focus();
  }, []);

  function show(last = false) {
    if (disabled) return;
    setQuery("");
    const selectedIndex = options.findIndex(option => option.value === selectedValue);
    setActive(last ? options.length - 1 : Math.max(0, selectedIndex));
    popup.current?.showPopover();
    position();
    setOpen(true);
    if (searchable) search.current?.focus(); else popup.current?.querySelector<HTMLElement>("[role=listbox]")?.focus();
  }

  useEffect(() => {
    if (!open) return;
    const panel = popup.current;
    function outside(event: PointerEvent) {
      if (event.target instanceof Node && !root.current?.contains(event.target)) close();
    }
    document.addEventListener("pointerdown", outside, true);
    window.addEventListener("resize", position);
    window.addEventListener("scroll", position, true);
    return () => {
      document.removeEventListener("pointerdown", outside, true);
      window.removeEventListener("resize", position);
      window.removeEventListener("scroll", position, true);
      panel?.hidePopover();
    };
  }, [open, close, position]);

  function choose(option: SelectOption) {
    setInternalValue(option.value);
    onValueChange?.(option.value);
    close(true);
  }

  function move(index: number) {
    const next = Math.max(0, Math.min(index, visible.length - 1));
    setActive(next);
    popup.current?.querySelector(`[data-option-index="${next}"]`)?.scrollIntoView({ block: "nearest" });
  }

  function keyboard(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); close(true); }
    else if (event.key === "ArrowDown") { event.preventDefault(); move((activeIndex + 1) % Math.max(1, visible.length)); }
    else if (event.key === "ArrowUp") { event.preventDefault(); move((activeIndex - 1 + visible.length) % Math.max(1, visible.length)); }
    else if (event.key === "Enter" || (event.key === " " && !searchable)) { event.preventDefault(); if (visible[activeIndex]) choose(visible[activeIndex]); }
    else if (event.key === "Tab") close();
    else if (event.key === "Home" && !searchable) { event.preventDefault(); move(0); }
    else if (event.key === "End" && !searchable) { event.preventDefault(); move(visible.length - 1); }
    else if (!searchable && event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      const now = Date.now();
      typeahead.current = { text: (now - typeahead.current.time < 600 ? typeahead.current.text : "") + event.key.toLocaleLowerCase("tr"), time: now };
      const index = visible.findIndex(option => option.label.toLocaleLowerCase("tr").startsWith(typeahead.current.text));
      if (index >= 0) move(index);
    }
  }

  return <div ref={root} className={`${styles.root} ${className}`}>
    {name && <input type="hidden" name={name} value={selectedValue} disabled={disabled} />}
    <button ref={trigger} type="button" disabled={disabled} className={styles.trigger} aria-label={`${label}: ${selected?.label ?? placeholder}`} aria-haspopup="listbox" aria-expanded={open} aria-controls={`${id}-list`} onClick={() => open ? close() : show()} onKeyDown={event => {
      if (event.key === "ArrowDown" || event.key === "ArrowUp") { event.preventDefault(); show(event.key === "ArrowUp"); }
    }}>
      <span className={selected ? styles.value : styles.placeholder}>{selected?.label ?? placeholder}</span>
      <ChevronDown size={17} className={open ? styles.rotated : ""} aria-hidden="true" />
    </button>
    <div ref={popup} popover="manual" className={styles.dropdown} tabIndex={-1} onKeyDown={keyboard} aria-label={label}>
      {searchable && <div className={styles.search}><Search size={15} aria-hidden="true" /><input ref={search} value={query} onChange={event => { setQuery(event.target.value); setActive(0); }} placeholder="Seçenek ara…" role="combobox" aria-label={`${label} seçeneklerinde ara`} aria-expanded={open} aria-controls={`${id}-list`} aria-activedescendant={visible.length ? `${id}-option-${activeIndex}` : undefined} autoComplete="off" /></div>}
      <div id={`${id}-list`} role="listbox" aria-label={label} tabIndex={searchable ? undefined : -1} className={styles.list} aria-activedescendant={!searchable && visible.length ? `${id}-option-${activeIndex}` : undefined}>
        {visible.map((option, index) => <div key={option.value} id={`${id}-option-${index}`} role="option" aria-selected={option.value === selectedValue} data-option-index={index} className={`${styles.option} ${index === activeIndex ? styles.active : ""} ${option.value === selectedValue ? styles.selected : ""}`} onPointerMove={() => setActive(index)} onMouseDown={event => event.preventDefault()} onClick={() => choose(option)}><span>{option.label}</span>{option.value === selectedValue && <Check size={16} aria-hidden="true" />}</div>)}
        {!visible.length && <p className={styles.empty}>Sonuç bulunamadı.</p>}
      </div>
    </div>
  </div>;
}
