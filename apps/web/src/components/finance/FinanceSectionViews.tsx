import type { ReactNode } from "react";

export function FinanceSectionViews({
  activeSection,
  children,
}: {
  activeSection: string;
  children: ReactNode;
}) {
  return (
    <div
      className="finance-section-views"
      data-active-section={activeSection}
    >
      {children}
    </div>
  );
}
