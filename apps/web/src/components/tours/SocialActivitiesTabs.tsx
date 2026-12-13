"use client";

import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";

const tabs = [
  { id: "traditional-saving", label: "Edir" },
  { id: "social-support", label: "Social" },
  { id: "social-activities", label: "Social activities" },
] as const;

type SocialActivitiesTab = (typeof tabs)[number]["id"];

function TabIcon({ children }: { children: ReactNode }) {
  return (
    <svg
      className="h-4 w-4 shrink-0"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

const socialTabIcons: Record<SocialActivitiesTab, ReactNode> = {
  "traditional-saving": (
    <TabIcon>
      <circle cx="12" cy="12" r="9" />
      <path d="M15.5 8.5c-.7-.7-1.7-1-3-1-1.8 0-3 .8-3 2s1 1.9 3 2.5 3 1.2 3 2.5-1.2 2-3 2c-1.3 0-2.5-.4-3.2-1.2M12 5.5v13" />
    </TabIcon>
  ),
  "social-support": (
    <TabIcon>
      <path d="M20.8 8.6c0 5-8.8 10.1-8.8 10.1S3.2 13.6 3.2 8.6A4.6 4.6 0 0 1 12 6.4a4.6 4.6 0 0 1 8.8 2.2Z" />
    </TabIcon>
  ),
  "social-activities": (
    <TabIcon>
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
    </TabIcon>
  ),
};

export function SocialActivitiesTabs({
  traditionalSaving,
  socialSupport,
  activities,
}: {
  traditionalSaving: ReactNode;
  socialSupport: ReactNode;
  activities: ReactNode;
}) {
  const [activeTab, setActiveTab] =
    useState<SocialActivitiesTab>("traditional-saving");
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const panels: Record<SocialActivitiesTab, ReactNode> = {
    "traditional-saving": traditionalSaving,
    "social-support": socialSupport,
    "social-activities": activities,
  };

  function handleKeyDown(
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) {
    let nextIndex: number | undefined;
    if (event.key === "ArrowRight") nextIndex = (index + 1) % tabs.length;
    if (event.key === "ArrowLeft")
      nextIndex = (index - 1 + tabs.length) % tabs.length;
    if (event.key === "Home") nextIndex = 0;
    if (event.key === "End") nextIndex = tabs.length - 1;
    if (nextIndex === undefined) return;

    event.preventDefault();
    setActiveTab(tabs[nextIndex].id);
    tabRefs.current[nextIndex]?.focus();
  }

  return (
    <div>
      <div
        className="social-activities-tabs"
        role="tablist"
        aria-label="Social activity sections"
      >
        {tabs.map(({ id, label }, index) => (
          <button
            key={id}
            ref={(element) => {
              tabRefs.current[index] = element;
            }}
            id={`social-activities-tab-${id}`}
            type="button"
            role="tab"
            aria-selected={activeTab === id}
            aria-controls={`social-activities-panel-${id}`}
            tabIndex={activeTab === id ? 0 : -1}
            onClick={() => setActiveTab(id)}
            onKeyDown={(event) => handleKeyDown(event, index)}
            className={`social-activities-tab ${
              activeTab === id
                ? "is-active"
                : ""
            }`}
          >
            {socialTabIcons[id]}
            {label}
          </button>
        ))}
      </div>
      {tabs.map(({ id }) => (
        <div
          key={id}
          id={`social-activities-panel-${id}`}
          role="tabpanel"
          aria-labelledby={`social-activities-tab-${id}`}
          tabIndex={0}
          hidden={activeTab !== id}
          className="pt-6 focus:outline-none"
        >
          {panels[id]}
        </div>
      ))}
    </div>
  );
}
