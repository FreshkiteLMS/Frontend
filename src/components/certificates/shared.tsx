"use client";

import { useEffect, useState, type ReactNode } from 'react';
import { AlertTriangle, Download, ExternalLink, Loader2 } from 'lucide-react';
import { Modal } from '@/components/ui/modal';
import type { CertificateStatus, GenerationStatus, JobItemStatus, JobStatus, NotificationState, TemplateStatus } from '@/types/certificates';

export { inputCls, labelCls, primaryBtn, secondaryBtn, cardCls, StatCard, fmtDateTime, fmtRelative } from '@/components/support/shared';

/** A YYYY-MM-DD calendar date, shown without timezone shifts. */
export function fmtDay(iso?: string | null): string {
    if (!iso) return '—';
    const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
    if (!y || !m || !d) return '—';
    return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
}

const pill = 'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap';

const CERT_STATUS: Record<CertificateStatus, [string, string]> = {
    active: ['Active', 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300'],
    revoked: ['Revoked', 'bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-300'],
    superseded: ['Superseded', 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300'],
    pending: ['Not issued', 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300'],
};
export function CertificateStatusBadge({ status }: { status: CertificateStatus }) {
    const [label, cls] = CERT_STATUS[status] ?? [status, ''];
    return <span className={`${pill} ${cls}`}>{label}</span>;
}

const GEN_STATUS: Record<GenerationStatus, [string, string]> = {
    generated: ['Generated', 'text-emerald-700 dark:text-emerald-300'],
    generating: ['Generating…', 'text-blue-700 dark:text-blue-300'],
    pending: ['Queued', 'text-gray-600 dark:text-gray-300'],
    failed: ['Failed', 'text-red-700 dark:text-red-300'],
};
export function GenerationBadge({ status }: { status: GenerationStatus }) {
    const [label, cls] = GEN_STATUS[status] ?? [status, ''];
    return <span className={`text-xs font-semibold ${cls}`}>{label}</span>;
}

const TEMPLATE_STATUS: Record<TemplateStatus, [string, string]> = {
    draft: ['Draft', 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300'],
    active: ['Active', 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300'],
    inactive: ['Inactive', 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300'],
    archived: ['Archived', 'bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400'],
};
export function TemplateStatusBadge({ status }: { status: TemplateStatus }) {
    const [label, cls] = TEMPLATE_STATUS[status] ?? [status, ''];
    return <span className={`${pill} ${cls}`}>{label}</span>;
}

const JOB_STATUS: Record<JobStatus, [string, string]> = {
    queued: ['Queued', 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300'],
    processing: ['Processing', 'bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-300'],
    completed: ['Completed', 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300'],
    completed_with_errors: ['Completed with errors', 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300'],
    cancelled: ['Cancelled', 'bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400'],
};
export function JobStatusBadge({ status }: { status: JobStatus }) {
    const [label, cls] = JOB_STATUS[status] ?? [status, ''];
    return <span className={`${pill} ${cls}`}>{label}</span>;
}

const ITEM_STATUS: Record<JobItemStatus, [string, string]> = {
    pending: ['Pending', 'text-gray-600 dark:text-gray-300'],
    processing: ['Processing', 'text-blue-700 dark:text-blue-300'],
    succeeded: ['Generated', 'text-emerald-700 dark:text-emerald-300'],
    failed: ['Failed', 'text-red-700 dark:text-red-300'],
    skipped: ['Skipped (already issued)', 'text-amber-700 dark:text-amber-300'],
    cancelled: ['Cancelled', 'text-gray-500'],
};
export function ItemStatusLabel({ status }: { status: JobItemStatus }) {
    const [label, cls] = ITEM_STATUS[status] ?? [status, ''];
    return <span className={`text-xs font-semibold ${cls}`}>{label}</span>;
}

const NOTIFY: Record<NotificationState, string> = { pending: 'Not sent yet', sending: 'Sending…', sent: 'Sent', failed: 'Failed (retrying)', skipped: 'Off for this student' };
export const notificationLabel = (s: NotificationState) => NOTIFY[s] ?? s;

/**
 * Shows a PDF — a rendered preview (blob) or a stored certificate (signed
 * URL) — in the browser's PDF viewer, with a download button.
 */
export function PdfPreviewModal({
    open, onClose, title, description, blob, url, loading, error, warnings, fileName = 'certificate.pdf', footer,
}: {
    open: boolean;
    onClose: () => void;
    title: ReactNode;
    description?: ReactNode;
    blob?: Blob | null;
    url?: string | null;
    loading?: boolean;
    error?: string | null;
    warnings?: string[];
    fileName?: string;
    footer?: ReactNode;
}) {
    const [objectUrl, setObjectUrl] = useState<string | null>(null);
    useEffect(() => {
        if (!blob) { setObjectUrl(null); return; }
        const u = URL.createObjectURL(blob);
        setObjectUrl(u);
        return () => URL.revokeObjectURL(u);
    }, [blob]);
    const src = objectUrl ?? url ?? null;

    return (
        <Modal open={open} onClose={onClose} title={title} description={description} size="2xl" bodyClassName="p-0"
            footer={
                <div className="flex flex-wrap items-center justify-end gap-2">
                    {src && (
                        <>
                            <a href={src} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800">
                                <ExternalLink className="w-4 h-4" aria-hidden="true" /> Open in new tab
                            </a>
                            <a href={src} download={fileName} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800">
                                <Download className="w-4 h-4" aria-hidden="true" /> Download
                            </a>
                        </>
                    )}
                    {footer}
                </div>
            }>
            {warnings && warnings.length > 0 && (
                <div className="mx-4 mt-4 p-3 rounded-lg bg-amber-50 dark:bg-amber-500/10 text-amber-800 dark:text-amber-200 text-sm flex gap-2" role="status">
                    <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
                    <ul className="space-y-0.5">{warnings.map(w => <li key={w}>{w}</li>)}</ul>
                </div>
            )}
            <div className="h-[70vh] bg-gray-100 dark:bg-gray-950 flex items-center justify-center">
                {loading ? (
                    <div className="flex items-center gap-2 text-sm text-gray-500" role="status"><Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" /> Rendering certificate…</div>
                ) : error ? (
                    <div className="max-w-md text-center px-6" role="alert">
                        <AlertTriangle className="w-8 h-8 text-red-500 mx-auto mb-2" aria-hidden="true" />
                        <p className="text-sm text-gray-700 dark:text-gray-300">{error}</p>
                    </div>
                ) : src ? (
                    <iframe title="Certificate PDF" src={src} className="w-full h-full border-0" />
                ) : null}
            </div>
        </Modal>
    );
}

/** Read a Blob error response (previews are requested as blobs) into the API's message. */
export async function blobErrorMessage(err: unknown, fallback: string): Promise<string> {
    const data = (err as { response?: { data?: unknown } })?.response?.data;
    if (data instanceof Blob) {
        try {
            const json = JSON.parse(await data.text());
            return json?.error?.message || fallback;
        } catch { return fallback; }
    }
    return (err as { response?: { data?: { error?: { message?: string } } } })?.response?.data?.error?.message || (err as Error)?.message || fallback;
}

export function EmptyState({ icon, title, children }: { icon: ReactNode; title: string; children?: ReactNode }) {
    return (
        <div className="text-center py-14 px-4">
            <div className="mx-auto w-12 h-12 rounded-2xl bg-gray-100 dark:bg-gray-800 flex items-center justify-center text-gray-400 mb-3">{icon}</div>
            <p className="font-semibold text-gray-800 dark:text-gray-200">{title}</p>
            {children && <div className="mt-1 text-sm text-gray-500 dark:text-gray-400 max-w-md mx-auto">{children}</div>}
        </div>
    );
}
