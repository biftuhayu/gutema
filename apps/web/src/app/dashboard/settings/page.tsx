import { DashboardSettings } from '@/components/common/DashboardSettings';
import { api, getMe } from '@/lib/api';
import type { EdirName, ResidencePeriod, ResourceLocation, User } from '@app/types';
import { redirect } from 'next/navigation';

export default async function SettingsPage() {
  const me = await getMe();
  if (me.role !== 'admin') redirect('/dashboard');

  const [resourceLocations, users, edirNames, residenceData] = await Promise.all([
    api<ResourceLocation[]>('/resource-locations/manage'),
    api<User[]>('/users'),
    api<EdirName[]>('/finance/savings/edir-names'),
    api<{ periods: ResidencePeriod[] | null }>('/residence-coordinates'),
  ]);
  return (
    <DashboardSettings
      role={me.role}
      resourceLocations={resourceLocations}
      users={users}
      currentUserId={me.id}
      currentUserName={me.name}
      edirNames={edirNames}
      initialResidences={residenceData.periods}
    />
  );
}
