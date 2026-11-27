"use client";

import { useEffect, useState } from "react";
import type { ResourceLocation, Role, User } from "@app/types";
import { ResourceLocationSettings } from "./ResourceLocationSettings";
import { CollapsibleSideNav } from "./CollapsibleSideNav";
import { NavigationIcon } from "./NavigationIcon";
import {
  isBodyFontFamily,
  isFontFamily,
  isTheme,
  useTheme,
} from "./ThemeProvider";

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
  const {
    theme,
    setTheme,
    fontFamily,
    setFontFamily,
    bodyFontFamily,
    setBodyFontFamily,
    mobileMode,
    setMobileMode,
    error: themeError,
    fontError,
    bodyFontError,
    mobileModeError,
  } = useTheme();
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
      <CollapsibleSideNav className="settings-sidenav" title="Settings" ariaLabel="Settings">
        <a href="#account-management"><NavigationIcon name="users" /><span className="finance-sidenav-label">Account management</span></a>
        <a href="#attachments"><NavigationIcon name="resources" /><span className="finance-sidenav-label">Inventory</span></a>
        <a href="#system-management"><NavigationIcon name="settings" /><span className="finance-sidenav-label">System management</span></a>
        <a href="#log-management"><NavigationIcon name="blog" /><span className="finance-sidenav-label">Log management</span></a>
        <a href="#social-management"><NavigationIcon name="social" /><span className="finance-sidenav-label">Social management</span></a>
        <a href="#other-settings"><NavigationIcon name="settings" /><span className="finance-sidenav-label">Other Settings</span></a>
      </CollapsibleSideNav>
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
            <label className="check">
              <input
                type="checkbox"
                checked={mobileMode}
                onChange={(event) => setMobileMode(event.currentTarget.checked)}
              />
              Mobile mode
            </label>
            <p className="meta">Use a compact, phone-sized dashboard layout on any device.</p>
          </div>
          <label htmlFor="font-family-preference">
            Heading font family
            <select
              id="font-family-preference"
              value={fontFamily}
              onChange={(event) => {
                const value = event.currentTarget.value;
                if (isFontFamily(value)) setFontFamily(value);
              }}
            >
              <option value="modern">Modern — Manrope</option>
              <option value="system">System UI</option>
              <optgroup label="Serif fonts">
                <option value="times-new-roman">Times New Roman</option>
                <option value="lora">Lora</option>
                <option value="merriweather">Merriweather</option>
              </optgroup>
              <optgroup label="Sans serif fonts">
                <option value="arial">Arial</option>
                <option value="inter">Inter</option>
                <option value="manrope">Manrope</option>
                <option value="roboto">Roboto</option>
              </optgroup>
              <optgroup label="Script fonts">
                <option value="dancing-script">Dancing Script</option>
                <option value="pacifico">Pacifico</option>
              </optgroup>
              <optgroup label="Handwritten fonts">
                <option value="caveat">Caveat</option>
                <option value="patrick-hand">Patrick Hand</option>
              </optgroup>
              <optgroup label="Display fonts">
                <option value="oswald">Oswald</option>
                <option value="bebas-neue">Bebas Neue</option>
              </optgroup>
              <optgroup label="Blackletter fonts">
                <option value="unifraktur-cook">Unifraktur Cook</option>
                <option value="unifraktur-maguntia">Unifraktur Maguntia</option>
              </optgroup>
            </select>
          </label>
          <label htmlFor="body-font-family-preference">
            Body font family
            <select
              id="body-font-family-preference"
              value={bodyFontFamily}
              onChange={(event) => {
                const value = event.currentTarget.value;
                if (isBodyFontFamily(value)) setBodyFontFamily(value);
              }}
            >
              <option value="system">System UI</option>
              <optgroup label="Sans serif fonts">
                <option value="arial">Arial</option>
                <option value="inter">Inter</option>
                <option value="manrope">Manrope</option>
                <option value="roboto">Roboto</option>
              </optgroup>
              <optgroup label="Serif fonts">
                <option value="times-new-roman">Times New Roman</option>
                <option value="lora">Lora</option>
                <option value="merriweather">Merriweather</option>
              </optgroup>
              <optgroup label="Handwritten fonts">
                <option value="caveat">Caveat</option>
                <option value="patrick-hand">Patrick Hand</option>
              </optgroup>
            </select>
          </label>
          <p className="meta">Heading and body fonts are independent. Body choices focus on readability, and both preferences are saved in this browser.</p>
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
          {(themeError || fontError || bodyFontError || mobileModeError || notificationError) && (
            <p className="error" role="alert">
              {[themeError, fontError, bodyFontError, mobileModeError, notificationError]
                .filter(Boolean)
                .join(" ")}
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
