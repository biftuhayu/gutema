import { DashboardSettings } from '@/components/common/DashboardSettings';
import { DataExportMenu } from '@/components/common/DataExportMenu';
import { api, getMe } from '@/lib/api';
import type { EdirName, ResourceLocation, User } from '@app/types';

export default async function SettingsPage() {
  const me = await getMe();
  const [resourceLocations, users, edirNames] = await Promise.all([
    api<ResourceLocation[]>(me.role === 'admin' ? '/resource-locations/manage' : '/resource-locations'),
    me.role === 'admin' ? api<User[]>('/users') : Promise.resolve([]),
    api<EdirName[]>('/finance/savings/edir-names'),
  ]);
  return (
    <>
      <div className="dashboard-export-toolbar settings-export-toolbar">
        <DataExportMenu
          className="settings-page-export"
          title="Dashboard settings"
          sections={[
            {
              title: "Resource locations",
              columns: ["Location", "Owner"],
              rows: resourceLocations.map((location) => [
                location.name,
                location.ownerName ?? "Unassigned",
              ]),
            },
            {
              title: "User accounts",
              columns: ["Name", "Email", "Role", "Access"],
              rows: users.map((user) => [
                user.name,
                user.email,
                user.role,
                user.active ? "Active" : "Disabled",
              ]),
            },
          ]}
        />
      </div>
      <DashboardSettings
        role={me.role}
        resourceLocations={resourceLocations}
        users={users}
        edirNames={edirNames}
      />
    </>
  );
}
