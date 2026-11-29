'use client';

import { useCallback, useEffect, useRef } from 'react';
import { ActionForm } from '@/components/common/ActionForm';
import { CurrencyInput } from '@/components/common/CurrencyInput';
import type { Resource } from '@app/types';
import { createTour } from '@/app/dashboard/actions';

export function PlanTourDialog({ resources }: { resources: Resource[] }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const returnHash = useRef('#visited');
  const closeDialog = useCallback(() => dialogRef.current?.close(), []);
  const seenResourceNames = new Set<string>();
  const uniqueResources = resources.filter((resource) => {
    const name = resource.name.trim().toLowerCase();
    if (seenResourceNames.has(name)) return false;
    seenResourceNames.add(name);
    return true;
  });

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (window.location.hash && window.location.hash !== '#plan-a-tour') {
      returnHash.current = window.location.hash;
    }

    const syncDialog = () => {
      const hash = window.location.hash;
      if (hash === '#plan-a-tour') {
        if (!dialog.open) dialog.showModal();
        return;
      }

      returnHash.current = hash || '#visited';
      if (dialog.open) dialog.close();
    };
    const restoreHash = () => {
      if (window.location.hash === '#plan-a-tour') {
        window.history.replaceState(null, '', returnHash.current);
      }
    };

    syncDialog();
    window.addEventListener('hashchange', syncDialog);
    dialog.addEventListener('close', restoreHash);
    return () => {
      window.removeEventListener('hashchange', syncDialog);
      dialog.removeEventListener('close', restoreHash);
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      id="plan-a-tour"
      className="profile-dialog plan-tour-dialog"
      aria-labelledby="plan-tour-dialog-title"
      onClick={(event) => {
        const bounds = event.currentTarget.getBoundingClientRect();
        if (
          event.clientX < bounds.left ||
          event.clientX > bounds.right ||
          event.clientY < bounds.top ||
          event.clientY > bounds.bottom
        ) {
          closeDialog();
        }
      }}
    >
      <div className="profile-dialog-heading">
        <h2 id="plan-tour-dialog-title">Plan a tour</h2>
        <button
          className="profile-dialog-close"
          type="button"
          aria-label="Close"
          onClick={closeDialog}
        >
          ×
        </button>
      </div>
      <ActionForm
        action={createTour}
        submit="Create tour"
        className="stack plan-tour-form"
        onSuccess={closeDialog}
      >
        <div className="grid">
          <label>Name<input name="name" required minLength={2} /></label>
          <label>Destination<input name="destination" required minLength={2} /></label>
          <label>Start date<input name="startDate" type="date" required /></label>
          <label>End date<input name="endDate" type="date" required /></label>
          <label>Price per person<CurrencyInput name="price" type="number" min={0} step="0.01" defaultValue={0} /></label>
          <label>Capacity<input name="capacity" type="number" min={0} defaultValue={0} /></label>
        </div>
        <label>Description<input name="description" /></label>
        {uniqueResources.length > 0 && (
          <fieldset className="check" style={{ border: 0, padding: 0, margin: 0 }}>
            <legend className="meta">Resources for this tour</legend>
            {uniqueResources.map((resource) => (
              <label key={resource.id}>
                <input type="checkbox" name="resourceIds" value={resource.id} />
                {resource.name}
              </label>
            ))}
          </fieldset>
        )}
      </ActionForm>
    </dialog>
  );
}
