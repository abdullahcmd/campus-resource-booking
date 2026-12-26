'use client';

import { useSyncExternalStore } from 'react';

const subscribe = () => () => {};

/** False in server HTML, true once React handles events in the browser. */
export const useHydrated = () => useSyncExternalStore(subscribe, () => true, () => false);
