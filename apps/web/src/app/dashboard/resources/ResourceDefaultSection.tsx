"use client";

import { useEffect } from "react";

type ResourceDefaultSectionProps = {
  id: "resource-dashboard" | "resource-home";
};

export function ResourceDefaultSection({ id }: ResourceDefaultSectionProps) {
  useEffect(() => {
    const container = document.getElementById("resource-layout");
    if (!container) return;

    const updateSection = () => {
      const requestedId = window.location.hash.slice(1);
      const requestedSection = requestedId ? document.getElementById(requestedId) : null;
      const selectedId = requestedSection?.parentElement?.classList.contains("finance-page")
        ? requestedId
        : id;

      container.dataset.resourceSection = selectedId;
      for (const section of container.querySelectorAll<HTMLElement>(".finance-page > section")) {
        section.hidden = section.id !== selectedId;
      }
    };

    updateSection();
    window.addEventListener("hashchange", updateSection);
    if (!window.location.hash) window.location.replace(`#${id}`);

    return () => window.removeEventListener("hashchange", updateSection);
  }, [id]);

  return null;
}
