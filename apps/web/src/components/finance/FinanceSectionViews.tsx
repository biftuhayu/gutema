"use client";

import { useEffect, useState, type ReactNode } from "react";

const sectionByAnchor: Record<string, string> = {
  "finance-overview": "finance-overview",
  income: "income",
  expense: "expense",
  "spending-snapshot": "expense",
  "monthly-activity": "expense",
  "expense-management": "expense",
  saving: "saving",
  "social-activities": "social-activities",
  investment: "investment",
  debt: "debt",
  business: "business",
};

export function FinanceSectionViews({ children }: { children: ReactNode }) {
  const [activeSection, setActiveSection] = useState("finance-overview");

  useEffect(() => {
    const updateActiveSection = () => {
      const section = sectionByAnchor[window.location.hash.slice(1)];
      if (section) setActiveSection(section);
    };

    updateActiveSection();
    window.addEventListener("hashchange", updateActiveSection);
    window.addEventListener("popstate", updateActiveSection);
    return () => {
      window.removeEventListener("hashchange", updateActiveSection);
      window.removeEventListener("popstate", updateActiveSection);
    };
  }, []);

  return (
    <div
      className="finance-section-views"
      data-active-section={activeSection}
    >
      {children}
    </div>
  );
}
