"use client";

import { useEffect, useRef, useState } from "react";

export function GraphExpandButton({
  viewName = "graph",
  targetSelector,
}: {
  viewName?: string;
  targetSelector?: string;
} = {}) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    const graphCard = targetSelector
      ? document.querySelector<HTMLElement>(targetSelector)
      : buttonRef.current?.closest<HTMLElement>("[data-expandable-graph]");
    if (!graphCard) return;
    graphCard.classList.toggle("graph-card-expanded", expanded);
    if (!expanded) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setExpanded(false);
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      graphCard.classList.remove("graph-card-expanded");
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [expanded, targetSelector]);

  return (
    <button
      ref={buttonRef}
      className="graph-expand-button"
      type="button"
      aria-label={expanded ? `Minimize ${viewName}` : `Maximize ${viewName}`}
      aria-pressed={expanded}
      onClick={(event) => {
        const summary = event.currentTarget.closest("summary");
        if (summary) {
          event.preventDefault();
          event.stopPropagation();
          const details = summary.closest("details");
          if (details) details.open = true;
        }
        setExpanded((current) => !current);
      }}
    >
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        {expanded ? (
          <path
            d="M9 4v5H4m16 0h-5V4m0 16v-5h5m-16 0h5v5"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ) : (
          <path
            d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
      </svg>
    </button>
  );
}
