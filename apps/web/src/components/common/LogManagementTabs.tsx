"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { SecurityAuditEvent } from "@app/types";

type LogCategory = "security" | "system" | "activity";
type PendingDeletion =
  | {
      kind: "event";
      event: SecurityAuditEvent;
      category: LogCategory;
      label: string;
    }
  | { kind: "category"; category: LogCategory; label: string };

const tabs: { id: LogCategory; label: string }[] = [
  { id: "security", label: "Security" },
  { id: "system", label: "System" },
  { id: "activity", label: "Activity" },
];

function isSecurityAuditEvent(value: unknown): value is SecurityAuditEvent {
  if (!value || typeof value !== "object") return false;
  const event = value as Record<string, unknown>;
  return (
    typeof event.id === "number" &&
    (typeof event.actorUserId === "number" || event.actorUserId === null) &&
    (typeof event.targetUserId === "number" || event.targetUserId === null) &&
    typeof event.eventType === "string" &&
    (typeof event.ipHash === "string" || event.ipHash === null) &&
    (typeof event.details === "string" || event.details === null) &&
    typeof event.createdAt === "string" &&
    (event.sessionDurationMinutes === undefined ||
      event.sessionDurationMinutes === null ||
      typeof event.sessionDurationMinutes === "number")
  );
}

function eventLabel(event: SecurityAuditEvent) {
  if (event.eventType === "auth.login_succeeded") return "Login successful";
  if (event.eventType === "auth.login_failed") return "Login failed";
  if (event.eventType === "auth.logout") return "Logout";
  if (event.eventType === "activity.api_action") return "Application action";
  return event.eventType.replace(/[._]/g, " ");
}

function eventTone(event: SecurityAuditEvent) {
  if (event.eventType.includes("failed") || event.eventType.includes("blocked")) {
    return "is-warning";
  }
  if (
    event.eventType === "auth.login_succeeded" ||
    event.eventType === "auth.logout"
  ) {
    return "is-success";
  }
  return "is-neutral";
}

