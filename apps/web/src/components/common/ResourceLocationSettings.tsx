'use client';

import { useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { ActionForm } from '@/components/common/ActionForm';
import { DeleteButton, EditButton } from '@/components/common/Buttons';
import { NavigationIcon } from '@/components/common/NavigationIcon';
import type { ResourceLocation, User } from '@app/types';
import {
  addResourceLocation,
  deleteResourceLocation,
  moveResourceLocation,
  renameResourceLocation,
} from '@/app/dashboard/actions';

export function ResourceLocationSettings({
  locations,
  users,
  canManage,
}: {
  locations: ResourceLocation[];
  users: User[];
  canManage: boolean;
}) {
  const router = useRouter();
  const refreshLocations = useCallback(() => router.refresh(), [router]);

  return (
    <section
      id="attachments"
      className="panel settings-section"
      aria-labelledby="attachments-heading"
    >
      <div>
        <h2 id="attachments-heading">Inventory</h2>
        <p className="meta">Manage the locations and sections shown on the Inventory page.</p>
      </div>
      {canManage ? (
        <ActionForm
          action={addResourceLocation}
          submit="Add location"
          className="resource-location-add-form"
          onSuccess={refreshLocations}
        >
          <label>Location name<input name="name" required minLength={1} maxLength={100} /></label>
          <label>Owner
            <select name="ownerId" required defaultValue="">
              <option value="" disabled>Select an owner</option>
              {users.filter((user) => user.active).map((user) => (
                <option key={user.id} value={user.id}>{user.name} ({user.email})</option>
              ))}
            </select>
          </label>
        </ActionForm>
      ) : (
        <p className="meta">Only administrators can change resource locations.</p>
      )}
      {locations.length ? (
        <ul className="resource-location-list">
          {locations.map((location, index) => (
            <li className="resource-location-row" key={location.name}>
              <span>{location.name} <small>Owner: {location.ownerName ?? 'Unassigned'}</small></span>
              {canManage && (
                <div className="resource-location-actions">
                  <form action={moveResourceLocation.bind(null, location.name, 'up')}>
                    <button
                      className="link action-link"
                      type="submit"
                      aria-label={`Move ${location.name} up`}
                      title={`Move ${location.name} up`}
                      disabled={index === 0}
                    >
                      <NavigationIcon name="move-up" />
                    </button>
                  </form>
                  <form action={moveResourceLocation.bind(null, location.name, 'down')}>
                    <button
                      className="link action-link"
                      type="submit"
                      aria-label={`Move ${location.name} down`}
                      title={`Move ${location.name} down`}
                      disabled={index === locations.length - 1}
                    >
                      <NavigationIcon name="move-down" />
                    </button>
                  </form>
                  <EditButton title={`Edit ${location.name}`} eyebrow="RESOURCE LOCATION">
                    <ActionForm
                      action={renameResourceLocation.bind(null, location.name)}
                      submit="Save changes"
                    >
                      <label>Location name<input name="name" required minLength={1} maxLength={100} defaultValue={location.name} /></label>
                      <label>Owner
                        <select name="ownerId" defaultValue={location.ownerId?.toString() ?? ''}>
                          <option value="">Unassigned</option>
                          {users.map((user) => (
                            <option key={user.id} value={user.id} disabled={!user.active}>
                              {user.name} ({user.email}){user.active ? '' : ' — inactive'}
                            </option>
                          ))}
                        </select>
                      </label>
                    </ActionForm>
                  </EditButton>
                  <DeleteButton
                    action={deleteResourceLocation.bind(null, location.name)}
                    what={`${location.name} location`}
                  />
                </div>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="empty">No resource locations configured yet.</p>
      )}
    </section>
  );
}
