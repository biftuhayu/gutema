export type NavigationIconName =
  | 'overview'
  | 'tours'
  | 'finance'
  | 'resources'
  | 'asset'
  | 'phone-book'
  | 'book'
  | 'blog'
  | 'users'
  | 'sign-out'
  | 'more'
  | 'settings'
  | 'map'
  | 'eye'
  | 'image'
  | 'income'
  | 'expense'
  | 'saving'
  | 'social'
  | 'investment'
  | 'debt'
  | 'business'
  | 'dns'
  | 'summary'
  | 'edit'
  | 'trash'
  | 'move-up'
  | 'move-down';

export function NavigationIcon({ name }: { name: NavigationIconName }) {
  let shape;
  switch (name) {
    case 'overview':
      shape = <><path d="m3 10 9-7 9 7" /><path d="M5 9v11h14V9M9 20v-6h6v6" /></>;
      break;
    case 'tours':
      shape = <><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></>;
      break;
    case 'finance':
      shape = <><rect x="3" y="5" width="18" height="15" rx="2" /><path d="M3 9h18M16 14h2" /><path d="M6 5V3h12v2" /></>;
      break;
    case 'resources':
      shape = <><path d="m3 7 9-4 9 4-9 4-9-4Z" /><path d="M3 7v10l9 4 9-4V7M12 11v10" /></>;
      break;
    case 'asset':
      shape = <><path d="M3 7.5 12 3l9 4.5-9 4.5-9-4.5Z" /><path d="M3 12l9 4.5 9-4.5M3 16.5 12 21l9-4.5M12 12v9" /></>;
      break;
    case 'phone-book':
      shape = <><path d="M6 4h13a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z" /><path d="M8 4v16M11 8h6M11 12h6M11 16h4M2 8h2M2 12h2M2 16h2" /></>;
      break;
    case 'book':
      shape = <><path d="M5 4.5A2.5 2.5 0 0 1 7.5 2H20v18H7.5A2.5 2.5 0 0 0 5 22V4.5Z" /><path d="M5 5H3v14h2M9 7h7M9 11h7" /></>;
      break;
    case 'blog':
      shape = <><path d="M6 3h9l4 4v14H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" /><path d="M14 3v5h5M8 12h8M8 16h8" /></>;
      break;
    case 'users':
      shape = <><circle cx="9" cy="8" r="3" /><path d="M3 20v-1a6 6 0 0 1 12 0v1H3ZM17 5a3 3 0 0 1 0 6M18 14a5 5 0 0 1 3 5v1h-3" /></>;
      break;
    case 'sign-out':
      shape = <><path d="M10 17l5-5-5-5M15 12H3" /><path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" /></>;
      break;
    case 'more':
      shape = <><circle cx="5" cy="12" r="1" /><circle cx="12" cy="12" r="1" /><circle cx="19" cy="12" r="1" /></>;
      break;
    case 'settings':
      shape = <><circle cx="12" cy="12" r="3" /><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.7a7.5 7.5 0 0 1-1.7 1l-.3 1.8h-2.8l-.3-1.8a7.5 7.5 0 0 1-1.7-1l-1.7.7-1.4-2.4L7.3 15a7.5 7.5 0 0 1 0-2l-.1-.1-1.4-1.1 1.4-2.4 1.7.7a7.5 7.5 0 0 1 1.7-1l.3-1.8h2.8l.3 1.8a7.5 7.5 0 0 1 1.7 1l1.7-.7 1.4 2.4-1.4 1.1a7.5 7.5 0 0 1 0 2Z" /></>;
      break;
    case 'map':
      shape = <><path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3V6Z" /><path d="M9 3v15M15 6v15" /></>;
      break;
    case 'eye':
      shape = <><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z" /><circle cx="12" cy="12" r="3" /></>;
      break;
    case 'image':
      shape = <><rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="8.5" cy="8.5" r="1.5" /><path d="m21 15-5-5L5 21" /></>;
      break;
    case 'income':
      shape = <><path d="M7 17 17 7M7 7h10v10" /><path d="M4 20h16" /></>;
      break;
    case 'expense':
      shape = <><path d="M12 4v11" /><path d="m7 11 5 5 5-5" /><path d="M5 20h14" /></>;
      break;
    case 'saving':
      shape = <><path d="M5 8h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2Z" /><path d="M8 8V5h8v3M12 12v4M10 14h4" /></>;
      break;
    case 'social':
      shape = <><circle cx="9" cy="8" r="3" /><path d="M3 20v-1a6 6 0 0 1 12 0v1H3ZM16 5a3 3 0 0 1 0 6M17 14a5 5 0 0 1 4 5v1h-2" /></>;
      break;
    case 'investment':
      shape = <><path d="M3 3v18h18" /><path d="m7 14 4-4 3 3 6-7" /><path d="M16 6h4v4" /></>;
      break;
    case 'debt':
      shape = <><rect x="4" y="3" width="16" height="18" rx="2" /><path d="M8 8h8M8 12h8M8 16h4" /><path d="M16 16h.01" /></>;
      break;
    case 'business':
      shape = <><rect x="3" y="7" width="18" height="14" rx="2" /><path d="M8 7V4h8v3M3 12h18M10 12v2h4v-2" /></>;
      break;
    case 'dns':
      shape = <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18" /></>;
      break;
    case 'summary':
      shape = <><path d="M4 20V4M4 20h17" /><path d="M8 16v-4M12 16V8M16 16v-6M20 16V5" /></>;
      break;
    case 'edit':
      shape = <><path d="M4 20h4l11-11a2.1 2.1 0 0 0-3-3L5 17v3Z" /><path d="m14.5 7.5 3 3" /></>;
      break;
    case 'trash':
      shape = <><path d="M4 7h16M10 11v6M14 11v6M6 7l1 14h10l1-14M9 7V4h6v3" /></>;
      break;
    case 'move-up':
      shape = <><path d="M12 19V5" /><path d="m5 12 7-7 7 7" /></>;
      break;
    case 'move-down':
      shape = <><path d="M12 5v14" /><path d="m19 12-7 7-7-7" /></>;
      break;
  }

  return (
    <svg className="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {shape}
    </svg>
  );
}
