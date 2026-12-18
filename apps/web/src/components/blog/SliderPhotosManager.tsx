'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import type { SliderAudience, SliderPhoto, SliderPhotoFitMode } from '@app/types';

type PhotoCaption = { title: string; description: string; cropX: number; cropY: number; rotation: number; fitMode: SliderPhotoFitMode };

function PhotoFitControls({ fitMode, onChange }: { fitMode: SliderPhotoFitMode; onChange: (fitMode: SliderPhotoFitMode) => void }) {
  return (
    <div className="slider-photo-fit-controls" role="group" aria-label="Photo fit">
      <span>Photo fit:</span>
      <button className={fitMode === 'fit' ? 'btn' : 'btn btn-secondary'} type="button" aria-pressed={fitMode === 'fit'} onClick={() => onChange('fit')}>
        Fit entire photo
      </button>
      <button className={fitMode === 'fill' ? 'btn' : 'btn btn-secondary'} type="button" aria-pressed={fitMode === 'fill'} onClick={() => onChange('fill')}>
        Fill frame
      </button>
    </div>
  );
}

async function optimizePhoto(file: File): Promise<File> {
  if (typeof createImageBitmap !== 'function') return file;

  const image = await createImageBitmap(file);
  try {
    const scale = Math.min(1, 1920 / Math.max(image.width, image.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    const context = canvas.getContext('2d');
    if (!context) return file;
    context.drawImage(image, 0, 0, canvas.width, canvas.height);

    const optimized = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob(resolve, 'image/webp', 0.82);
    });
    if (!optimized || optimized.size >= file.size) return file;

    const filename = file.name.replace(/\.[^.]+$/, '') || 'slider-photo';
    return new File([optimized], `${filename}.webp`, { type: optimized.type, lastModified: file.lastModified });
  } finally {
    image.close();
  }
}

