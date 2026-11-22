"use client";

import { useEffect, useState } from "react";
import type { ResourceLocation, Role, User } from "@app/types";
import { ResourceLocationSettings } from "./ResourceLocationSettings";
import { isTheme, useTheme } from "./ThemeProvider";

type NotificationPreferences = { tours: boolean; finance: boolean };
const NOTIFICATION_STORAGE_KEY = "gutema_notification_preferences";
const DEFAULT_NOTIFICATIONS: NotificationPreferences = {
  tours: false,
  finance: false,
};

function isNotificationPreferences(
  value: unknown,
): value is NotificationPreferences {
  if (!value || typeof value !== "object") return false;
  const preferences = value as Record<string, unknown>;
  return (
    typeof preferences.tours === "boolean" &&
    typeof preferences.finance === "boolean"
  );
}

export function DashboardSettings({
  role,
  resourceLocations,
  users,
}: {
  role: Role;
  resourceLocations: ResourceLocation[];
  users: User[];
}) {
  const { theme, setTheme, error: themeError } = useTheme();
  const [notifications, setNotifications] = useState(DEFAULT_NOTIFICATIONS);
  const [notificationsReady, setNotificationsReady] = useState(false);
  const [notificationError, setNotificationError] = useState("");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(NOTIFICATION_STORAGE_KEY);
      if (saved !== null) {
        const parsed: unknown = JSON.parse(saved);
        if (!isNotificationPreferences(parsed))
          throw new Error("Saved notification preferences are invalid.");
        setNotifications(parsed);
      }
    } catch (cause) {
      setNotificationError(
        cause instanceof Error
          ? cause.message
          : "Could not load notification preferences.",
      );
    } finally {
      setNotificationsReady(true);
    }
  }, []);

  useEffect(() => {
    if (!notificationsReady) return;

    try {
      window.localStorage.setItem(
        NOTIFICATION_STORAGE_KEY,
        JSON.stringify(notifications),
      );
    } catch (cause) {
      setNotificationError(
        cause instanceof Error
          ? cause.message
          : "Could not save notification preferences.",
      );
    }
  }, [notifications, notificationsReady]);

  const updateNotification = (
    key: keyof NotificationPreferences,
    value: boolean,
  ) => {
    setNotificationError("");
    setNotifications((current) => ({ ...current, [key]: value }));
  };

  return (
    <div className="settings-layout">
      <nav className="settings-sidenav" aria-label="Settings">
        <p className="settings-sidenav-title">Settings</p>
        <a href="#account-management">Account management</a>
        <a href="#attachments">Attachments</a>
        <a href="#system-management">System management</a>
        <a href="#log-management">Log management</a>
        <a href="#social-management">Social management</a>
        <a href="#other-settings">Other Settings</a>
      </nav>
      <div className="settings-sections">
        <section
          id="account-management"
          className="panel settings-section"
          aria-labelledby="account-management-heading"
        >
          <div>
            <h2 id="account-management-heading">Account management</h2>
            <p className="meta">Manage your profile and workspace accounts.</p>
          </div>
          <div className="settings-shortcuts">
            <a className="link" href="/dashboard/profile">
              Edit your profile
            </a>
            <a className="link" href="/dashboard/users/manage">
              Manage workspace accounts
            </a>
          </div>
        </section>

        <ResourceLocationSettings
          locations={resourceLocations}
          users={users}
          canManage={role === "admin"}
        />

        <section
          id="system-management"
          className="panel settings-section"
          aria-labelledby="system-management-heading"
        >
          <div>
            <h2 id="system-management-heading">System management</h2>
            <p className="meta">
              System management settings will be available here.
            </p>
          </div>
        </section>

        <section
          id="log-management"
          className="panel settings-section"
          aria-labelledby="log-management-heading"
        >
          <div>
            <h2 id="log-management-heading">Log management</h2>
            <p className="meta">
              Log management settings will be available here.
            </p>
          </div>
        </section>

        <section
          id="social-management"
          className="panel settings-section"
          aria-labelledby="social-management-heading"
        >
          <div>
            <h2 id="social-management-heading">Social management</h2>
            <p className="meta">
              Social management settings will be available here.
            </p>
          </div>
        </section>

        <section
          id="other-settings"
          className="panel settings-section"
          aria-labelledby="other-settings-heading"
        >
          <div>
            <h2 id="other-settings-heading">Other Settings</h2>
            <p className="meta">Personal preferences saved in this browser.</p>
          </div>
          <label htmlFor="theme-preference">
            Theme
            <select
              id="theme-preference"
              value={theme}
              onChange={(event) => {
                const value = event.currentTarget.value;
                if (isTheme(value)) setTheme(value);
              }}
            >
              <option value="system">System default</option>
              <option value="light">Light</option>
              <option value="dark">Dark</option>
            </select>
          </label>
          <div>
            <h3 id="notifications-heading">Notifications</h3>
            <p className="meta">
              Save preferences for future notification features. Notifications
              are not sent yet.
            </p>
          </div>
          <div className="settings-checks">
            <label className="check">
              <input
                type="checkbox"
                checked={notifications.tours}
                onChange={(event) =>
                  updateNotification("tours", event.currentTarget.checked)
                }
              />
              Tour and resource updates
            </label>
            <label className="check">
              <input
                type="checkbox"
                checked={notifications.finance}
                onChange={(event) =>
                  updateNotification("finance", event.currentTarget.checked)
                }
              />
              Finance updates
            </label>
          </div>
          {(themeError || notificationError) && (
            <p className="error" role="alert">
              {[themeError, notificationError].filter(Boolean).join(" ")}
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