export function LogManagementTabs({ canView }: { canView: boolean }) {
  const [activeTab, setActiveTab] = useState<LogCategory>("security");
  const [events, setEvents] = useState<SecurityAuditEvent[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [refreshVersion, setRefreshVersion] = useState(0);
  const [searchText, setSearchText] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [clearing, setClearing] = useState(false);
  const [pendingDeletion, setPendingDeletion] = useState<PendingDeletion | null>(null);
  const deleteDialogRef = useRef<HTMLDialogElement>(null);
  const activeTabInfo = tabs.find((tab) => tab.id === activeTab) ?? tabs[0];
  const filteredEvents = useMemo(() => {
    const query = appliedSearch.trim().toLocaleLowerCase();
    if (!query) return events;
    return events.filter((event) =>
      [
        eventLabel(event),
        event.eventType,
        event.actorUserId,
        event.targetUserId,
        event.details,
        event.ipHash,
        event.createdAt,
        new Date(event.createdAt).toLocaleString(),
        event.sessionDurationMinutes,
      ]
        .filter((value) => value !== null && value !== undefined)
        .join(" ")
        .toLocaleLowerCase()
        .includes(query),
    );
  }, [appliedSearch, events]);

  useEffect(() => {
    if (!canView) return;
    let cancelled = false;

    const loadEvents = async () => {
      setLoading(true);
      setError("");
      setEvents([]);
      try {
        const response = await fetch(
          `/api/security-settings/audit?category=${activeTab}&limit=100`,
          { cache: "no-store" },
        );
        const result: unknown = await response.json().catch(() => null);
        if (!response.ok) {
          const message =
            result &&
            typeof result === "object" &&
            "message" in result &&
            typeof result.message === "string"
              ? result.message
              : "Could not load log events.";
          throw new Error(message);
        }
        if (!Array.isArray(result) || !result.every(isSecurityAuditEvent)) {
          throw new Error("Log service returned an invalid response.");
        }
        if (!cancelled) setEvents(result);
      } catch (cause) {
        if (!cancelled) {
          setError(
            cause instanceof Error ? cause.message : "Could not load log events.",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void loadEvents();
    return () => {
      cancelled = true;
    };
  }, [activeTab, canView, refreshVersion]);

  useEffect(() => {
    const dialog = deleteDialogRef.current;
    if (!dialog) return;
    if (pendingDeletion && !dialog.open) dialog.showModal();
    else if (!pendingDeletion && dialog.open) dialog.close();
  }, [pendingDeletion]);

  const deleteEvent = async (
    event: SecurityAuditEvent,
    category: LogCategory,
  ) => {
    setDeletingId(event.id);
    setError("");
    try {
      const response = await fetch(
        `/api/security-settings/audit?id=${event.id}&category=${category}`,
        { method: "DELETE" },
      );
      const result: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        const message =
          result &&
          typeof result === "object" &&
          "message" in result &&
          typeof result.message === "string"
            ? result.message
            : "Could not delete the log event.";
        throw new Error(message);
      }
      if (
        !result ||
        typeof result !== "object" ||
        !("deleted" in result) ||
        result.deleted !== 1
      ) {
        throw new Error("Log service did not confirm the event deletion.");
      }
      setEvents((current) => current.filter((item) => item.id !== event.id));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not delete the log event.");
    } finally {
      setDeletingId(null);
    }
  };

  const clearCategory = async (category: LogCategory) => {
    setClearing(true);
    setError("");
    try {
      const response = await fetch(
        `/api/security-settings/audit?category=${category}`,
        { method: "DELETE" },
      );
      const result: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        const message =
          result &&
          typeof result === "object" &&
          "message" in result &&
          typeof result.message === "string"
            ? result.message
            : "Could not clear this log group.";
        throw new Error(message);
      }
      if (
        !result ||
        typeof result !== "object" ||
        !("deleted" in result) ||
        typeof result.deleted !== "number"
      ) {
        throw new Error("Log service returned an invalid clear response.");
      }
      setEvents([]);
      setSearchText("");
      setAppliedSearch("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not clear this log group.");
    } finally {
      setClearing(false);
    }
  };

  const confirmDeletion = async () => {
    const deletion = pendingDeletion;
    setPendingDeletion(null);
    if (!deletion) return;
    if (deletion.kind === "event") {
      await deleteEvent(deletion.event, deletion.category);
    } else {
      await clearCategory(deletion.category);
    }
  };

  if (!canView) {
    return (
      <p className="meta" role="status">
        Log management is available to administrators only.
      </p>
    );
  }

  return (
    <div className="log-management-content">
      <header className="log-management-overview">
        <div className="log-management-overview-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none">
            <path d="M6 4.5h8l4 4V20H6a2 2 0 0 1-2-2V6.5a2 2 0 0 1 2-2Z" />
            <path d="M14 4.5v4h4M8 12h8M8 16h5" />
          </svg>
        </div>
        <div className="log-management-overview-copy">
          <span className="log-management-eyebrow">Audit center</span>
          <h3>{activeTabInfo.label} history</h3>
          <p>
            {activeTab === "security"
              ? "Review sign-ins, sign-outs, and session details."
              : activeTab === "system"
                ? "Review system-generated and configuration events."
                : "Review successful changes made across the dashboard."}
          </p>
        </div>
        <span className="log-management-count" aria-live="polite">
          {loading
            ? "Loading"
            : `${filteredEvents.length} ${filteredEvents.length === 1 ? "event" : "events"}`}
        </span>
      </header>

      <div className="log-management-controls">
        <div className="log-management-tabs" role="tablist" aria-label="Log categories">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              id={`log-tab-${tab.id}`}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              aria-controls="log-management-panel"
              disabled={clearing || deletingId !== null}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <div className="log-management-actions">
          <button
            className="btn btn-ghost log-management-clear-button"
            type="button"
            disabled={loading || clearing || deletingId !== null || events.length === 0}
            onClick={() =>
              setPendingDeletion({
                kind: "category",
                category: activeTab,
                label: activeTabInfo.label,
              })
            }
          >
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M4 7h16M10 11v6M14 11v6M6 7l1 14h10l1-14M9 7V4h6v3" />
            </svg>
            {clearing ? "Clearing..." : "Clear group"}
          </button>
          <form
            className="log-management-search"
            role="search"
            onSubmit={(event) => {
              event.preventDefault();
              setAppliedSearch(searchText);
            }}
          >
            <label className="sr-only" htmlFor="log-management-search">
              Search {activeTab} logs
            </label>
            <input
              id="log-management-search"
              type="search"
              value={searchText}
              placeholder="Search events, users, IP fingerprints..."
              onChange={(event) => setSearchText(event.currentTarget.value)}
            />
            <button className="btn btn-secondary" type="submit">
              <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <circle cx="10.8" cy="10.8" r="6.3" />
                <path d="m16 16 4 4" />
              </svg>
              Search
            </button>
          </form>
          {appliedSearch && (
            <button
              className="btn btn-ghost"
              type="button"
              onClick={() => {
                setSearchText("");
                setAppliedSearch("");
              }}
            >
              Clear
            </button>
          )}
          <button
            className="btn btn-ghost"
            type="button"
            onClick={() => setRefreshVersion((version) => version + 1)}
            disabled={loading}
          >
            {loading ? "Loading..." : "Refresh"}
          </button>
        </div>
      </div>

      <section
        id="log-management-panel"
        role="tabpanel"
        aria-labelledby={`log-tab-${activeTab}`}
        aria-busy={loading}
      >
        {error && <p className="error" role="alert">{error}</p>}
        {!error && filteredEvents.length > 0 ? (
          <ol className="log-management-event-list">
            {filteredEvents.map((event) => (
              <li key={event.id}>
                <span
                  className={`log-management-event-indicator ${eventTone(event)}`}
                  aria-hidden="true"
                />
                <div className="log-management-event-body">
                  <div className="log-management-event-heading">
                    <strong>{eventLabel(event)}</strong>
                    <span className={`log-management-event-badge ${eventTone(event)}`}>
                      {activeTabInfo.label}
                    </span>
                  </div>
                  <span className="log-management-event-description">
                    {event.actorUserId
                      ? `User #${event.actorUserId}`
                      : activeTab === "security"
                        ? "Unauthenticated"
                        : "System"}
                    {event.targetUserId
                      ? ` · Account #${event.targetUserId}`
                      : ""}
                    {event.details ? ` · ${event.details}` : ""}
                  </span>
                  {activeTab === "security" && (
                    <div className="log-management-event-meta">
                      <span>
                        IP fingerprint: {event.ipHash ? `${event.ipHash.slice(0, 12)}…` : "Unavailable"}
                      </span>
                      <span>MAC: Unavailable</span>
                      {event.sessionDurationMinutes !== undefined &&
                        event.sessionDurationMinutes !== null &&
                        <span>Session: {event.sessionDurationMinutes} min</span>}
                    </div>
                  )}
                </div>
                <div className="log-management-event-actions">
                  <time className="log-management-event-time" dateTime={event.createdAt}>
                    {new Date(event.createdAt).toLocaleString()}
                  </time>
                  <button
                    className="log-management-delete-button"
                    type="button"
                    aria-label={`Delete ${eventLabel(event)} event`}
                    title="Delete event"
                    disabled={clearing || deletingId !== null}
                    onClick={() =>
                      setPendingDeletion({
                        kind: "event",
                        event,
                        category: activeTab,
                        label: activeTabInfo.label,
                      })
                    }
                  >
                    {deletingId === event.id ? (
                      <span className="log-management-delete-loading" aria-hidden="true" />
                    ) : (
                      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                        <path d="M4 7h16M10 11v6M14 11v6M6 7l1 14h10l1-14M9 7V4h6v3" />
                      </svg>
                    )}
                  </button>
                </div>
              </li>
            ))}
          </ol>
        ) : !loading && !error ? (
          <div className="log-management-empty">
            <svg className="log-management-empty-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <circle cx="10.8" cy="10.8" r="6.3" />
              <path d="m16 16 4 4" />
            </svg>
            <strong>
              {appliedSearch
                ? "No matching events"
                : `No ${activeTab} events yet`}
            </strong>
            <p>
              {appliedSearch
                ? "Try another search term or clear your search."
                : "New events will appear here as they are recorded."}
            </p>
          </div>
        ) : null}
      </section>

      <dialog
        ref={deleteDialogRef}
        className="log-management-confirm-dialog"
        aria-labelledby="log-delete-dialog-title"
        aria-describedby="log-delete-dialog-description"
        onCancel={(event) => {
          event.preventDefault();
          setPendingDeletion(null);
        }}
      >
        {pendingDeletion && (
          <>
            <div className="log-management-confirm-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none">
                <path d="M12 3 2.8 19h18.4L12 3Z" />
                <path d="M12 9v4m0 3h.01" />
              </svg>
            </div>
            <h3 id="log-delete-dialog-title">
              {pendingDeletion.kind === "event"
                ? "Delete this event?"
                : `Clear ${pendingDeletion.label} logs?`}
            </h3>
            <p id="log-delete-dialog-description">
              {pendingDeletion.kind === "event"
                ? `This will permanently remove “${eventLabel(pendingDeletion.event)}” from the ${pendingDeletion.label.toLowerCase()} log.`
                : `This will permanently remove all ${pendingDeletion.label.toLowerCase()} log events. This action cannot be undone.`}
            </p>
            <div className="log-management-confirm-actions">
              <button
                className="btn btn-ghost"
                type="button"
                onClick={() => setPendingDeletion(null)}
              >
                Cancel
              </button>
              <button
                className="btn btn-danger"
                type="button"
                onClick={() => void confirmDeletion()}
              >
                <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path d="M4 7h16M10 11v6M14 11v6M6 7l1 14h10l1-14M9 7V4h6v3" />
                </svg>
                {pendingDeletion.kind === "event" ? "Delete event" : "Clear logs"}
              </button>
            </div>
          </>
        )}
      </dialog>
    </div>
  );
}
