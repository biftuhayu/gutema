"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

type ResourceDefaultSectionProps = {
  id: string;
};

export function ResourceDefaultSection({ id }: ResourceDefaultSectionProps) {
  const router = useRouter();

  useEffect(() => {
    const container = document.getElementById("resource-layout");
    if (!container) return;

    const updateSection = () => {
      const requestedId = window.location.hash.slice(1);
      const params = new URLSearchParams(window.location.search);
      const isResourceSection = requestedId === "resource-dashboard"
        || requestedId === "resource-home"
        || requestedId === "resource-disposal"
        || requestedId === "resource-unassigned"
        || /^resource-location-\d+$/.test(requestedId);
      if (isResourceSection && requestedId !== id && params.get("section") !== requestedId) {
        params.set("section", requestedId);
        router.replace(
          `/dashboard/resources?${params.toString()}#${requestedId}`,
          { scroll: false },
        );
        return;
      }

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
  }, [id, router]);

  return null;
}
