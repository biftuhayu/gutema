"use client";

import type { EdirName, ResidencePeriod, ResourceLocation, Role, User } from "@app/types";
import { ResourceLocationSettings } from "./ResourceLocationSettings";
import { EdirSavingSettings } from "../tours/EdirSavingSettings";
import { CollapsibleSideNav } from "./CollapsibleSideNav";
import { LogManagementTabs } from "./LogManagementTabs";
import { NavigationIcon } from "./NavigationIcon";
import { ResidenceCoordinatesSettings } from "./ResidenceCoordinatesSettings";
import { OvernightStayLabelSetting } from "./OvernightStayLabelSetting";
import { FinanceQuoteSettings } from "./FinanceQuoteSettings";
import {
  isBodyFontFamily,
  isFontFamily,
  isTheme,
  useTheme,
} from "./ThemeProvider";

export function DashboardSettings({
  role,
  resourceLocations,
  users,
  currentUserId,
  currentUserName,
  edirNames,
  initialResidences,
}: {
  role: Role;
  resourceLocations: ResourceLocation[];
  users: User[];
  currentUserId: number;
  currentUserName: string;
  edirNames: EdirName[];
  initialResidences: ResidencePeriod[] | null;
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

  return (
    <div className="settings-layout">
      <CollapsibleSideNav className="settings-sidenav" title="Settings" ariaLabel="Settings">
        <a href="#attachments"><NavigationIcon name="resources" /><span className="finance-sidenav-label">Inventory</span></a>
        <a href="#log-management"><NavigationIcon name="blog" /><span className="finance-sidenav-label">Log management</span></a>
        <a href="#social-management"><NavigationIcon name="social" /><span className="finance-sidenav-label">Social management</span></a>
        <a href="#other-settings"><NavigationIcon name="settings" /><span className="finance-sidenav-label">Other Settings</span></a>
      </CollapsibleSideNav>
      <div className="settings-sections">
        <ResourceLocationSettings
          locations={resourceLocations}
          users={users}
          canManage={role === "admin"}
        />

        <section
          id="log-management"
          className="panel settings-section"
          aria-label="Log management"
        >
          <LogManagementTabs canView={role === "admin"} />
        </section>

        <section
          id="social-management"
          className="panel settings-section"
          aria-labelledby="social-management-heading"
        >
          <EdirSavingSettings
            names={edirNames}
            canManage={role === "admin" || role === "operator"}
            canDelete={role === "admin"}
          />
        </section>

        <section
          id="other-settings"
          className="settings-section"
          aria-label="Other Settings"
        >
          <ResidenceCoordinatesSettings
            canManageUsers={role === "admin"}
            currentUserId={currentUserId}
            currentUserName={currentUserName}
            users={users}
            initialResidences={initialResidences}
          />
          <OvernightStayLabelSetting />
          <FinanceQuoteSettings />
          <div className="settings-preference-card">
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
          </div>
          <div className="settings-preference-card">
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
          <div className="settings-preference-card">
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
          </div>
          <div className="settings-preference-card">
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
          </div>
          {(themeError || fontError || bodyFontError || mobileModeError) && (
            <p className="error" role="alert">
              {[themeError, fontError, bodyFontError, mobileModeError]
                .filter(Boolean)
                .join(" ")}
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
