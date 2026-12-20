import type { VisitedPlaceTransportMethod } from '@app/types';

export function TransportMethodIcon({
  method,
}: {
  method: VisitedPlaceTransportMethod | 'unspecified';
}) {
  let shape;
  switch (method) {
    case 'foot':
      shape = <><path d="M8 13c1.4 0 2.3-1.7 2.3-3.5S9.4 6 8 6 5.7 7.7 5.7 9.5 6.6 13 8 13Z" /><path d="M16.5 20c1.4 0 2.3-1.7 2.3-3.5S17.9 13 16.5 13s-2.3 1.7-2.3 3.5 1 3.5 2.3 3.5Z" /><circle cx="5.6" cy="5.8" r=".7" /><circle cx="7.5" cy="4.8" r=".6" /><circle cx="9.3" cy="5.2" r=".55" /><circle cx="18.2" cy="12.6" r=".7" /><circle cx="16.2" cy="11.9" r=".6" /><circle cx="14.5" cy="12.7" r=".55" /></>;
      break;
    case 'car':
      shape = <><path d="M4 15.5h16l-1.4-5.1a2 2 0 0 0-1.9-1.4H7.3a2 2 0 0 0-1.9 1.4L4 15.5Z" /><path d="M4 15.5v3h2M20 15.5v3h-2M7 18.5h10" /><circle cx="7.5" cy="15.5" r="1" /><circle cx="16.5" cy="15.5" r="1" /></>;
      break;
    case 'plane':
      shape = <path d="m2 14 8-2.5V4a2 2 0 0 1 4 0v7.5l8 2.5v2l-8-1.5V20l2 1v1l-4-1-4 1v-1l2-1v-5.5L2 16v-2Z" />;
      break;
    case 'ship':
      shape = <><path d="M4 14h16l-2.5 5H6.5L4 14Z" /><path d="M12 4v10M12 5h5l-5 5" /><path d="M3 21c1.5-1 2.5-1 4 0s2.5 1 4 0 2.5-1 4 0 2.5 1 4 0 2.5-1 3 0" /></>;
      break;
    case 'train':
      shape = <><rect x="5" y="3" width="14" height="15" rx="3" /><path d="M8 7h3v4H8zM13 7h3v4h-3zM8 18l-2 3M16 18l2 3M8 15h.01M16 15h.01M5 13h14" /></>;
      break;
    case 'horse':
      shape = <><path d="M5 12c2-3 6-4 9-2l2-4 3-1 2 2-1 3 2 2-2 2-3-1-2 4-2 1H8l-1 4M10 16v4M15 15v5M5 12l-2-1-1 2 3 3M8 20h3M14 20h3M15 7l-1-3" /><circle cx="19" cy="8" r=".45" /></>;
      break;
    case 'trucks':
      shape = <><path d="M3 6h11v12H3zM14 10h4l3 3v5h-7z" /><path d="M16 10v4h5M7 18.5a1.5 1.5 0 1 0 3 0M16 18.5a1.5 1.5 0 1 0 3 0" /></>;
      break;
    case 'jet':
      shape = <><path d="m12 2-3 9-6 3 1 2 7-1 1 7 1-7 7 1 1-2-6-3-3-9Z" /><path d="M2 7h4M1 10h3" /></>;
      break;
    case 'helicopter':
      shape = <><path d="M6 13a5 5 0 0 1 5-5h3a4 4 0 0 1 0 8H8a2 2 0 0 1-2-2v-1ZM14 8l3-3M5 5h15M11 5v3M5 18h13M8 16v2M16 16v2" /></>;
      break;
    case 'naval_defense':
      shape = <><path d="M3 14h18l-3 5H6l-3-5ZM7 14V9h5v5M12 11h5l2 3M3 21c1.5-1 2.5-1 4 0s2.5 1 4 0 2.5-1 4 0 2.5 1 4 0 2.5-1 3 0" /><path d="m16 4 2-2 2 2v3h-4V4Z" /></>;
      break;
    case 'others':
      shape = <><circle cx="5" cy="12" r="1.5" /><circle cx="12" cy="12" r="1.5" /><circle cx="19" cy="12" r="1.5" /></>;
      break;
    case 'unspecified':
      shape = <><circle cx="12" cy="12" r="9" /><path d="M9.8 9a2.3 2.3 0 1 1 4 1.5c-1.1.9-1.8 1.2-1.8 2.5M12 16.5h.01" /></>;
      break;
  }

  return (
    <svg
      className="visited-transport-method-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {shape}
    </svg>
  );
}
