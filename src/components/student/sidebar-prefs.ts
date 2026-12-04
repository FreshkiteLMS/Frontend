"use client";

import { useCallback, useSyncExternalStore } from 'react';

/**
 * Learning sidebar UI state, kept in localStorage so it survives navigation
 * and reloads: compact (icon-only) mode and which bundle groups are open.
 * Purely presentational — nothing here is sent to the server.
 */
export interface SidebarPrefs {
    compact: boolean;
    /** Bundle id → open. Bundles the student never toggled use the default. */
    open: Record<string, boolean>;
}

const KEY = 'fk:learning-sidebar:v1';
const DEFAULTS: SidebarPrefs = { compact: false, open: {} };
let cache: SidebarPrefs | null = null;
const listeners = new Set<() => void>();

function read(): SidebarPrefs {
    if (cache) return cache;
    try {
        const raw = typeof window !== 'undefined' ? window.localStorage.getItem(KEY) : null;
        const parsed = raw ? JSON.parse(raw) : null;
        cache = {
            compact: !!parsed?.compact,
            open: parsed?.open && typeof parsed.open === 'object' ? parsed.open : {},
        };
    } catch {
        cache = { ...DEFAULTS };
    }
    return cache;
}

function write(next: SidebarPrefs) {
    cache = next;
    try { window.localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* private mode: keep in memory */ }
    listeners.forEach(l => l());
}

const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };

export function useSidebarPrefs() {
    const prefs = useSyncExternalStore(subscribe, read, () => DEFAULTS);
    const setCompact = useCallback((compact: boolean) => write({ ...read(), compact }), []);
    const setBundleOpen = useCallback((id: string, open: boolean) => write({ ...read(), open: { ...read().open, [id]: open } }), []);
    return { prefs, setCompact, setBundleOpen };
}

/** Test helper. */
export function __resetSidebarPrefs() { cache = null; }

export function useMediaQuery(query: string, serverValue = true): boolean {
    return useSyncExternalStore(
        (l) => {
            if (typeof window === 'undefined' || !window.matchMedia) return () => {};
            const m = window.matchMedia(query);
            m.addEventListener?.('change', l);
            return () => m.removeEventListener?.('change', l);
        },
        () => (typeof window !== 'undefined' && window.matchMedia ? window.matchMedia(query).matches : serverValue),
        () => serverValue,
    );
}
