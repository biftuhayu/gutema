'use client';

import { createContext } from 'react';

export const EditDialogContext = createContext<(() => void) | null>(null);
