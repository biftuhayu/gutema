'use client';

import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from 'react';
import type { User } from '@app/types';
import { ProfilePhoto } from '@/components/common/ProfilePhoto';
import { NavigationIcon } from '@/components/common/NavigationIcon';
import { GraphExpandButton } from '@/components/common/GraphExpandButton';
import {
  loadResidencePeriods,
  saveResidencePeriods,
  validateResidencePeriods,
  type ResidencePeriod,
} from '@/lib/residenceCoordinates';

type ResidenceEntry = ResidencePeriod & { id: string };
const USER_TAB_ORDER_KEY = 'gutema:residence-user-tab-order';
const HIDDEN_USER_IDS_KEY = 'gutema:residence-hidden-user-ids';

type ResidenceDraft = {
  id: string;
  placeName: string;
  fromYear: string;
  toYear: string;
  latitude: string;
  longitude: string;
  tripDistancePerYearKm: string;
};

let nextResidenceId = 0;

function createId() {
  return `residence-${Date.now()}-${nextResidenceId++}`;
}

function createDraft(period?: ResidenceEntry): ResidenceDraft {
  return {
    id: period?.id ?? createId(),
    placeName: period?.placeName ?? '',
    fromYear: String(period?.fromYear ?? new Date().getFullYear()),
    toYear: period?.toYear == null ? '' : String(period.toYear),
    latitude: period ? String(period.latitude) : '',
    longitude: period ? String(period.longitude) : '',
    tripDistancePerYearKm: period?.tripDistancePerYearKm == null
      ? ''
      : String(period.tripDistancePerYearKm),
  };
}

