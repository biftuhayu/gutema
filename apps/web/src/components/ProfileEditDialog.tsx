'use client';

import { useActionState, useEffect, useRef, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import type { FormState } from '@/lib/types';
import { ProfilePhoto } from './ProfilePhoto';
import { CurrentPasswordField } from './CurrentPasswordField';

const CROP_SIZE = 512;
const MAX_PHOTO_SIZE = 5 * 1024 * 1024;

function drawCroppedPhoto(
  context: CanvasRenderingContext2D,
  image: ImageBitmap,
  size: number,
  zoom: number,
  horizontal: number,
  vertical: number,
) {
  const scale = Math.max(size / image.width, size / image.height) * zoom;
  const width = image.width * scale;
  const height = image.height * scale;
  context.fillStyle = '#fff';
  context.fillRect(0, 0, size, size);
  context.drawImage(
    image,
    -(width - size) * horizontal / 100,
    -(height - size) * vertical / 100,
    width,
    height,
  );
}

async function createCroppedPhoto(photo: File, zoom: number, horizontal: number, vertical: number) {
  const image = await createImageBitmap(photo);
  const canvas = document.createElement('canvas');
  canvas.width = CROP_SIZE;
  canvas.height = CROP_SIZE;
  const context = canvas.getContext('2d');
  if (!context) {
    image.close();
    throw new Error('Photo crop is unavailable in this browser.');
  }

  drawCroppedPhoto(context, image, CROP_SIZE, zoom, horizontal, vertical);
  image.close();
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (result) => result ? resolve(result) : reject(new Error('Could not crop this photo.')),
      photo.type,
      0.92,
    );
  });
  const extension = photo.type === 'image/jpeg' ? 'jpg' : photo.type.split('/')[1];
  return new File([blob], `profile-photo.${extension}`, { type: blob.type });
}

