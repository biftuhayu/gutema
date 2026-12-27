import { DashboardSettings } from '@/components/common/DashboardSettings';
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
    <DashboardSettings
      role={me.role}
      resourceLocations={resourceLocations}
      users={users}
      currentUserId={me.id}
      currentUserName={me.name}
      edirNames={edirNames}
    />
  );
}
