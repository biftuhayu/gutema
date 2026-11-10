import { DashboardSettings } from '@/components/DashboardSettings';

export default function SettingsPage() {
  return (
    <>
      <header className="page-heading">
        <div>
          <p className="eyebrow">PREFERENCES</p>
          <h1>Settings</h1>
          <p className="page-subtitle">Manage your dashboard preferences.</p>
        </div>
      </header>
      <DashboardSettings />
    </>
  );
}
