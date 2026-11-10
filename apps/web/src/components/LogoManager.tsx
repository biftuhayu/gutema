'use client';

import { useState, type ChangeEvent, type FormEvent } from 'react';

const MAX_LOGO_SIZE = 5 * 1024 * 1024;
const ACCEPTED_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
const ICO_TYPES = ['image/x-icon', 'image/vnd.microsoft.icon'];

function isIcoFile(file: File) {
  return ICO_TYPES.includes(file.type) || file.name.toLowerCase().endsWith('.ico');
}

async function createPngIcon(file: File, size: number) {
  const imageUrl = URL.createObjectURL(file);
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const loadedImage = new Image();
      loadedImage.onload = () => resolve(loadedImage);
      loadedImage.onerror = () => reject(new Error('Could not read the selected logo image.'));
      loadedImage.src = imageUrl;
    });
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Could not prepare browser icons from this logo.');
    const scale = Math.min(size * 0.88 / image.width, size * 0.88 / image.height);
    const width = Math.round(image.width * scale);
    const height = Math.round(image.height * scale);
    context.drawImage(image, (size - width) / 2, (size - height) / 2, width, height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (!blob) throw new Error('Could not prepare browser icons from this logo.');
    return blob;
  } finally {
    URL.revokeObjectURL(imageUrl);
  }
}

async function createIco(file: File) {
  const png = new Uint8Array(await (await createPngIcon(file, 32)).arrayBuffer());
  const buffer = new ArrayBuffer(22 + png.length);
  const view = new DataView(buffer);
  view.setUint16(0, 0, true);
  view.setUint16(2, 1, true);
  view.setUint16(4, 1, true);
  view.setUint8(6, 32);
  view.setUint8(7, 32);
  view.setUint8(8, 0);
  view.setUint8(9, 0);
  view.setUint16(10, 1, true);
  view.setUint16(12, 32, true);
  view.setUint32(14, png.length, true);
  view.setUint32(18, 22, true);
  new Uint8Array(buffer, 22).set(png);
  return new File([buffer], 'favicon.ico', { type: 'image/x-icon' });
}

export function LogoManager() {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [pending, setPending] = useState(false);

  const selectFile = (event: ChangeEvent<HTMLInputElement>) => {
    const selected = event.target.files?.[0] ?? null;
    setFile(selected);
    setPreviewUrl(selected ? URL.createObjectURL(selected) : '');
    setError('');
    setSuccess('');
  };

  const upload = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!file) {
      setError('Choose a logo image to upload.');
      return;
    }
    if (!ACCEPTED_TYPES.includes(file.type) && !isIcoFile(file)) {
      setError('Choose a PNG, JPEG, WebP, or ICO image.');
      return;
    }
    if (file.size > MAX_LOGO_SIZE) {
      setError('Logo image must be 5 MB or smaller.');
      return;
    }

    setPending(true);
    setError('');
    setSuccess('');
    try {
      const body = new FormData();
      if (isIcoFile(file)) {
        body.append('favicon', file);
        try {
          body.append('appleIcon', new File([await createPngIcon(file, 180)], 'apple-touch-icon.png', { type: 'image/png' }));
        } catch {
          // Browsers still use the uploaded ICO even if this browser cannot decode it for an Apple touch icon.
        }
      } else {
        body.append('logo', file);
        body.append('favicon', await createIco(file));
        body.append('appleIcon', new File([await createPngIcon(file, 180)], 'apple-touch-icon.png', { type: 'image/png' }));
      }
      const response = await fetch('/dashboard/blog/logo', { method: 'POST', body });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        setError(result?.message ?? `Logo upload failed (${response.status}).`);
        return;
      }
      setSuccess('Browser logo updated. Refresh the page to see the new browser-tab icon.');
      setFile(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Logo upload failed.');
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="site-logo-manager">
      <p>Upload an ICO directly for browser tabs, or use a PNG, JPEG, or WebP image to generate browser icons. This also updates apps/web/public/favicon.ico. Maximum 5 MB.</p>
      <div className="site-logo-preview">
        <img
          src={previewUrl || '/blog/logo'}
          alt="Current browser logo"
          onError={(event) => {
            if (!previewUrl) event.currentTarget.hidden = true;
          }}
        />
        {!previewUrl && <span>Current logo preview</span>}
      </div>
      <form className="stack" onSubmit={upload}>
        <label>Logo image
          <input type="file" accept={[...ACCEPTED_TYPES, ...ICO_TYPES, '.ico'].join(',')} onChange={selectFile} />
        </label>
        <button className="btn" type="submit" disabled={pending || !file}>
          {pending ? 'Uploading…' : 'Upload or update logo'}
        </button>
      </form>
      {error && <p className="error" role="alert">{error}</p>}
      {success && <p className="good" role="status">{success}</p>}
    </div>
  );
}
