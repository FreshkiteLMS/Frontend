"use client";

import { useEffect, useState } from 'react';
import api from '@/services/api/axios';

export interface BatchOption { id: string; name: string; status: string; startDate: string | null; endDate: string | null; courses: { id: string; title: string }[] }
export interface CourseOption { id: string; title: string; status: string }
export interface CertificateOptions { batches: BatchOption[]; courses: CourseOption[]; loaded: boolean }

let cache: Promise<{ batches: BatchOption[]; courses: CourseOption[] }> | null = null;

/** Batches (with their courses) and courses for pickers and filters; fetched once per page load. */
export function useCertificateOptions(): CertificateOptions {
    const [state, setState] = useState<CertificateOptions>({ batches: [], courses: [], loaded: false });
    useEffect(() => {
        if (!cache) cache = api.get('/admin/certificates/options').then(r => r.data.data);
        let alive = true;
        cache.then(d => alive && setState({ ...d, loaded: true })).catch(() => { cache = null; if (alive) setState(s => ({ ...s, loaded: true })); });
        return () => { alive = false; };
    }, []);
    return state;
}

export const courseTitle = (o: CertificateOptions, id: string | null | undefined) => (id ? o.courses.find(c => c.id === id)?.title ?? 'Course' : '');
