"use client";
import type { KeyboardEvent } from "react";
import { cn } from "../lib/utils";

interface TabOption<T extends string> {
  value: T;
  label: string;
}

interface SlidingTabsProps<T extends string> {
  id: string;
  label: string;
  value: T;
  options: readonly TabOption<T>[];
  onChange: (value: T) => void;
  className?: string;
}

/** Equal-width tabs keep the active indicator on the compositor and support roving focus. */
export function SlidingTabs<T extends string>(
  {
    id,
    label,
    value,
    options,
    onChange,
    className,
  }: SlidingTabsProps<T>,
) {
  const selected = Math.max(0, options.findIndex(option => option.value === value));

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let next: number;

    if (event.key === "ArrowRight")
      next = (index + 1) % options.length;
    else if (event.key === "ArrowLeft")
      next = (index - 1 + options.length) % options.length;
    else if (event.key === "Home")
      next = 0;
    else if (event.key === "End")
      next = options.length - 1;
    else
      return;

    event.preventDefault();
    onChange(options[next].value);
    const buttons = event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>("[role=\"tab\"]");
    buttons?.[next]?.focus();
  }

  return (
    <div
      role="tablist"
      aria-label={label}
      className={cn("relative grid rounded-lg border border-border bg-bg-base p-1", className)}
      style={{
        gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))`,
      }}>
      <span
        aria-hidden="true"
        className="kmq-tab-indicator pointer-events-none absolute inset-y-1 left-1 rounded-md bg-bg-elevated"
        style={{
          width: `calc((100% - 8px) / ${options.length})`,
          transform: `translate3d(${selected * 100}%,0,0)`,
        }} />
      {options.map((option, index) => (<button
        type="button"
        role="tab"
        id={`${id}-${option.value}`}
        aria-controls={`${id}-panel`}
        aria-selected={value === option.value}
        tabIndex={value === option.value ? 0 : -1}
        key={option.value}
        onClick={() => onChange(option.value)}
        onKeyDown={event => onKeyDown(event, index)}
        className={cn(
          "relative rounded-md px-3 py-2 text-xs outline-none focus-visible:ring-2 focus-visible:ring-accent-primary",
          value === option.value ? "text-accent-primary" : "text-text-muted hover:text-text-primary",
        )}>
        {option.label}
      </button>))}
    </div>
  );
}
