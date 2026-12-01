"use client";

import { useEffect, useRef, useState } from 'react';
import { FileText, ImageIcon, Loader2, Paperclip, X, Download, AlertCircle } from 'lucide-react';
import { CATEGORY_LABEL, PRIORITY_LABEL, PRIORITY_TONE, STATUS_LABEL, STATUS_TONE, USER_STATUS_LABEL, checkFile, formatBytes, MAX_FILES } from '@/lib/support';
import { fetchAttachmentBlob } from '@/services/api/support.api';
import { Modal } from '@/components/ui/modal';
import type { TicketAttachment, TicketCategory, TicketPriority, TicketStatus } from '@/types/support';

export const inputCls = 'w-full px-3 py-2 text-sm bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-60';
export const labelCls = 'block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5';
export const primaryBtn = 'inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-gray-900';
export const secondaryBtn = 'inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 text-sm font-medium transition-colors disabled:opacity-50';
export const cardCls = 'bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl';

const badge = 'inline-flex items-center text-[11px] font-semibold px-2 py-0.5 rounded-full ring-1 ring-inset whitespace-nowrap';

export function StatusBadge({ status, viewer = 'staff' }: { status: TicketStatus; viewer?: 'user' | 'staff' }) {
    return <span className={`${badge} ${STATUS_TONE[status] ?? STATUS_TONE.CLOSED}`}>{(viewer === 'user' ? USER_STATUS_LABEL : STATUS_LABEL)[status] ?? status}</span>;
}

export function PriorityLabel({ priority }: { priority: TicketPriority }) {
    return (
        <span className={`inline-flex items-center gap-1 text-xs font-semibold ${PRIORITY_TONE[priority]}`}>
            <span className="w-1.5 h-1.5 rounded-full bg-current" aria-hidden="true" />
            {PRIORITY_LABEL[priority]}
        </span>
    );
}

export const categoryLabel = (c: TicketCategory) => CATEGORY_LABEL[c] ?? c;

export const fmtDate = (d?: string | null) => (d ? new Date(d).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '—');
export const fmtDateTime = (d?: string | null) => (d ? new Date(d).toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }) : '—');
export function fmtRelative(d?: string | null): string {
    if (!d) return '—';
    const diff = Date.now() - new Date(d).getTime();
    const m = Math.round(diff / 60000);
    if (m < 1) return 'just now';
    if (m < 60) return `${m} min ago`;
    const h = Math.round(m / 60);
    if (h < 24) return `${h} h ago`;
    const days = Math.round(h / 24);
    if (days < 14) return `${days} day${days === 1 ? '' : 's'} ago`;
    return fmtDate(d);
}