export function ProfileEditDialog({
  action, name, email, photoUrl,
}: {
  action: (prev: FormState, data: FormData) => Promise<FormState>;
  name: string;
  email: string;
  photoUrl: string;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const [photoError, setPhotoError] = useState('');
  const [photoSuccess, setPhotoSuccess] = useState(false);
  const [photoPending, setPhotoPending] = useState(false);
  const [selectedPhoto, setSelectedPhoto] = useState<File | null>(null);
  const [cropZoom, setCropZoom] = useState(1);
  const [cropHorizontal, setCropHorizontal] = useState(50);
  const [cropVertical, setCropVertical] = useState(50);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const photoFormRef = useRef<HTMLFormElement>(null);
  const photoPreviewRef = useRef<HTMLCanvasElement>(null);
  const router = useRouter();

  useEffect(() => {
    if (!selectedPhoto) return;

    let cancelled = false;
    let image: ImageBitmap | undefined;
    createImageBitmap(selectedPhoto).then((decoded) => {
      image = decoded;
      if (cancelled) {
        decoded.close();
        return;
      }
      const canvas = photoPreviewRef.current;
      const context = canvas?.getContext('2d');
      if (!canvas || !context) {
        setPhotoError('Photo preview is unavailable in this browser.');
        return;
      }
      drawCroppedPhoto(context, decoded, canvas.width, cropZoom, cropHorizontal, cropVertical);
    }).catch((error: unknown) => {
      if (!cancelled) setPhotoError(error instanceof Error ? error.message : 'Could not preview this photo.');
    });

    return () => {
      cancelled = true;
      image?.close();
    };
  }, [selectedPhoto, cropZoom, cropHorizontal, cropVertical]);

  useEffect(() => {
    if (state?.ok) {
      dialogRef.current?.close();
      router.refresh();
    }
  }, [router, state]);

  const submitPhoto = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPhotoError('');
    setPhotoSuccess(false);
    setPhotoPending(true);
    try {
      if (!selectedPhoto) {
        setPhotoError('Choose a photo to upload.');
        return;
      }
      const croppedPhoto = await createCroppedPhoto(selectedPhoto, cropZoom, cropHorizontal, cropVertical);
      const formData = new FormData(event.currentTarget);
      formData.set('photo', croppedPhoto);
      const response = await fetch('/dashboard/profile/photo', {
        method: 'POST',
        body: formData,
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        const message = Array.isArray(result?.message) ? result.message.join(', ') : result?.message;
        setPhotoError(message ?? `Photo upload failed (${response.status}).`);
        return;
      }
      photoFormRef.current?.reset();
      setSelectedPhoto(null);
      setCropZoom(1);
      setCropHorizontal(50);
      setCropVertical(50);
      setPhotoSuccess(true);
      router.refresh();
    } catch (error) {
      setPhotoError(error instanceof Error ? error.message : 'Photo upload failed.');
    } finally {
      setPhotoPending(false);
    }
  };

  return (
    <>
      <button className="btn" type="button" onClick={() => dialogRef.current?.showModal()}>Edit profile</button>
      <dialog ref={dialogRef} className="profile-dialog" aria-labelledby="profile-dialog-title">
        <div className="profile-dialog-heading">
          <div>
            <p className="eyebrow">ACCOUNT</p>
            <h2 id="profile-dialog-title">Edit profile</h2>
          </div>
          <button className="profile-dialog-close" type="button" aria-label="Close" onClick={() => dialogRef.current?.close()}>×</button>
        </div>
        <form ref={photoFormRef} onSubmit={submitPhoto} className="profile-photo-form">
          {selectedPhoto
            ? <canvas ref={photoPreviewRef} className="profile-photo profile-photo-crop-preview" width={CROP_SIZE} height={CROP_SIZE} aria-label="Cropped profile photo preview" />
            : <ProfilePhoto name={name} src={photoUrl} />}
          <div className="stack">
            <label>Profile photo<input
              name="photo"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              required
              onChange={(event) => {
                setPhotoError('');
                setPhotoSuccess(false);
                const photo = event.currentTarget.files?.[0] ?? null;
                if (photo && photo.size > MAX_PHOTO_SIZE) {
                  setPhotoError('Photo must be 5 MB or smaller.');
                  event.currentTarget.value = '';
                  setSelectedPhoto(null);
                  return;
                }
                setSelectedPhoto(photo);
                setCropZoom(1);
                setCropHorizontal(50);
                setCropVertical(50);
              }}
            /></label>
            <p className="meta">JPEG, PNG, or WebP. Maximum 5 MB.</p>
            {selectedPhoto && (
              <div className="profile-crop-controls" aria-label="Adjust photo crop">
                <p className="meta">Adjust the crop to frame your photo.</p>
                <label>Zoom
                  <input type="range" min="1" max="3" step="0.05" value={cropZoom} onChange={(event) => setCropZoom(Number(event.currentTarget.value))} />
                </label>
                <label>Horizontal position
                  <input type="range" min="0" max="100" value={cropHorizontal} onChange={(event) => setCropHorizontal(Number(event.currentTarget.value))} />
                </label>
                <label>Vertical position
                  <input type="range" min="0" max="100" value={cropVertical} onChange={(event) => setCropVertical(Number(event.currentTarget.value))} />
                </label>
              </div>
            )}
            {photoError && <p className="error" role="alert">{photoError}</p>}
            {photoSuccess && <p className="good" role="status">Profile photo updated.</p>}
            <CurrentPasswordField />
            <button className="btn btn-secondary" type="submit" disabled={photoPending}>{photoPending ? 'Uploading…' : 'Upload photo'}</button>
          </div>
        </form>
        <form action={formAction} className="stack">
          <label>Name<input name="name" required minLength={2} defaultValue={name} /></label>
          <label>Email<input name="email" type="email" required defaultValue={email} /></label>
          <CurrentPasswordField />
          <label>New password<input name="password" type="password" minLength={8} autoComplete="new-password" placeholder="Leave blank to keep current password" /></label>
          {state?.error && <p className="error" role="alert">{state.error}</p>}
          <div className="profile-dialog-actions">
            <button className="btn btn-secondary" type="button" onClick={() => dialogRef.current?.close()}>Cancel</button>
            <button className="btn" type="submit" disabled={pending}>{pending ? 'Saving…' : 'Save changes'}</button>
          </div>
        </form>
      </dialog>
    </>
  );
}
