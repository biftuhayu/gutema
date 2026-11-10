'use client';

import { useRef } from 'react';
import { ProfilePhoto } from './ProfilePhoto';

export function ExpandableUserPhoto({ name, src }: { name: string; src: string }) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  return (
    <>
      <button
        className="profile-photo-expand-trigger"
        type="button"
        aria-label={`Expand ${name}'s profile photo`}
        onClick={() => dialogRef.current?.showModal()}
      >
        <ProfilePhoto name={name} src={src} className="user-account-photo" />
      </button>
      <dialog
        ref={dialogRef}
        className="profile-photo-lightbox"
        aria-label={`${name}'s profile photo`}
        onClick={(event) => {
          if (event.target === event.currentTarget) dialogRef.current?.close();
        }}
      >
        <button
          className="profile-dialog-close"
          type="button"
          aria-label="Close photo"
          onClick={() => dialogRef.current?.close()}
        >
          ×
        </button>
        <ProfilePhoto name={name} src={src} className="profile-photo-lightbox-image" />
      </dialog>
    </>
  );
}
