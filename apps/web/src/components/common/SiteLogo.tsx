'use client';

import { useState } from 'react';

export function SiteLogo({ className }: { className: string }) {
  const [available, setAvailable] = useState(true);

  return (
    <span className={className} aria-hidden="true">
      {available ? (
        <img src="/favicon.ico" alt="" onError={() => setAvailable(false)} />
      ) : (
        <span>G</span>
      )}
    </span>
  );
}