export function SliderPhotosManager({ slides, audience }: { slides: SliderPhoto[]; audience: SliderAudience }) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [captions, setCaptions] = useState<PhotoCaption[]>([]);
  const [edits, setEdits] = useState<Record<string, PhotoCaption>>({});
  const [pending, setPending] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [pinningId, setPinningId] = useState<string | null>(null);
  const [reordering, setReordering] = useState(false);
  const previewUrls = useMemo(() => files.map((file) => URL.createObjectURL(file)), [files]);
  const orderedSlides = slides;

  useEffect(() => () => previewUrls.forEach((url) => URL.revokeObjectURL(url)), [previewUrls]);
  useEffect(() => {
    setEdits(Object.fromEntries(slides.map((slide) => [
      slide.id,
      { title: slide.photoTitle, description: slide.photoDescription, cropX: slide.cropX, cropY: slide.cropY, rotation: slide.rotation, fitMode: slide.fitMode },
    ])));
  }, [slides]);

  const selectFiles = (event: ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(event.target.files ?? []);
    setFiles(selected);
    setCaptions(selected.map((file) => ({
      title: file.name.replace(/\.[^.]+$/, '').slice(0, 160),
      description: '',
      cropX: 50,
      cropY: 50,
      rotation: 0,
      fitMode: audience === 'dashboard' ? 'fill' : 'fit',
    })));
    setError('');
    setSuccess('');
  };

  const updateCaption = (index: number, patch: Partial<PhotoCaption>) => {
    setCaptions((current) => current.map((caption, itemIndex) =>
      itemIndex === index ? { ...caption, ...patch } : caption,
    ));
  };

  const moveSelectedPhoto = (index: number, offset: -1 | 1) => {
    const targetIndex = index + offset;
    if (pending || targetIndex < 0 || targetIndex >= files.length) return;

    setFiles((current) => {
      const reordered = [...current];
      [reordered[index], reordered[targetIndex]] = [
        reordered[targetIndex],
        reordered[index],
      ];
      return reordered;
    });
    setCaptions((current) => {
      const reordered = [...current];
      [reordered[index], reordered[targetIndex]] = [
        reordered[targetIndex],
        reordered[index],
      ];
      return reordered;
    });
  };

  const updateSlide = (slideId: string, patch: Partial<PhotoCaption>) => {
    setEdits((current) => ({
      ...current,
      [slideId]: { ...current[slideId], ...patch },
    }));
  };

  const upload = async () => {
    if (files.length === 0) {
      setError('Select one or more photos to upload.');
      return;
    }
    if (files.length > 10) {
      setError('Select up to 10 photos at a time.');
      return;
    }
    const missingCaption = captions.findIndex((caption) =>
      !caption.title.trim() || caption.title.length > 160 || caption.description.length > 2000,
    );
    if (missingCaption >= 0) {
      setError(`Add a title and a description of 2000 characters or fewer for photo ${missingCaption + 1}.`);
      return;
    }

    setPending(true);
    setError('');
    setSuccess('');
    setUploadProgress(null);
    try {
      const optimizedFiles = await Promise.all(files.map(optimizePhoto));
      if (optimizedFiles.some((file) => file.size > 5 * 1024 * 1024)) {
        setError('Each optimized photo must be 5 MB or smaller.');
        return;
      }
      if (optimizedFiles.reduce((total, file) => total + file.size, 0) > 12 * 1024 * 1024) {
        setError('Optimized photos must total 12 MB or less.');
        return;
      }

      const body = new FormData();
      // The API lists newest IDs first, so reverse each batch to preserve its selected order.
      [...optimizedFiles].reverse().forEach((file) => body.append('photos', file));
      body.append('captions', JSON.stringify([...captions].reverse()));
      body.append('audience', audience);
      const result = await new Promise<{ ok: boolean; status: number; message?: string }>((resolve, reject) => {
        const request = new XMLHttpRequest();
        request.open('POST', '/dashboard/blog/slider/photos');
        request.timeout = 125_000;
        request.upload.onprogress = (event) => {
          if (event.lengthComputable) setUploadProgress(Math.round((event.loaded / event.total) * 100));
        };
        request.onerror = () => reject(new Error('Photo upload failed. Check your connection and try again.'));
        request.ontimeout = () => reject(new Error('Photo upload timed out before the server confirmed it.'));
        request.onload = () => {
          let response: { message?: string | string[] } | null = null;
          try {
            response = JSON.parse(request.responseText);
          } catch {
            response = null;
          }
          const message = Array.isArray(response?.message) ? response.message.join(', ') : response?.message;
          resolve({ ok: request.status >= 200 && request.status < 300, status: request.status, message });
        };
        request.send(body);
      });
      if (!result.ok) {
        setError(result.message ?? `Photo upload failed (${result.status}).`);
        return;
      }
      setFiles([]);
      setCaptions([]);
      if (fileInputRef.current) fileInputRef.current.value = '';
      setUploadProgress(null);
      const location = audience === 'dashboard' ? 'dashboard' : 'homepage';
      setSuccess(`${files.length} photo${files.length === 1 ? '' : 's'} added to the ${location} slider.`);
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Photo upload failed.');
    } finally {
      setPending(false);
      setUploadProgress(null);
    }
  };

  const savePhoto = async (slide: SliderPhoto) => {
    const caption = edits[slide.id];
    if (!caption?.title.trim() || caption.title.length > 160 || caption.description.length > 2000) {
      setError('Photo titles are required (160 characters max); descriptions may be up to 2000 characters.');
      return;
    }
    setSavingId(slide.id);
    setError('');
    setSuccess('');
    try {
      const response = await fetch(`/dashboard/blog/slider/photos/${encodeURIComponent(slide.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(caption),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        const message = Array.isArray(result?.message) ? result.message.join(', ') : result?.message;
        setError(message ?? `Photo update failed (${response.status}).`);
        return;
      }
      setSuccess('Photo details saved.');
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Photo update failed.');
    } finally {
      setSavingId(null);
    }
  };

  const togglePinnedPhoto = async (slide: SliderPhoto) => {
    if (slide.photoId === null) return;
    setPinningId(slide.id);
    setError('');
    setSuccess('');
    try {
      const response = await fetch(`/dashboard/blog/slider/photos/${encodeURIComponent(slide.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: slide.photoTitle,
          description: slide.photoDescription,
          cropX: slide.cropX,
          cropY: slide.cropY,
          rotation: slide.rotation,
          fitMode: slide.fitMode,
          isPinned: !slide.isPinned,
        }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        const message = Array.isArray(result?.message) ? result.message.join(', ') : result?.message;
        setError(message ?? `Photo pin update failed (${response.status}).`);
        return;
      }
      setSuccess(slide.isPinned ? 'Photo unpinned.' : 'Photo pinned to the top.');
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Photo pin update failed.');
    } finally {
      setPinningId(null);
    }
  };

  const moveSlide = async (slide: SliderPhoto, slideIndex: number, offset: -1 | 1) => {
    const targetIndex = slideIndex + offset;
    if (
      targetIndex < 0 ||
      targetIndex >= orderedSlides.length ||
      orderedSlides[slideIndex].isPinned !== orderedSlides[targetIndex].isPinned
    ) {
      return;
    }

    const reorderedSlides = [...orderedSlides];
    [reorderedSlides[slideIndex], reorderedSlides[targetIndex]] = [
      reorderedSlides[targetIndex],
      reorderedSlides[slideIndex],
    ];
    setReordering(true);
    setError('');
    setSuccess('');
    try {
      const response = await fetch('/dashboard/blog/slider/order', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          audience,
          ids: reorderedSlides.map(({ id }) => id),
        }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        const message = Array.isArray(result?.message)
          ? result.message.join(', ')
          : result?.message;
        setError(message ?? `Slide order update failed (${response.status}).`);
        return;
      }
      setSuccess(`“${slide.photoTitle}” moved ${offset < 0 ? 'up' : 'down'}.`);
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Slide order update failed.');
    } finally {
      setReordering(false);
    }
  };

  const removePhoto = async (slide: SliderPhoto) => {
    setRemovingId(slide.id);
    setError('');
    setSuccess('');
    try {
      const response = await fetch(`/dashboard/blog/slider/photos/${encodeURIComponent(slide.id)}`, { method: 'DELETE' });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        const message = Array.isArray(result?.message) ? result.message.join(', ') : result?.message;
        setError(message ?? `Photo removal failed (${response.status}).`);
        return;
      }
      setSuccess('Photo removed from the slides.');
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Photo removal failed.');
    } finally {
      setRemovingId(null);
    }
  };

  return (
    <div className="slider-photos-manager">
      <div className="slider-photo-picker">
        <input
          ref={fileInputRef}
          className="slider-photo-picker-input"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          disabled={pending}
          aria-hidden="true"
          tabIndex={-1}
          onChange={selectFiles}
        />
        <span className="slider-photo-picker-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 16V4m0 0L7.5 8.5M12 4l4.5 4.5" />
            <path d="M5 13v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5" />
          </svg>
        </span>
        <span className="slider-photo-picker-copy">
          <strong>Add {audience === 'dashboard' ? 'dashboard' : 'homepage'} slide photos</strong>
          <small>Choose up to 10 JPEG, PNG, or WebP images to add to your slider.</small>
          <button
            className="slider-photo-picker-button"
            type="button"
            disabled={pending}
            onClick={() => fileInputRef.current?.click()}
          >
            Choose photos
          </button>
        </span>
      </div>
      {files.length > 0 && (
        <div className="slider-photo-caption-list">
          {files.map((file, index) => (
            <div className="slider-photo-caption" key={`${file.name}-${file.lastModified}-${index}`}>
              <div className="slider-photo-preview-frame">
                <img
                  className="slider-photo-preview"
                  src={previewUrls[index]}
                  alt={`Selected photo ${index + 1}`}
                  data-fit-mode={captions[index]?.fitMode ?? 'fit'}
                  data-rotation={captions[index]?.rotation ?? 0}
                  style={{
                    objectFit: captions[index]?.fitMode === 'fill' ? 'cover' : 'contain',
                    objectPosition: `${captions[index]?.fitMode === 'fill' ? captions[index].cropX : 100}% ${captions[index]?.cropY ?? 50}%`,
                  }}
                />
              </div>
              <div className="slider-photo-caption-fields">
                <strong>{file.name}</strong>
                <label>Photo title
                  <input value={captions[index]?.title ?? ''} maxLength={160} onChange={(event) => updateCaption(index, { title: event.target.value })} />
                </label>
                <label>Photo description
                  <textarea value={captions[index]?.description ?? ''} maxLength={2000} rows={2} onChange={(event) => updateCaption(index, { description: event.target.value })} />
                </label>
                <div className="slider-photo-crop-controls">
                  <label>Horizontal crop
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={captions[index]?.fitMode === 'fit' ? 100 : captions[index]?.cropX ?? 50}
                      disabled={captions[index]?.fitMode === 'fit'}
                      onChange={(event) => updateCaption(index, { cropX: Number(event.target.value) })}
                    />
                    <output>{captions[index]?.fitMode === 'fit' ? 'Right' : `${captions[index]?.cropX ?? 50}%`}</output>
                  </label>
                  <label>Vertical crop
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={captions[index]?.cropY ?? 50}
                      onChange={(event) => updateCaption(index, { cropY: Number(event.target.value) })}
                    />
                    <output>{captions[index]?.cropY ?? 50}%</output>
                  </label>
                </div>
                <PhotoFitControls
                  fitMode={captions[index]?.fitMode ?? 'fit'}
                  onChange={(fitMode) => updateCaption(index, { fitMode })}
                />
                <div className="slider-photo-rotation-controls" aria-label="Photo rotation">
                  <span>Rotation: {captions[index]?.rotation ?? 0}°</span>
                  <button
                    className="btn btn-secondary"
                    type="button"
                    aria-label={`Rotate selected photo ${index + 1} counterclockwise`}
                    onClick={() => updateCaption(index, { rotation: ((captions[index]?.rotation ?? 0) + 270) % 360 })}
                  >
                    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M4.5 8A7.5 7.5 0 1 1 5 16" />
                      <path d="M4.5 3.5V8H9" />
                    </svg>
                  </button>
                  <button
                    className="btn btn-secondary"
                    type="button"
                    aria-label={`Rotate selected photo ${index + 1} clockwise`}
                    onClick={() => updateCaption(index, { rotation: ((captions[index]?.rotation ?? 0) + 90) % 360 })}
                  >
                    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M19.5 8A7.5 7.5 0 1 0 19 16" />
                      <path d="M19.5 3.5V8H15" />
                    </svg>
                  </button>
                </div>
                <div className="slider-photo-actions">
                  <div
                    className="slider-photo-order-actions"
                    role="group"
                    aria-label={`Reorder selected photo ${file.name}`}
                  >
                    <button
                      className="btn btn-secondary"
                      type="button"
                      aria-label={`Move ${file.name} up`}
                      title="Move up"
                      disabled={pending || index === 0}
                      onClick={() => moveSelectedPhoto(index, -1)}
                    >
                      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                        <path d="m6 14 6-6 6 6" />
                      </svg>
                    </button>
                    <button
                      className="btn btn-secondary"
                      type="button"
                      aria-label={`Move ${file.name} down`}
                      title="Move down"
                      disabled={pending || index === files.length - 1}
                      onClick={() => moveSelectedPhoto(index, 1)}
                    >
                      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                        <path d="m6 10 6 6 6-6" />
                      </svg>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
          <button className="btn" type="button" onClick={upload} disabled={pending}>
            {pending ? 'Uploading photos…' : `Upload ${files.length} photo${files.length === 1 ? '' : 's'}`}
          </button>
          {pending && uploadProgress !== null && (
            <div className="slider-upload-progress" role="status">
              <progress max={100} value={uploadProgress} />
              <span>Uploading photos… {uploadProgress}%</span>
            </div>
          )}
        </div>
      )}
      {slides.length > 0 ? (
        <div className="slider-saved-photos">
          {orderedSlides.map((slide, slideIndex) => (
            <article key={slide.id} className="slider-saved-photo">
              <div className="slider-photo-thumbnail-frame">
                <img
                  className="slider-photo-thumbnail"
                  src={slide.photoUrl}
                  alt={edits[slide.id]?.title ?? slide.photoTitle}
                  data-fit-mode={edits[slide.id]?.fitMode ?? slide.fitMode}
                  data-rotation={edits[slide.id]?.rotation ?? slide.rotation}
                  style={{
                    objectFit: edits[slide.id]?.fitMode === 'fill' ? 'cover' : 'contain',
                    objectPosition: `${edits[slide.id]?.fitMode === 'fill' ? edits[slide.id].cropX : 100}% ${edits[slide.id]?.cropY ?? slide.cropY}%`,
                  }}
                />
              </div>
              <div className="slider-photo-details">
                <label>Photo title
                  <input
                    value={edits[slide.id]?.title ?? slide.photoTitle}
                    maxLength={160}
                    onChange={(event) => updateSlide(slide.id, { title: event.target.value })}
                  />
                </label>
                <label>Photo description
                  <textarea
                    value={edits[slide.id]?.description ?? slide.photoDescription}
                    maxLength={2000}
                    rows={2}
                    onChange={(event) => updateSlide(slide.id, { description: event.target.value })}
                  />
                </label>
                <div className="slider-photo-crop-controls">
                  <label>Horizontal crop
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={edits[slide.id]?.fitMode === 'fit' ? 100 : edits[slide.id]?.cropX ?? slide.cropX}
                      disabled={edits[slide.id]?.fitMode === 'fit'}
                      onChange={(event) => updateSlide(slide.id, { cropX: Number(event.target.value) })}
                    />
                    <output>{edits[slide.id]?.fitMode === 'fit' ? 'Right' : `${edits[slide.id]?.cropX ?? slide.cropX}%`}</output>
                  </label>
                  <label>Vertical crop
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={edits[slide.id]?.cropY ?? slide.cropY}
                      onChange={(event) => updateSlide(slide.id, { cropY: Number(event.target.value) })}
                    />
                    <output>{edits[slide.id]?.cropY ?? slide.cropY}%</output>
                  </label>
                </div>
                <PhotoFitControls
                  fitMode={edits[slide.id]?.fitMode ?? slide.fitMode}
                  onChange={(fitMode) => updateSlide(slide.id, { fitMode })}
                />
                <div className="slider-photo-rotation-controls" aria-label="Photo rotation">
                  <span>Rotation: {edits[slide.id]?.rotation ?? slide.rotation}°</span>
                  <button
                    className="btn btn-secondary"
                    type="button"
                    aria-label={`Rotate ${slide.photoTitle} counterclockwise`}
                    onClick={() => updateSlide(slide.id, { rotation: ((edits[slide.id]?.rotation ?? slide.rotation) + 270) % 360 })}
                  >
                    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M4.5 8A7.5 7.5 0 1 1 5 16" />
                      <path d="M4.5 3.5V8H9" />
                    </svg>
                  </button>
                  <button
                    className="btn btn-secondary"
                    type="button"
                    aria-label={`Rotate ${slide.photoTitle} clockwise`}
                    onClick={() => updateSlide(slide.id, { rotation: ((edits[slide.id]?.rotation ?? slide.rotation) + 90) % 360 })}
                  >
                    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M19.5 8A7.5 7.5 0 1 0 19 16" />
                      <path d="M19.5 3.5V8H15" />
                    </svg>
                  </button>
                </div>
                <div className="slider-photo-actions">
                  <div className="slider-photo-order-actions" role="group" aria-label={`Reorder ${slide.photoTitle}`}>
                    <button
                      className="btn btn-secondary"
                      type="button"
                      aria-label={`Move ${slide.photoTitle} up`}
                      title="Move up"
                      disabled={reordering || slideIndex === 0 || orderedSlides[slideIndex - 1].isPinned !== slide.isPinned}
                      onClick={() => moveSlide(slide, slideIndex, -1)}
                    >
                      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                        <path d="m6 14 6-6 6 6" />
                      </svg>
                    </button>
                    <button
                      className="btn btn-secondary"
                      type="button"
                      aria-label={`Move ${slide.photoTitle} down`}
                      title="Move down"
                      disabled={reordering || slideIndex === orderedSlides.length - 1 || orderedSlides[slideIndex + 1].isPinned !== slide.isPinned}
                      onClick={() => moveSlide(slide, slideIndex, 1)}
                    >
                      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                        <path d="m6 10 6 6 6-6" />
                      </svg>
                    </button>
                  </div>
                  {slide.photoId !== null && (
                    <button
                      className="btn btn-secondary"
                      type="button"
                      aria-pressed={slide.isPinned}
                      disabled={pinningId === slide.id}
                      onClick={() => togglePinnedPhoto(slide)}
                    >
                      {pinningId === slide.id ? 'Updating…' : slide.isPinned ? 'Pinned to top' : 'Pin to top'}
                    </button>
                  )}
                  <button className="btn" type="button" onClick={() => savePhoto(slide)} disabled={savingId === slide.id}>
                    {savingId === slide.id ? 'Saving…' : 'Save details'}
                  </button>
                  <button
                    className="btn btn-secondary"
                    type="button"
                    onClick={() => removePhoto(slide)}
                    disabled={removingId === slide.id}
                  >
                    {removingId === slide.id ? 'Removing…' : 'Remove photo'}
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <p className="empty">No slide photos yet.</p>
      )}
      {error && <p className="error" role="alert">{error}</p>}
      {success && <p className="good" role="status">{success}</p>}
    </div>
  );
}