export function ResidenceCoordinatesSettings({
  canManageUsers,
  currentUserId,
  currentUserName,
  users,
  initialResidences,
}: {
  canManageUsers: boolean;
  currentUserId: number;
  currentUserName: string;
  users: User[];
  initialResidences: ResidencePeriod[] | null;
}) {
  const hasInitialResidences = initialResidences !== null && initialResidences.length > 0;
  const initialEntries = useMemo(
    () => initialResidences?.map((period, index) => ({
      ...period,
      id: `residence-${currentUserId}-${index}`,
    })) ?? [],
    [currentUserId, initialResidences],
  );
  const [residences, setResidences] = useState<ResidenceEntry[]>(initialEntries);
  const [draft, setDraft] = useState<ResidenceDraft | null>(null);
  const [ready, setReady] = useState(hasInitialResidences);
  const [loadedForUserId, setLoadedForUserId] = useState<number | undefined | null>(
    hasInitialResidences ? undefined : null,
  );
  const [saving, setSaving] = useState(false);
  const [readingLocation, setReadingLocation] = useState(false);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const [selectedUserId, setSelectedUserId] = useState(currentUserId);
  const [userOrder, setUserOrder] = useState<number[]>([]);
  const [hiddenUserIds, setHiddenUserIds] = useState<number[]>([]);
  const [userOrderReady, setUserOrderReady] = useState(false);
  const residenceDialogRef = useRef<HTMLDialogElement>(null);
  const userPickerDialogRef = useRef<HTMLDialogElement>(null);
  const residenceDialogTitleId = useId();
  const userPickerDialogTitleId = useId();
  const userTabsId = useId();
  const residenceCacheRef = useRef<Map<number, ResidenceEntry[]>>(
    hasInitialResidences ? new Map([[currentUserId, initialEntries]]) : new Map(),
  );
  const residenceHistoryPanelId = `residence-history-panel-${currentUserId}`;
  const userOrderStorageKey = `${USER_TAB_ORDER_KEY}:${currentUserId}`;
  const hiddenUserIdsStorageKey = `${HIDDEN_USER_IDS_KEY}:${currentUserId}`;
  const residenceOwnerUserId = canManageUsers ? selectedUserId : currentUserId;
  const residenceUserId = residenceOwnerUserId !== currentUserId
    ? residenceOwnerUserId
    : undefined;
  const cachedResidences = residenceCacheRef.current.get(residenceOwnerUserId);
  const residenceReadyForSelection = cachedResidences !== undefined
    || (ready && loadedForUserId === residenceUserId);
  const visibleResidences = cachedResidences
    ?? (ready && loadedForUserId === residenceUserId ? residences : []);
  const orderedUsers = userOrder.length === 0
    ? users
    : [
      ...userOrder
        .map((id) => users.find((user) => user.id === id))
        .filter((user): user is User => user !== undefined),
      ...users.filter((user) => !userOrder.includes(user.id)),
    ];
  const hiddenUserIdSet = new Set(hiddenUserIds);
  const visibleUsers = orderedUsers.filter((user) => !hiddenUserIdSet.has(user.id));
  const selectedUser = visibleUsers.find((user) => user.id === selectedUserId);
  const selectedUserIndex = visibleUsers.findIndex((user) => user.id === selectedUserId);
  const residenceOwnerName = canManageUsers
    ? selectedUser?.name ?? currentUserName
    : currentUserName;

  useEffect(() => {
    let storedOrder: number[] = [];
    let storedHiddenUserIds: number[] = [];
    try {
      const saved = window.localStorage.getItem(userOrderStorageKey);
      if (saved) {
        const parsed: unknown = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          storedOrder = parsed.filter((id): id is number => Number.isSafeInteger(id));
        }
      }
    } catch (cause) {
      console.warn('Could not restore residence user tab order:', cause);
    }
    try {
      const saved = window.localStorage.getItem(hiddenUserIdsStorageKey);
      if (saved) {
        const parsed: unknown = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          storedHiddenUserIds = parsed.filter((id): id is number => Number.isSafeInteger(id));
        }
      }
    } catch (cause) {
      console.warn('Could not restore removed residence users:', cause);
    }

    const knownUserIds = new Set(users.map((user) => user.id));
    const uniqueStoredOrder = [...new Set(storedOrder)].filter((id) => knownUserIds.has(id));
    const orderedIds = [
      ...uniqueStoredOrder,
      ...users.filter((user) => !uniqueStoredOrder.includes(user.id)).map((user) => user.id),
    ];
    setUserOrder(orderedIds);
    setHiddenUserIds(
      [...new Set(storedHiddenUserIds)]
        .filter((id) => knownUserIds.has(id) && id !== currentUserId),
    );
    setUserOrderReady(true);
  }, [currentUserId, hiddenUserIdsStorageKey, userOrderStorageKey, users]);

  useEffect(() => {
    const dialog = residenceDialogRef.current;
    if (!dialog) return;
    if (draft && !dialog.open) dialog.showModal();
    else if (!draft && dialog.open) dialog.close();
  }, [draft]);

  useEffect(() => {
    let active = true;
    const cached = residenceCacheRef.current.get(residenceOwnerUserId);
    if (cached !== undefined) {
      setResidences(cached);
      setLoadedForUserId(residenceUserId);
      setReady(true);
      return () => {
        active = false;
      };
    }

    setReady(false);
    setLoadedForUserId(null);
    setResidences([]);
    setDraft(null);
    setError('');
    setStatus('');
    loadResidencePeriods(residenceUserId)
      .then((saved) => {
        const entries = saved.map((period) => ({ ...period, id: createId() }));
        residenceCacheRef.current.set(residenceOwnerUserId, entries);
        if (active) setResidences(entries);
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(cause instanceof Error ? cause.message : 'Could not load residence history.');
        }
      })
      .finally(() => {
        if (active) {
          setLoadedForUserId(residenceUserId);
          setReady(true);
        }
      });
    return () => {
      active = false;
    };
  }, [residenceOwnerUserId, residenceUserId]);

  async function persistResidences(next: ResidenceEntry[]) {
    const periods = next.map(({ id: _id, ...period }) => period);
    validateResidencePeriods(periods);
    setSaving(true);
    try {
      await saveResidencePeriods(periods, residenceUserId);
      residenceCacheRef.current.set(residenceOwnerUserId, next);
      setResidences(next);
    } finally {
      setSaving(false);
    }
  }

  function updateDraft(field: Exclude<keyof ResidenceDraft, 'id'>, value: string) {
    setDraft((current) => current ? { ...current, [field]: value } : current);
    setError('');
    setStatus('');
  }

  function moveSelectedUser(direction: -1 | 1) {
    if (selectedUserIndex < 0) return;
    const targetIndex = selectedUserIndex + direction;
    if (targetIndex < 0 || targetIndex >= visibleUsers.length) return;

    const nextOrder = visibleUsers.map((user) => user.id);
    [nextOrder[selectedUserIndex], nextOrder[targetIndex]] = [
      nextOrder[targetIndex],
      nextOrder[selectedUserIndex],
    ];
    setUserOrder(nextOrder);
    try {
      window.localStorage.setItem(userOrderStorageKey, JSON.stringify(nextOrder));
      setError('');
      setStatus('User tab order saved.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not save user tab order.');
    }
  }

  function removeSelectedUserFromPage() {
    if (!selectedUser || selectedUser.id === currentUserId) return;

    const nextHiddenUserIds = [...new Set([...hiddenUserIds, selectedUser.id])];
    try {
      window.localStorage.setItem(hiddenUserIdsStorageKey, JSON.stringify(nextHiddenUserIds));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not remove user from this page.');
      return;
    }

    const remainingUsers = visibleUsers.filter((user) => user.id !== selectedUser.id);
    const nextUser = remainingUsers[Math.min(selectedUserIndex, remainingUsers.length - 1)];
    setHiddenUserIds(nextHiddenUserIds);
    setSelectedUserId(nextUser?.id ?? currentUserId);
    setError('');
  }

  function chooseResidenceUser(userId: number) {
    if (hiddenUserIdSet.has(userId)) {
      const nextHiddenUserIds = hiddenUserIds.filter((id) => id !== userId);
      try {
        window.localStorage.setItem(hiddenUserIdsStorageKey, JSON.stringify(nextHiddenUserIds));
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : 'Could not restore user to this page.');
        return;
      }
      setHiddenUserIds(nextHiddenUserIds);
    }

    setSelectedUserId(userId);
    setError('');
    setStatus('');
    userPickerDialogRef.current?.close();
  }

  function useCurrentLocation() {
    if (!navigator.geolocation) {
      setError('GPS location is not available in this browser.');
      return;
    }

    setReadingLocation(true);
    setError('');
    setStatus('');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setDraft((current) => current
          ? {
            ...current,
            latitude: coords.latitude.toFixed(7),
            longitude: coords.longitude.toFixed(7),
          }
          : current);
        setStatus('Current location captured. Save the residence to keep it.');
        setReadingLocation(false);
      },
      (reason) => {
        setError(reason.code === reason.PERMISSION_DENIED
          ? 'Allow location access in your browser to use GPS.'
          : 'Could not get your location. Enter the coordinates manually or try again.');
        setReadingLocation(false);
      },
      { enableHighAccuracy: true, timeout: 15000 },
    );
  }

  async function saveResidence(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft) return;
    setError('');
    setStatus('');

    try {
      const [period] = validateResidencePeriods([{
        placeName: draft.placeName.trim(),
        fromYear: Number(draft.fromYear),
        toYear: draft.toYear.trim() ? Number(draft.toYear) : null,
        latitude: Number(draft.latitude),
        longitude: Number(draft.longitude),
        tripDistancePerYearKm: draft.tripDistancePerYearKm.trim()
          ? Number(draft.tripDistancePerYearKm)
          : null,
      }]);
      const exists = residences.some(({ id }) => id === draft.id);
      const next = exists
        ? residences.map((residence) => (
          residence.id === draft.id ? { ...period, id: draft.id } : residence
        ))
        : [...residences, { ...period, id: draft.id }];

      await persistResidences(next);
      setDraft(null);
      setStatus(exists ? 'Residence updated.' : 'Residence added.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not save residence.');
    }
  }

  async function deleteResidence(residence: ResidenceEntry) {
    if (!window.confirm(`Delete residence "${residence.placeName}"?`)) return;
    setError('');
    setStatus('');
    try {
      await persistResidences(residences.filter(({ id }) => id !== residence.id));
      setStatus('Residence deleted.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not delete residence.');
    }
  }

  async function moveResidence(index: number, direction: -1 | 1) {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= residences.length) return;

    const next = [...residences];
    const [moved] = next.splice(index, 1);
    next.splice(targetIndex, 0, moved);
    setError('');
    setStatus('');
    try {
      await persistResidences(next);
      setStatus(`Residence moved ${direction === -1 ? 'up' : 'down'}.`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not reorder residences.');
    }
  }

  async function saveAnnualDistance(id: string, value: string, savedValue: number | null) {
    setError('');
    setStatus('');
    try {
      const tripDistancePerYearKm = value.trim() ? Number(value) : null;
      if (tripDistancePerYearKm === savedValue) return;
      const next = residences.map((residence) => (
        residence.id === id ? { ...residence, tripDistancePerYearKm } : residence
      ));
      await persistResidences(next);
      setStatus('Annual trip distance saved.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not save annual trip distance.');
    }
  }

  return (
    <div className="residence-coordinates-settings">
      {canManageUsers && users.length > 0 && (
        <div className="residence-user-toolbar">
          <div className="residence-user-tabs" role="tablist" aria-label="User residence histories">
            {visibleUsers.map((user) => (
              <button
                key={user.id}
                id={`${userTabsId}-tab-${user.id}`}
                type="button"
                role="tab"
                aria-selected={selectedUserId === user.id}
                aria-controls={residenceHistoryPanelId}
                title={user.email}
                disabled={!userOrderReady || draft !== null || saving}
                onClick={() => {
                  setSelectedUserId(user.id);
                  setError('');
                  setStatus('');
                }}
              >
                <ProfilePhoto
                  name={user.name}
                  src={`/dashboard/users/${user.id}/photo`}
                  className="residence-user-tab-photo"
                />
                <span>{user.name}{user.active ? '' : ' (disabled)'}</span>
              </button>
            ))}
          </div>
          {selectedUser && (
            <div className="residence-user-actions" aria-label={`Actions for ${selectedUser.name}`}>
              <button
                className="residence-user-action-button"
                type="button"
                aria-label={`Move ${selectedUser.name} tab left`}
                title="Move tab left"
                disabled={!userOrderReady || draft !== null || saving || selectedUserIndex <= 0}
                onClick={() => moveSelectedUser(-1)}
              >
                <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path d="m14 18-6-6 6-6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
              <button
                className="residence-user-action-button"
                type="button"
                aria-label={`Move ${selectedUser.name} tab right`}
                title="Move tab right"
                disabled={!userOrderReady || draft !== null || saving || selectedUserIndex < 0 || selectedUserIndex === visibleUsers.length - 1}
                onClick={() => moveSelectedUser(1)}
              >
                <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path d="m10 18 6-6-6-6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
              {selectedUser.id !== currentUserId && (
                <button
                  className="btn btn-secondary residence-user-remove-button"
                  type="button"
                  aria-label={`Remove ${selectedUser.name} from this page`}
                  title="Remove from this page; account stays in User Management"
                  disabled={draft !== null || saving}
                  onClick={removeSelectedUserFromPage}
                >
                  Remove
                </button>
              )}
            </div>
          )}
          <button
            className="table-add-icon-button"
            type="button"
            aria-label="Choose an existing user"
            title="Choose an existing user"
            disabled={!userOrderReady || draft !== null || saving}
            onClick={() => userPickerDialogRef.current?.showModal()}
          >
            {(
              <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
            )}
          </button>
        </div>
      )}
      <div
        className="residence-history-periods"
        data-expandable-graph
        id={residenceHistoryPanelId}
        role={canManageUsers ? 'tabpanel' : undefined}
        aria-labelledby={canManageUsers && selectedUser ? `${userTabsId}-tab-${selectedUser.id}` : undefined}
      >
        <div className="residence-history-table-wrap">
          <table
            className="residence-history-table"
            aria-label={canManageUsers && selectedUser ? `Residence history for ${selectedUser.name}` : 'Residence history'}
            aria-busy={!residenceReadyForSelection}
          >
            <thead>
              <tr>
                <th scope="col">Residence</th>
                <th scope="col">From year</th>
                <th scope="col">To year</th>
                <th scope="col">Latitude</th>
                <th scope="col">Longitude</th>
                <th scope="col" title="Manual annual distance in kilometers for this residence period">
                  Trip distance by year<br />(km)
                </th>
                <th scope="col">
                  <div className="residence-history-actions-heading">
                    <span>Actions</span>
                    <div className="residence-history-heading-actions">
                      <button
                        className="table-add-icon-button residence-add-icon-button"
                        type="button"
                        aria-label="Add residence"
                        title="Add residence"
                        onClick={() => {
                          setDraft(createDraft());
                          setError('');
                          setStatus('');
                        }}
                        disabled={!residenceReadyForSelection || draft !== null || saving}
                      >
                        <svg
                          aria-hidden="true"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                        >
                          <path d="M12 5v14M5 12h14" />
                        </svg>
                      </button>
                      <GraphExpandButton
                        viewName="saved residence periods table"
                        targetSelector={`#${residenceHistoryPanelId}`}
                      />
                    </div>
                  </div>
                </th>
              </tr>
            </thead>
            <tbody>
              {residenceReadyForSelection && visibleResidences.length > 0 ? visibleResidences.map((residence, index) => {
                return (
                  <tr key={residence.id}>
                    <td>{residence.placeName}</td>
                    <td>{residence.fromYear}</td>
                    <td>{residence.toYear ?? 'Present'}</td>
                    <td>{residence.latitude.toFixed(6)}</td>
                    <td>{residence.longitude.toFixed(6)}</td>
                    <td>
                      <input
                        className="residence-annual-distance-input"
                        type="number"
                        min="0"
                        step="any"
                        aria-label={`Annual trip distance in kilometers for ${residence.placeName}`}
                        defaultValue={residence.tripDistancePerYearKm ?? ''}
                        disabled={!residenceReadyForSelection || draft !== null}
                        onBlur={(event) => saveAnnualDistance(
                          residence.id,
                          event.currentTarget.value,
                          residence.tripDistancePerYearKm,
                        )}
                      />
                    </td>
                    <td>
                      <div className="residence-history-actions">
                        <button
                          className="residence-history-icon-button move"
                          type="button"
                          aria-label={`Move ${residence.placeName} up`}
                          title={`Move ${residence.placeName} up`}
                          disabled={!residenceReadyForSelection || draft !== null || index === 0}
                          onClick={() => moveResidence(index, -1)}
                        >
                          <NavigationIcon name="move-up" />
                        </button>
                        <button
                          className="residence-history-icon-button move"
                          type="button"
                          aria-label={`Move ${residence.placeName} down`}
                          title={`Move ${residence.placeName} down`}
                          disabled={!residenceReadyForSelection || draft !== null || index === visibleResidences.length - 1}
                          onClick={() => moveResidence(index, 1)}
                        >
                          <NavigationIcon name="move-down" />
                        </button>
                        <button
                          className="residence-history-icon-button edit"
                          type="button"
                          aria-label={`Edit ${residence.placeName}`}
                          title={`Edit ${residence.placeName}`}
                          disabled={!residenceReadyForSelection || draft !== null}
                          onClick={() => {
                            setDraft(createDraft(residence));
                            setError('');
                            setStatus('');
                          }}
                        >
                          <NavigationIcon name="edit" />
                        </button>
                        <button
                          className="residence-history-icon-button delete"
                          type="button"
                          aria-label={`Delete ${residence.placeName}`}
                          title={`Delete ${residence.placeName}`}
                          disabled={!residenceReadyForSelection || draft !== null}
                          onClick={() => deleteResidence(residence)}
                        >
                          <NavigationIcon name="trash" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              }) : residenceReadyForSelection ? (
                <tr>
                  <td className="residence-history-empty" colSpan={7}>
                    No residence periods saved yet.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </div>
      <dialog
        ref={userPickerDialogRef}
        className="profile-dialog residence-user-picker-dialog"
        aria-labelledby={userPickerDialogTitleId}
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
      >
        <div className="profile-dialog-heading">
          <div>
            <h2 id={userPickerDialogTitleId}>Choose a user</h2>
            <p className="section-copy">Select an existing account from User management.</p>
          </div>
          <button
            className="profile-dialog-close"
            type="button"
            aria-label="Close user selection"
            onClick={() => userPickerDialogRef.current?.close()}
          >
            ×
          </button>
        </div>
        <ul className="residence-user-picker-list">
          {orderedUsers.map((user) => (
            <li key={user.id}>
              <button
                className="residence-user-picker-option"
                type="button"
                aria-pressed={selectedUserId === user.id}
                onClick={() => chooseResidenceUser(user.id)}
              >
                <span>
                  {user.name}
                  {user.active ? '' : ' (disabled)'}
                  {hiddenUserIdSet.has(user.id) ? ' (removed from this page)' : ''}
                </span>
                <span>{user.email}</span>
              </button>
            </li>
          ))}
        </ul>
      </dialog>
      <dialog
        ref={residenceDialogRef}
        className="profile-dialog residence-editor-dialog"
        aria-labelledby={residenceDialogTitleId}
        onClose={() => {
          if (draft) {
            setDraft(null);
            setError('');
            setStatus('');
          }
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
      >
        {draft && (
          <>
            <div className="profile-dialog-heading">
              <div>
                <h2 id={residenceDialogTitleId}>
                  {residences.some(({ id }) => id === draft.id) ? 'Edit residence' : 'Add residence'}
                  {` — ${residenceOwnerName}`}
                </h2>
              </div>
              <button
                className="profile-dialog-close"
                type="button"
                aria-label="Close residence form"
                onClick={() => residenceDialogRef.current?.close()}
              >
                ×
              </button>
            </div>
            <form className="residence-editor-form" onSubmit={saveResidence}>
              <div className="residence-period-fields">
                <label htmlFor="residence-place-name">
                  <span>Residence <span className="required-field-marker" aria-hidden="true">*</span></span>
                  <input
                    id="residence-place-name"
                    required
                    minLength={2}
                    maxLength={120}
                    value={draft.placeName}
                    onChange={(event) => updateDraft('placeName', event.currentTarget.value)}
                    placeholder="e.g. Addis Ababa"
                  />
                </label>
                <label htmlFor="residence-from-year">
                  <span>From year <span className="required-field-marker" aria-hidden="true">*</span></span>
                  <input
                    id="residence-from-year"
                    type="number"
                    min={1900}
                    max={9999}
                    step={1}
                    required
                    value={draft.fromYear}
                    onChange={(event) => updateDraft('fromYear', event.currentTarget.value)}
                  />
                </label>
                <label htmlFor="residence-to-year">
                  To year
                  <input
                    id="residence-to-year"
                    type="number"
                    min={draft.fromYear || 1900}
                    max={9999}
                    step={1}
                    value={draft.toYear}
                    onChange={(event) => updateDraft('toYear', event.currentTarget.value)}
                    placeholder="Present"
                  />
                </label>
                <label htmlFor="residence-latitude">
                  <span>Latitude <span className="required-field-marker" aria-hidden="true">*</span></span>
                  <input
                    id="residence-latitude"
                    type="number"
                    min={-90}
                    max={90}
                    step="any"
                    required
                    value={draft.latitude}
                    onChange={(event) => updateDraft('latitude', event.currentTarget.value)}
                    placeholder="e.g. 9.03"
                  />
                </label>
                <label htmlFor="residence-longitude">
                  <span>Longitude <span className="required-field-marker" aria-hidden="true">*</span></span>
                  <input
                    id="residence-longitude"
                    type="number"
                    min={-180}
                    max={180}
                    step="any"
                    required
                    value={draft.longitude}
                    onChange={(event) => updateDraft('longitude', event.currentTarget.value)}
                    placeholder="e.g. 38.74"
                  />
                </label>
                <label htmlFor="residence-trip-distance">
                  Trip distance by year (km)
                  <input
                    id="residence-trip-distance"
                    type="number"
                    min="0"
                    step="any"
                    value={draft.tripDistancePerYearKm}
                    onChange={(event) => updateDraft('tripDistancePerYearKm', event.currentTarget.value)}
                  />
                </label>
              </div>
              <div className="residence-editor-actions">
                <button
                  className="btn btn-secondary"
                  type="button"
                  onClick={useCurrentLocation}
                  disabled={readingLocation}
                >
                  {readingLocation ? 'Getting GPS...' : 'Use my current location'}
                </button>
                <div>
                  <button
                    className="btn btn-secondary"
                    type="button"
                    onClick={() => residenceDialogRef.current?.close()}
                  >
                    Cancel
                  </button>
                  <button className="btn" type="submit">Save residence</button>
                </div>
              </div>
              {error && <p className="error" role="alert">{error}</p>}
              {status && <p className="meta" role="status">{status}</p>}
            </form>
          </>
        )}
      </dialog>
      {!draft && error && <p className="error" role="alert">{error}</p>}
      {!draft && status && <p className="meta" role="status">{status}</p>}
    </div>
  );
}
