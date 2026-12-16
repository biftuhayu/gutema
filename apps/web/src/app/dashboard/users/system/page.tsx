import { SecuritySettingsCards } from "@/components/common/SecuritySettingsCards";
import { api } from "@/lib/api";
import type { Me, SecuritySettings } from "@app/types";

export default async function UserSystemPage() {
  const [settings, me] = await Promise.all([
    api<SecuritySettings>("/security-settings"),
    api<Me>("/auth/me"),
  ]);

  return (
    <section
      className="user-security-settings"
      aria-labelledby="system-management-heading"
    >
      <div className="user-security-settings-heading">
        <h2 id="system-management-heading">System management</h2>
        <p className="meta">
          Configure security for workspace accounts and active sessions.
        </p>
      </div>
      <SecuritySettingsCards settings={settings} mfaEnabled={me.mfaEnabled === true} />
    </section>
  );
}
