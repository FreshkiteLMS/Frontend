"use client";

import { useCallback, useEffect, useSyncExternalStore } from 'react';

/**
 * A tiny keyed cache for per-user data shared by several components on a page
 * (sidebar, dashboard, store). One request per key at a time; components that
 * mount later reuse the result, and can ask for a background refresh when it is
 * older than `maxAgeMs` (stale data stays on screen meanwhile — no flicker).
 */
type Status = 'idle' | 'loading' | 'ready' | 'error';
export interface ResourceState<T> { status: Status; data: T | null; at: number }

export function createResource<T>(fetcher: (key: string) => Promise<T>) {
    const entries = new Map<string, ResourceState<T>>();
    const inflight = new Map<string, Promise<void>>();
    const listeners = new Set<() => void>();
    const IDLE: ResourceState<T> = { status: 'idle', data: null, at: 0 };

    const emit = () => listeners.forEach(l => l());
    const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
    const get = (key: string | null) => (key ? entries.get(key) ?? IDLE : IDLE);

    function load(key: string): Promise<void> {
        const running = inflight.get(key);
        if (running) return running;
        const prev = entries.get(key);
        entries.set(key, { status: 'loading', data: prev?.data ?? null, at: prev?.at ?? 0 });
        emit();
        const p = fetcher(key)
            .then(data => { entries.set(key, { status: 'ready', data, at: Date.now() }); })
            .catch(() => { entries.set(key, { status: 'error', data: entries.get(key)?.data ?? null, at: Date.now() }); })
            .finally(() => { inflight.delete(key); emit(); });
        inflight.set(key, p);
        return p;
    }

    /** Reload every cached key (e.g. after a purchase or approval). */
    function refreshAll() {
        for (const key of entries.keys()) void load(key);
    }

    function useResource(key: string | null, opts: { maxAgeMs?: number } = {}) {
        const snap = useSyncExternalStore(subscribe, () => get(key), () => IDLE);
        const { maxAgeMs } = opts;
        useEffect(() => {
            if (!key) return;
            const s = get(key);
            if (s.status === 'idle') void load(key);
            else if (maxAgeMs !== undefined && s.status !== 'loading' && Date.now() - s.at > maxAgeMs) void load(key);
            // Revalidate only on mount / key change, not on every state change.
            // eslint-disable-next-line react-hooks/exhaustive-deps
        }, [key]);
        const reload = useCallback(() => (key ? load(key) : Promise.resolve()), [key]);
        return {
            data: snap.data,
            /** First load in progress (nothing to show yet). */
            loading: !!key && (snap.status === 'idle' || (snap.status === 'loading' && !snap.data)),
            refreshing: snap.status === 'loading' && !!snap.data,
            error: snap.status === 'error' && !snap.data,
            reload,
        };
    }

    return { useResource, load, refreshAll, __reset: () => { entries.clear(); inflight.clear(); } };
}
