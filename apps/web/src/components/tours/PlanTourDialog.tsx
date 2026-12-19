'use client';

import { useCallback, useEffect, useRef } from 'react';
import { ActionForm } from '@/components/common/ActionForm';
import { CurrencyInput } from '@/components/common/CurrencyInput';
import type { Resource } from '@app/types';
import { createTour } from '@/app/dashboard/actions';

export function PlanTourDialog({ resources }: { resources: Resource[] }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const restoreVisitedSection = useCallback(() => {
    if (window.location.pathname === '/dashboard/tours' && window.location.hash === '#visited') return;
    const oldURL = window.location.href;
    const visitedURL = `${window.location.origin}/dashboard/tours#visited`;
    window.history.replaceState(null, '', visitedURL);
    window.dispatchEvent(new HashChangeEvent('hashchange', {
      oldURL,
      newURL: window.location.href,
    }));
  }, []);
  const closeDialog = useCallback(() => {
    dialogRef.current?.close();
    restoreVisitedSection();
  }, [restoreVisitedSection]);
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

    const syncDialog = () => {
      const hash = window.location.hash;
      if (hash === '#plan-a-tour') {
        if (!dialog.open) dialog.showModal();
        return;
      }

      if (dialog.open) dialog.close();
    };
    syncDialog();
    window.addEventListener('hashchange', syncDialog);
    dialog.addEventListener('close', restoreVisitedSection);
    return () => {
      window.removeEventListener('hashchange', syncDialog);
      dialog.removeEventListener('close', restoreVisitedSection);
    };
  }, [restoreVisitedSection]);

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
          <label>
            <span>Departure<span className="required-field-marker" aria-hidden="true">*</span></span>
            <input name="departure" required minLength={2} />
          </label>
          <label>
            <span>Destination<span className="required-field-marker" aria-hidden="true">*</span></span>
            <input name="destination" required minLength={2} />
          </label>
          <label>
            <span>Start date<span className="required-field-marker" aria-hidden="true">*</span></span>
            <input name="startDate" type="date" required />
          </label>
          <label>
            <span>End date<span className="required-field-marker" aria-hidden="true">*</span></span>
            <input name="endDate" type="date" required />
          </label>
          <label>Estimation Expence<CurrencyInput name="price" type="number" min={0} step="0.01" defaultValue={0} /></label>
        </div>
        <label>Description<textarea name="description" rows={3} /></label>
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
