'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { ProfilePhoto } from '../common/ProfilePhoto';

const PHOTO_CROP_SIZE = 512;
const MAX_PHOTO_SIZE = 5 * 1024 * 1024;

function drawPhotoCrop(
  context: CanvasRenderingContext2D,
  image: ImageBitmap,
  zoom: number,
  horizontal: number,
  vertical: number,
  rotation: number,
) {
  const sideways = rotation === 90 || rotation === 270;
  const orientedWidth = sideways ? image.height : image.width;
  const orientedHeight = sideways ? image.width : image.height;
  const scale = Math.max(PHOTO_CROP_SIZE / orientedWidth, PHOTO_CROP_SIZE / orientedHeight) * zoom;
  const width = orientedWidth * scale;
  const height = orientedHeight * scale;
  const centerX = PHOTO_CROP_SIZE / 2 + (width - PHOTO_CROP_SIZE) * (0.5 - horizontal / 100);
  const centerY = PHOTO_CROP_SIZE / 2 + (height - PHOTO_CROP_SIZE) * (0.5 - vertical / 100);

  context.fillStyle = '#fff';
  context.fillRect(0, 0, PHOTO_CROP_SIZE, PHOTO_CROP_SIZE);
  context.save();
  context.translate(centerX, centerY);
  context.rotate(rotation * Math.PI / 180);
  context.drawImage(image, -image.width * scale / 2, -image.height * scale / 2, image.width * scale, image.height * scale);
  context.restore();
}

async function createCroppedPhoto(
  photo: File,
  zoom: number,
  horizontal: number,
  vertical: number,
  rotation: number,
) {
  const image = await createImageBitmap(photo);
  const canvas = document.createElement('canvas');
  canvas.width = PHOTO_CROP_SIZE;
  canvas.height = PHOTO_CROP_SIZE;
  const context = canvas.getContext('2d');
  if (!context) {
    image.close();
    throw new Error('Photo adjustment is unavailable in this browser.');
  }

  try {
    drawPhotoCrop(context, image, zoom, horizontal, vertical, rotation);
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

export function ExpandableUserPhoto({
  name,
  src,
  allowUpload = true,
}: {
  name: string;
  src: string;
  allowUpload?: boolean;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const previewRef = useRef<HTMLCanvasElement>(null);
  const [selectedPhoto, setSelectedPhoto] = useState<File | null>(null);
  const [cropZoom, setCropZoom] = useState(1);
  const [cropHorizontal, setCropHorizontal] = useState(50);
  const [cropVertical, setCropVertical] = useState(50);
  const [rotation, setRotation] = useState(0);
  const [photoVersion, setPhotoVersion] = useState<number>();
  const [photoError, setPhotoError] = useState('');
  const [photoSuccess, setPhotoSuccess] = useState(false);
  const [pending, setPending] = useState(false);
  const router = useRouter();
  const photoSrc = photoVersion ? `${src}?v=${photoVersion}` : src;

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
      drawPhotoCrop(context, decoded, cropZoom, cropHorizontal, cropVertical, rotation);
    }).catch((error: unknown) => {
      if (!cancelled) setPhotoError(error instanceof Error ? error.message : 'Could not preview this photo.');
    });

    return () => {
      cancelled = true;
      image?.close();
    };
  }, [selectedPhoto, cropZoom, cropHorizontal, cropVertical, rotation]);

  const uploadPhoto = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPhotoError('');
    setPhotoSuccess(false);
    const formData = new FormData(event.currentTarget);
    const photo = formData.get('photo');
    if (!(photo instanceof File) || photo.size === 0) {
      setPhotoError('Choose a photo to upload.');
      return;
    }
    if (photo.size > MAX_PHOTO_SIZE) {
      setPhotoError('Photo must be 5 MB or smaller.');
      return;
    }

    setPending(true);
    try {
      formData.set('photo', await createCroppedPhoto(
        photo,
        cropZoom,
        cropHorizontal,
        cropVertical,
        rotation,
      ));
      const response = await fetch(src, { method: 'POST', body: formData });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        const message = Array.isArray(result?.message) ? result.message.join(', ') : result?.message;
        setPhotoError(message ?? `Photo upload failed (${response.status}).`);
        return;
      }
      formRef.current?.reset();
      setSelectedPhoto(null);
      setCropZoom(1);
      setCropHorizontal(50);
      setCropVertical(50);
      setRotation(0);
      setPhotoVersion(Date.now());
      setPhotoSuccess(true);
      router.refresh();
    } catch (error) {
      setPhotoError(error instanceof Error ? error.message : 'Photo upload failed.');
    } finally {
      setPending(false);
    }
  };

  return (
    <>
      <button
        className="profile-photo-expand-trigger"
        type="button"
        aria-label={`Expand ${name}'s profile photo`}
        onClick={() => dialogRef.current?.showModal()}
      >
        <ProfilePhoto name={name} src={photoSrc} className="user-account-photo" />
      </button>
      <dialog
        ref={dialogRef}
        className="profile-photo-lightbox"
        aria-label={`${name}'s profile photo`}
        onClick={(event) => {
          const bounds = event.currentTarget.getBoundingClientRect();
          const outside =
            event.clientX < bounds.left ||
            event.clientX > bounds.right ||
            event.clientY < bounds.top ||
            event.clientY > bounds.bottom;
          if (outside) dialogRef.current?.close();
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
        {selectedPhoto ? (
          <canvas
            ref={previewRef}
            className="profile-photo profile-photo-lightbox-image profile-photo-crop-preview"
            width={PHOTO_CROP_SIZE}
            height={PHOTO_CROP_SIZE}
            aria-label="Cropped profile photo preview"
          />
        ) : (
          <ProfilePhoto name={name} src={photoSrc} className="profile-photo-lightbox-image" />
        )}
        {allowUpload && (
          <form ref={formRef} className="user-photo-upload-form" onSubmit={uploadPhoto}>
            <label>Upload photo<input
              name="photo"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(event) => {
                const photo = event.currentTarget.files?.[0] ?? null;
                setPhotoError('');
                setPhotoSuccess(false);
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
                setRotation(0);
              }}
            /></label>
            {selectedPhoto && (
              <div className="profile-crop-controls user-photo-crop-controls">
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
            )}
            {photoError && <p className="error" role="alert">{photoError}</p>}
            {photoSuccess && <p className="good" role="status">Profile photo updated.</p>}
            <button className="btn btn-secondary" type="submit" disabled={pending}>
              {pending ? 'Uploading…' : 'Upload photo'}
            </button>
          </form>
        )}
      </dialog>
    </>
  );
}