export function StatCard({ label, value, hint, tone = 'text-gray-900 dark:text-white', onClick, active }: {
    label: string; value: number | string; hint?: string; tone?: string; onClick?: () => void; active?: boolean;
}) {
    const body = (
        <>
            <p className="text-xs font-medium text-gray-500 dark:text-gray-400">{label}</p>
            <p className={`mt-1 text-2xl font-bold ${tone}`}>{value}</p>
            {hint && <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">{hint}</p>}
        </>
    );
    const cls = `${cardCls} p-4 text-left ${active ? 'ring-2 ring-blue-500' : ''}`;
    return onClick ? <button type="button" onClick={onClick} className={`${cls} hover:border-blue-300 dark:hover:border-blue-700 transition-colors`} aria-pressed={active}>{body}</button> : <div className={cls}>{body}</div>;
}

/* ───────────────────────── attachments: picking ───────────────────────── */

interface Picked { file: File; url: string | null }

/**
 * Files chosen but not yet sent: previews, remove buttons and client-side
 * checks (type and size; the server checks the actual content again).
 */
export function AttachmentPicker({ files, onChange, disabled, max = MAX_FILES, compact }: {
    files: File[]; onChange: (next: File[]) => void; disabled?: boolean; max?: number; compact?: boolean;
}) {
    const inputRef = useRef<HTMLInputElement>(null);
    const [error, setError] = useState<string | null>(null);
    const [picked, setPicked] = useState<Picked[]>([]);

    // Object URLs for image previews, revoked when the list changes.
    useEffect(() => {
        const next = files.map(file => ({ file, url: file.type.startsWith('image/') ? URL.createObjectURL(file) : null }));
        setPicked(next);
        return () => next.forEach(p => p.url && URL.revokeObjectURL(p.url));
    }, [files]);

    const add = (list: FileList | null) => {
        if (!list) return;
        const incoming = Array.from(list);
        const problems: string[] = [];
        const ok: File[] = [];
        for (const f of incoming) {
            const err = checkFile(f);
            if (err) problems.push(err);
            else ok.push(f);
        }
        const room = Math.max(0, max - files.length);
        if (ok.length > room) problems.push(`You can attach up to ${max} files.`);
        setError(problems[0] ?? null);
        if (ok.length && room) onChange([...files, ...ok.slice(0, room)]);
        if (inputRef.current) inputRef.current.value = '';
    };

    return (
        <div>
            <div className="flex flex-wrap items-center gap-2">
                <button type="button" onClick={() => inputRef.current?.click()} disabled={disabled || files.length >= max} className={compact ? 'p-2 rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 disabled:opacity-40' : secondaryBtn} aria-label="Attach screenshots or PDF files">
                    <Paperclip className="w-4 h-4" aria-hidden="true" />{!compact && 'Add screenshot or PDF'}
                </button>
                {!compact && <span className="text-xs text-gray-500 dark:text-gray-400">PNG, JPG, GIF, WebP or PDF · up to 5 MB each · {max} files max</span>}
                <input ref={inputRef} type="file" multiple accept="image/png,image/jpeg,image/webp,image/gif,application/pdf" className="sr-only" tabIndex={-1} onChange={e => add(e.target.files)} />
            </div>
            {error && <p className="mt-2 text-xs text-red-600 dark:text-red-400 flex items-center gap-1" role="alert"><AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />{error}</p>}
            {picked.length > 0 && (
                <ul className="mt-3 flex flex-wrap gap-2" aria-label="Files to attach">
                    {picked.map((p, i) => (
                        <li key={`${p.file.name}-${i}`} className="relative group w-24">
                            <div className="w-24 h-20 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 overflow-hidden flex items-center justify-center">
                                {p.url
                                    // eslint-disable-next-line @next/next/no-img-element
                                    ? <img src={p.url} alt={`Preview of ${p.file.name}`} className="w-full h-full object-cover" />
                                    : <FileText className="w-8 h-8 text-red-500" aria-hidden="true" />}
                            </div>
                            <p className="mt-1 text-[11px] text-gray-600 dark:text-gray-400 truncate" title={p.file.name}>{p.file.name}</p>
                            <p className="text-[10px] text-gray-400">{formatBytes(p.file.size)}</p>
                            {!disabled && (
                                <button type="button" onClick={() => onChange(files.filter((_, j) => j !== i))} className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-gray-900/80 text-white flex items-center justify-center hover:bg-red-600 focus-visible:ring-2 focus-visible:ring-blue-500" aria-label={`Remove ${p.file.name}`}>
                                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                                </button>
                            )}
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}

export function UploadProgressBar({ percent }: { percent: number | null }) {
    if (percent === null) return null;
    return (
        <div className="mt-3" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} aria-label="Upload progress">
            <div className="h-1.5 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
                <div className="h-full bg-blue-600 transition-all" style={{ width: `${percent}%` }} />
            </div>
            <p className="mt-1 text-xs text-gray-500">{percent < 100 ? `Uploading… ${percent}%` : 'Processing…'}</p>
        </div>
    );
}

/* ───────────────────────── attachments: viewing ───────────────────────── */

/** Files are fetched with the user's token, so they never need a public URL. */
function useBlobUrl(path: string | null) {
    const [state, setState] = useState<{ url: string | null; error: boolean }>({ url: null, error: false });
    useEffect(() => {
        if (!path) return;
        let alive = true;
        let url: string | null = null;
        fetchAttachmentBlob(path).then(b => {
            url = URL.createObjectURL(b);
            if (alive) setState({ url, error: false });
            else URL.revokeObjectURL(url);
        }).catch(() => alive && setState({ url: null, error: true }));
        return () => { alive = false; if (url) URL.revokeObjectURL(url); };
    }, [path]);
    return state;
}

function ImageThumb({ att, path, onOpen }: { att: TicketAttachment; path: string; onOpen: () => void }) {
    const { url, error } = useBlobUrl(path);
    return (
        <button type="button" onClick={onOpen} className="block w-28 h-24 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 overflow-hidden focus-visible:ring-2 focus-visible:ring-blue-500" aria-label={`Open ${att.fileName}`}>
            {url
                // eslint-disable-next-line @next/next/no-img-element
                ? <img src={url} alt={att.fileName} className="w-full h-full object-cover" />
                : <span className="w-full h-full flex items-center justify-center text-gray-400">{error ? <ImageIcon className="w-6 h-6" aria-hidden="true" /> : <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />}</span>}
        </button>
    );
}

export function AttachmentList({ attachments, pathFor, tone = 'default' }: { attachments: TicketAttachment[]; pathFor: (attachmentId: string) => string; tone?: 'default' | 'onBlue' }) {
    const [open, setOpen] = useState<TicketAttachment | null>(null);
    const [downloading, setDownloading] = useState<string | null>(null);
    if (!attachments.length) return null;

    const download = async (a: TicketAttachment) => {
        setDownloading(a.id);
        try {
            const blob = await fetchAttachmentBlob(pathFor(a.id));
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = a.fileName;
            link.click();
            setTimeout(() => URL.revokeObjectURL(url), 10_000);
        } finally {
            setDownloading(null);
        }
    };

    const images = attachments.filter(a => a.isImage);
    const docs = attachments.filter(a => !a.isImage);
    return (
        <div className="mt-2 space-y-2">
            {images.length > 0 && (
                <div className="flex flex-wrap gap-2">
                    {images.map(a => <ImageThumb key={a.id} att={a} path={pathFor(a.id)} onOpen={() => setOpen(a)} />)}
                </div>
            )}
            {docs.length > 0 && (
                <ul className="space-y-1">
                    {docs.map(a => (
                        <li key={a.id}>
                            <button type="button" onClick={() => download(a)} className={`inline-flex items-center gap-2 text-sm rounded-lg px-2.5 py-1.5 border ${tone === 'onBlue' ? 'border-white/30 text-white hover:bg-white/10' : 'border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800'}`}>
                                {downloading === a.id ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> : <FileText className="w-4 h-4" aria-hidden="true" />}
                                <span className="truncate max-w-[14rem]">{a.fileName}</span>
                                <span className="text-xs opacity-70">{formatBytes(a.size)}</span>
                                <Download className="w-3.5 h-3.5 opacity-70" aria-hidden="true" />
                            </button>
                        </li>
                    ))}
                </ul>
            )}
            <Modal open={!!open} onClose={() => setOpen(null)} title={open?.fileName ?? ''} size="2xl" bodyClassName="p-3">
                {open && <FullImage path={pathFor(open.id)} name={open.fileName} />}
            </Modal>
        </div>
    );
}

function FullImage({ path, name }: { path: string; name: string }) {
    const { url, error } = useBlobUrl(path);
    if (error) return <p className="text-sm text-red-600 p-4">This image could not be loaded.</p>;
    // eslint-disable-next-line @next/next/no-img-element
    return url ? <img src={url} alt={name} className="max-w-full max-h-[75dvh] mx-auto rounded-lg" /> : <div className="h-64 flex items-center justify-center"><Loader2 className="w-6 h-6 animate-spin text-gray-400" aria-hidden="true" /></div>;
}
