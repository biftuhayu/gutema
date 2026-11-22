'use client';

import { useEffect, useRef, useState } from 'react';

export function ProfilePhoto({ name, src, className }: { name: string; src: string; className?: string }) {
  const [failed, setFailed] = useState(false);
  const imageRef = useRef<HTMLImageElement>(null);
  const initials = name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase();
  const photoClassName = ['profile-photo', className].filter(Boolean).join(' ');

  useEffect(() => {
    setFailed(false);
    if (imageRef.current?.complete && imageRef.current.naturalWidth === 0) setFailed(true);
  }, [src]);

  if (failed) return <span className={`${photoClassName} profile-photo-fallback`} aria-label={`${name} profile photo`}>{initials}</span>;
  return <img ref={imageRef} className={photoClassName} src={src} alt={`${name} profile`} onError={() => setFailed(true)} />;
}
