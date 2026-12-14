'use client';

import { useActionState, useCallback, useEffect, useRef, useState } from 'react';
import type { FormState } from '@app/types';

const CROP_SIZE = 512;

function drawAdjustedPhoto(
  context: CanvasRenderingContext2D,
  image: ImageBitmap,
  size: number,
  zoom: number,
  horizontal: number,
  vertical: number,
  rotation: number,
) {
  const sideways = rotation === 90 || rotation === 270;
  const orientedWidth = sideways ? image.height : image.width;
  const orientedHeight = sideways ? image.width : image.height;
  const scale = Math.max(size / orientedWidth, size / orientedHeight) * zoom;
  const width = orientedWidth * scale;
  const height = orientedHeight * scale;
  const centerX = size / 2 + (width - size) * (0.5 - horizontal / 100);
  const centerY = size / 2 + (height - size) * (0.5 - vertical / 100);

  context.fillStyle = '#fff';
  context.fillRect(0, 0, size, size);
  context.save();
  context.translate(centerX, centerY);
  context.rotate(rotation * Math.PI / 180);
  context.drawImage(image, -image.width * scale / 2, -image.height * scale / 2, image.width * scale, image.height * scale);
  context.restore();
}

async function createAdjustedPhoto(
  photo: File,
  zoom: number,
  horizontal: number,
  vertical: number,
  rotation: number,
) {
  const image = await createImageBitmap(photo);
  const canvas = document.createElement('canvas');
  canvas.width = CROP_SIZE;
  canvas.height = CROP_SIZE;
  const context = canvas.getContext('2d');
  if (!context) {
    image.close();
    throw new Error('Photo adjustment is unavailable in this browser.');
  }

  try {
    drawAdjustedPhoto(context, image, CROP_SIZE, zoom, horizontal, vertical, rotation);
  } finally {
    image.close();
  }
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (result) => result ? resolve(result) : reject(new Error('Could not adjust this photo.')),
      photo.type,
      0.92,
    );
  });
  const extension = blob.type === 'image/jpeg' ? 'jpg' : blob.type.split('/')[1] || 'png';
  return new File([blob], `profile-photo.${extension}`, { type: blob.type });
}

export function RegisterAccountForm({
  action,
  onSuccess,
}: {
  action: (prev: FormState, data: FormData) => Promise<FormState>;
  onSuccess?: () => void;
}) {
  const [selectedPhoto, setSelectedPhoto] = useState<File | null>(null);
  const [photoError, setPhotoError] = useState('');
  const [cropZoom, setCropZoom] = useState(1);
  const [cropHorizontal, setCropHorizontal] = useState(50);
  const [cropVertical, setCropVertical] = useState(50);
  const [rotation, setRotation] = useState(0);
  const previewRef = useRef<HTMLCanvasElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  const submitRegistration = useCallback(async (previous: FormState, data: FormData) => {
    const photo = data.get('photo');
    if (photo instanceof File && photo.size > 0) {
      try {
        data.set('photo', await createAdjustedPhoto(photo, cropZoom, cropHorizontal, cropVertical, rotation));
      } catch (error) {
        return { error: error instanceof Error ? error.message : 'Could not adjust this photo.' };
      }
    }
    return action(previous, data);
  }, [action, cropHorizontal, cropVertical, cropZoom, rotation]);
  const [state, formAction, pending] = useActionState(submitRegistration, undefined);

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
      const canvas = previewRef.current;
      const context = canvas?.getContext('2d');
      if (!canvas || !context) {
        setPhotoError('Photo preview is unavailable in this browser.');
        return;
      }
      drawAdjustedPhoto(context, decoded, canvas.width, cropZoom, cropHorizontal, cropVertical, rotation);
    }).catch((error: unknown) => {
      if (!cancelled) setPhotoError(error instanceof Error ? error.message : 'Could not preview this photo.');
    });

    return () => {
      cancelled = true;
      image?.close();
    };
  }, [selectedPhoto, cropZoom, cropHorizontal, cropVertical, rotation]);

  useEffect(() => {
    if (!state?.ok) return;
    formRef.current?.reset();
    setSelectedPhoto(null);
    setCropZoom(1);
    setCropHorizontal(50);
    setCropVertical(50);
    setRotation(0);
    setPhotoError('');
    onSuccess?.();
  }, [onSuccess, state]);

  return (
    <form ref={formRef} action={formAction} className="stack register-account-form">
      <div className="grid">
        <label>
          <span>Name <span className="required-field-marker" aria-hidden="true">*</span></span>
          <input name="name" required minLength={2} />
        </label>
        <label>
          <span>Email <span className="required-field-marker" aria-hidden="true">*</span></span>
          <input name="email" type="email" required />
        </label>
        <label>
          <span>Temporary password <span className="required-field-marker" aria-hidden="true">*</span></span>
          <input name="password" type="password" minLength={8} required autoComplete="new-password" />
        </label>
        <label>Role
          <select name="role" defaultValue="operator"><option value="operator">Operator</option><option value="admin">Admin</option></select>
        </label>
        <div className="register-photo-field">
          <label>Profile photo<input
            name="photo"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(event) => {
              const photo = event.currentTarget.files?.[0] ?? null;
              setPhotoError('');
              setSelectedPhoto(photo);
              setCropZoom(1);
              setCropHorizontal(50);
              setCropVertical(50);
              setRotation(0);
            }}
          /></label>
        </div>
      </div>
      {selectedPhoto && (
        <div className="register-photo-adjustments">
          <canvas ref={previewRef} className="profile-photo profile-photo-crop-preview" width={CROP_SIZE} height={CROP_SIZE} aria-label="Adjusted profile photo preview" />
          <div className="profile-crop-controls">
            <p className="meta">Adjust the crop and rotation before creating the account.</p>
            <label>Zoom
              <input type="range" min="1" max="3" step="0.05" value={cropZoom} onChange={(event) => setCropZoom(Number(event.currentTarget.value))} />
            </label>
            <label>Horizontal position
              <input type="range" min="0" max="100" value={cropHorizontal} onChange={(event) => setCropHorizontal(Number(event.currentTarget.value))} />
            </label>
            <label>Vertical position
              <input type="range" min="0" max="100" value={cropVertical} onChange={(event) => setCropVertical(Number(event.currentTarget.value))} />
            </label>
            <div className="slider-photo-rotation-controls" aria-label="Photo rotation">
              <span>Rotation: {rotation}°</span>
              <button
                className="btn btn-secondary"
                type="button"
                aria-label="Rotate photo left"
                onClick={() => setRotation((current) => (current + 270) % 360)}
              >
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4.5 8A7.5 7.5 0 1 1 5 16" />
                  <path d="M4.5 3.5V8H9" />
                </svg>
              </button>
              <button
                className="btn btn-secondary"
                type="button"
                aria-label="Rotate photo right"
                onClick={() => setRotation((current) => (current + 90) % 360)}
              >
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M19.5 8A7.5 7.5 0 1 0 19 16" />
                  <path d="M19.5 3.5V8H15" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      )}
      {photoError && <p className="error" role="alert">{photoError}</p>}
      {state?.error && <p className="error" role="alert">{state.error}</p>}
      <button className="btn" disabled={pending}>{pending ? 'Saving…' : 'Create account'}</button>
    </form>
  );
}
