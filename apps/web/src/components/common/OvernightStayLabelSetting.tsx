'use client';

import { useEffect, useState, type FormEvent } from 'react';
import {
  DEFAULT_OVERNIGHT_STAY_LABEL,
  MAX_OVERNIGHT_STAY_LABEL_LENGTH,
  OVERNIGHT_STAY_LABEL_CHANGE_EVENT,
  OVERNIGHT_STAY_LABEL_STORAGE_KEY,
} from '@/lib/overnightStayLabel';

export function OvernightStayLabelSetting() {
  const [label, setLabel] = useState(DEFAULT_OVERNIGHT_STAY_LABEL);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');

  useEffect(() => {
    try {
      const savedLabel = window.localStorage.getItem(OVERNIGHT_STAY_LABEL_STORAGE_KEY);
      if (savedLabel?.trim()) setLabel(savedLabel.trim());
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not load the overview label.');
    } finally {
      setReady(true);
    }
  }, []);

  function saveLabel(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextLabel = label.trim();
    if (!nextLabel) {
      setError('Enter a label for the Tours Overview.');
      setStatus('');
      return;
    }

    try {
      window.localStorage.setItem(OVERNIGHT_STAY_LABEL_STORAGE_KEY, nextLabel);
      setLabel(nextLabel);
      window.dispatchEvent(new Event(OVERNIGHT_STAY_LABEL_CHANGE_EVENT));
      setError('');
      setStatus('Overview label saved.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not save the overview label.');
      setStatus('');
    }
  }

  function resetLabel() {
    try {
      window.localStorage.removeItem(OVERNIGHT_STAY_LABEL_STORAGE_KEY);
      setLabel(DEFAULT_OVERNIGHT_STAY_LABEL);
      window.dispatchEvent(new Event(OVERNIGHT_STAY_LABEL_CHANGE_EVENT));
      setError('');
      setStatus('Overview label reset.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not reset the overview label.');
      setStatus('');
    }
  }

  return (
    <form className="overview-label-setting" onSubmit={saveLabel}>
      <div>
        <h3>Overnight stays overview label</h3>
        <p className="meta">Change the label shown beside the bed-count metric in the Tours Overview.</p>
      </div>
      <label htmlFor="overnight-stay-overview-label">
        Tours Overview label
        <input
          id="overnight-stay-overview-label"
          type="text"
          required
          maxLength={MAX_OVERNIGHT_STAY_LABEL_LENGTH}
          value={label}
          disabled={!ready}
          onChange={(event) => {
            setLabel(event.currentTarget.value);
            setError('');
            setStatus('');
          }}
        />
      </label>
      <div className="overview-label-setting-actions">
        <button className="btn btn-primary" type="submit" disabled={!ready}>
          Save label
        </button>
        <button className="btn btn-secondary" type="button" disabled={!ready} onClick={resetLabel}>
          Reset to default
        </button>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      {status && <p className="success" role="status">{status}</p>}
    </form>
  );
}
