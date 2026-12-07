"use client";

import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { ArrowLeft, Ban, Download, FileText, Layers, RotateCcw } from 'lucide-react';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { certificateAdminApi, apiErrorMessage, apiUrl } from '@/services/api/certificate.api';
import type { GenerationJob, JobItem, JobItemStatus, Paged } from '@/types/certificates';
import { EmptyState, ItemStatusLabel, JobStatusBadge, PdfPreviewModal, StatCard, cardCls, fmtDateTime, fmtDay, fmtRelative, inputCls, secondaryBtn } from '../shared';
import type { CertificateOptions } from './use-certificate-options';

const isRunning = (j: GenerationJob) => j.status === 'queued' || j.status === 'processing';

export function JobsTab({ options, openJobId, onOpenJob }: { options: CertificateOptions; openJobId: string | null; onOpenJob: (id: string | null) => void }) {
    void options;
    if (openJobId) return <JobDetail jobId={openJobId} onBack={() => onOpenJob(null)} />;
    return <JobList onOpen={onOpenJob} />;
}

function JobList({ onOpen }: { onOpen: (id: string) => void }) {
    const [data, setData] = useState<Paged<GenerationJob> | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [page, setPage] = useState(1);
    const [tick, setTick] = useState(0);

    useEffect(() => {
        certificateAdminApi.jobs({ page, limit: 20 }).then(d => { setData(d); setError(null); }).catch(e => setError(apiErrorMessage(e, 'Could not load jobs')));
    }, [page, tick]);
    // Refresh while anything is running.
    useEffect(() => {
        if (!data?.rows.some(isRunning)) return;
        const t = setInterval(() => setTick(n => n + 1), 4000);
        return () => clearInterval(t);
    }, [data]);

    if (error) return <p className="text-sm text-red-600" role="alert">{error}</p>;
    if (!data) return <div className="h-40 bg-gray-100 dark:bg-gray-800/60 rounded-2xl animate-pulse" role="status" aria-label="Loading" />;
    if (!data.rows.length) return <div className={cardCls}><EmptyState icon={<Layers className="w-6 h-6" />} title="No bulk generations yet">Generate certificates for a whole batch from the Generate tab; each run appears here with its progress.</EmptyState></div>;

    return (
        <div className={`${cardCls} overflow-hidden`}>
            <div className="overflow-x-auto">
                <table className="w-full text-sm">
                    <thead className="bg-gray-50 dark:bg-gray-800/60 text-left text-xs text-gray-500">
                        <tr><th className="p-3">Batch</th><th className="p-3">Template</th><th className="p-3">Status</th><th className="p-3">Progress</th><th className="p-3">Started</th></tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                        {data.rows.map(j => (
                            <tr key={j.id} onClick={() => onOpen(j.id)} className="cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800/40">
                                <td className="p-3"><button type="button" className="font-medium text-gray-900 dark:text-white hover:underline text-left" onClick={e => { e.stopPropagation(); onOpen(j.id); }}>{j.batchName}</button><p className="text-xs text-gray-500">{j.total} students · by {j.initiatedByName || 'admin'}</p></td>
                                <td className="p-3 text-gray-700 dark:text-gray-300">{j.templateName}</td>
                                <td className="p-3"><JobStatusBadge status={j.status} /></td>
                                <td className="p-3 min-w-[180px]"><Progress job={j} /></td>
                                <td className="p-3 text-xs text-gray-500">{fmtRelative(j.createdAt)}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            {data.totalPages > 1 && (
                <div className="flex justify-end gap-2 p-3 border-t border-gray-100 dark:border-gray-800">
                    <button type="button" className={secondaryBtn} disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</button>
                    <button type="button" className={secondaryBtn} disabled={page >= data.totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
                </div>
            )}
        </div>
    );
}

function Progress({ job }: { job: GenerationJob }) {
    const done = job.succeeded + job.failed + job.skipped;
    return (
        <div>
            <div className="h-2 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden flex" role="progressbar" aria-valuenow={job.percent} aria-valuemin={0} aria-valuemax={100} aria-label="Progress">
                <div className="bg-emerald-500" style={{ width: `${(job.succeeded / Math.max(1, job.total)) * 100}%` }} />
                <div className="bg-amber-400" style={{ width: `${(job.skipped / Math.max(1, job.total)) * 100}%` }} />
                <div className="bg-red-500" style={{ width: `${(job.failed / Math.max(1, job.total)) * 100}%` }} />
            </div>
            <p className="mt-1 text-xs text-gray-500">{done} / {job.total} · {job.percent}%{job.failed ? ` · ${job.failed} failed` : ''}</p>
        </div>
    );
}

const ITEM_FILTERS: { value: '' | JobItemStatus; label: string }[] = [
    { value: '', label: 'All students' }, { value: 'succeeded', label: 'Generated' }, { value: 'failed', label: 'Failed' },
    { value: 'skipped', label: 'Skipped' }, { value: 'pending', label: 'Pending' },
];

function JobDetail({ jobId, onBack }: { jobId: string; onBack: () => void }) {
    const [job, setJob] = useState<GenerationJob | null>(null);
    const [items, setItems] = useState<JobItem[]>([]);
    const [filter, setFilter] = useState<'' | JobItemStatus>('');
    const [error, setError] = useState<string | null>(null);
    const [tick, setTick] = useState(0);
    const [busy, setBusy] = useState(false);
    const [confirmCancel, setConfirmCancel] = useState(false);
    const [view, setView] = useState<{ name: string; url: string | null; error: string | null } | null>(null);

    useEffect(() => {
        certificateAdminApi.job(jobId, { status: filter || undefined, limit: 2000 })
            .then(d => { setJob(d.job); setItems(d.items); setError(null); })
            .catch(e => setError(apiErrorMessage(e, 'Could not load this job')));
    }, [jobId, filter, tick]);
    useEffect(() => {
        if (!job || !isRunning(job)) return;
        const t = setInterval(() => setTick(n => n + 1), 2500);
        return () => clearInterval(t);
    }, [job]);

    const act = async (fn: () => Promise<{ job: GenerationJob; items: JobItem[] }>, ok: string) => {
        setBusy(true);
        try { const d = await fn(); setJob(d.job); setFilter(''); setTick(n => n + 1); toast.success(ok); } catch (e) { toast.error(apiErrorMessage(e, 'That did not work')); } finally { setBusy(false); setConfirmCancel(false); }
    };

    const open = async (item: JobItem, disposition: 'inline' | 'attachment') => {
        if (!item.certificate) return;
        try {
            const { path } = await certificateAdminApi.downloadLink(item.certificate.id, disposition);
            if (disposition === 'attachment') window.location.href = apiUrl(path);
            else setView({ name: item.studentName, url: apiUrl(path), error: null });
        } catch (e) { toast.error(apiErrorMessage(e, 'Could not open the certificate')); }
    };

    /** The full report as CSV (every student, every outcome). */
    const downloadReport = async () => {
        try {
            const all = await certificateAdminApi.job(jobId, { limit: 2000 });
            const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
            const rows = [['Student', 'Email', 'Status', 'Certificate ID', 'Attempts', 'Error'], ...all.items.map(i => [i.studentName, i.studentEmail, i.status, i.certificate?.certificateNumber ?? i.existingCertificate?.certificateNumber ?? '', i.attempts, i.error ?? ''])];
            const blob = new Blob([rows.map(r => r.map(esc).join(',')).join('\n')], { type: 'text/csv' });
            const a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = `certificates-${all.job.batchName.replace(/[^\w-]+/g, '-')}-${jobId.slice(0, 8)}.csv`;
            a.click();
            setTimeout(() => URL.revokeObjectURL(a.href), 1000);
        } catch (e) { toast.error(apiErrorMessage(e, 'Could not build the report')); }
    };

    if (error) return <p className="text-sm text-red-600" role="alert">{error}</p>;
    if (!job) return <div className="h-40 bg-gray-100 dark:bg-gray-800/60 rounded-2xl animate-pulse" role="status" aria-label="Loading" />;

    return (
        <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-3">
                <button type="button" onClick={onBack} className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800" aria-label="Back to all jobs"><ArrowLeft className="w-5 h-5" /></button>
                <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2"><h2 className="text-lg font-bold text-gray-900 dark:text-white truncate">{job.batchName}</h2><JobStatusBadge status={job.status} /></div>
                    <p className="text-xs text-gray-500">{job.templateName} · issue date {fmtDay(job.issueDate)} · started {fmtDateTime(job.createdAt)} by {job.initiatedByName || 'admin'}{job.completedAt ? ` · finished ${fmtDateTime(job.completedAt)}` : ''}</p>
                </div>
                <button type="button" className={secondaryBtn} onClick={downloadReport}><FileText className="w-4 h-4" aria-hidden="true" /> Report (CSV)</button>
                {job.failed > 0 && !isRunning(job) && job.status !== 'cancelled' && <button type="button" className={secondaryBtn} disabled={busy} onClick={() => act(() => certificateAdminApi.retryJob(jobId), 'Retrying the failed students')}><RotateCcw className="w-4 h-4" aria-hidden="true" /> Retry failed ({job.failed})</button>}
                {isRunning(job) && <button type="button" className={`${secondaryBtn} text-red-600`} disabled={busy} onClick={() => setConfirmCancel(true)}><Ban className="w-4 h-4" aria-hidden="true" /> Cancel</button>}
            </div>

            <div className={`${cardCls} p-4`}>
                <Progress job={job} />
                {isRunning(job) && <p className="mt-2 text-xs text-gray-500">Running in the background — you can leave this page; it carries on.</p>}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <StatCard label="Students" value={job.total} />
                <StatCard label="Pending" value={job.pending} tone="text-blue-600 dark:text-blue-400" onClick={() => setFilter('pending')} active={filter === 'pending'} />
                <StatCard label="Generated" value={job.succeeded} tone="text-emerald-600 dark:text-emerald-400" onClick={() => setFilter('succeeded')} active={filter === 'succeeded'} />
                <StatCard label="Failed" value={job.failed} tone="text-red-600 dark:text-red-400" onClick={() => setFilter('failed')} active={filter === 'failed'} />
                <StatCard label="Skipped" value={job.skipped} tone="text-amber-600 dark:text-amber-400" hint="already had it" onClick={() => setFilter('skipped')} active={filter === 'skipped'} />
            </div>

            <div className={`${cardCls} overflow-hidden`}>
                <div className="p-3 border-b border-gray-100 dark:border-gray-800 flex items-center gap-2">
                    <select value={filter} onChange={e => setFilter(e.target.value as '' | JobItemStatus)} aria-label="Show" className={`${inputCls} w-auto py-1.5`}>
                        {ITEM_FILTERS.map(f => <option key={f.value} value={f.value}>{f.label}</option>)}
                    </select>
                    <span className="text-xs text-gray-500">{items.length} shown</span>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead className="bg-gray-50 dark:bg-gray-800/60 text-left text-xs text-gray-500">
                            <tr><th className="p-3">Student</th><th className="p-3">Result</th><th className="p-3">Certificate</th><th className="p-3"><span className="sr-only">Actions</span></th></tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                            {items.length === 0 && <tr><td colSpan={4} className="p-6 text-center text-gray-500">Nothing here.</td></tr>}
                            {items.map(i => (
                                <tr key={i.id}>
                                    <td className="p-3"><p className="font-medium text-gray-900 dark:text-white">{i.studentName || i.studentEmail}</p><p className="text-xs text-gray-500">{i.studentEmail}</p></td>
                                    <td className="p-3">
                                        <ItemStatusLabel status={i.status} />
                                        {i.error && i.status !== 'succeeded' && <p className={`text-xs mt-0.5 max-w-md ${i.status === 'failed' ? 'text-red-600 dark:text-red-400' : 'text-gray-500'}`}>{i.error}</p>}
                                        {i.attempts > 1 && <p className="text-xs text-gray-400">{i.attempts} attempts</p>}
                                    </td>
                                    <td className="p-3 text-xs font-mono text-gray-600 dark:text-gray-400">{i.certificate?.certificateNumber ?? i.existingCertificate?.certificateNumber ?? '—'}</td>
                                    <td className="p-3 text-right whitespace-nowrap">
                                        {i.certificate?.generationStatus === 'generated' && (
                                            <>
                                                <button type="button" className="text-xs font-semibold text-blue-600 hover:underline mr-3" onClick={() => open(i, 'inline')}>View</button>
                                                <button type="button" className="text-xs font-semibold text-blue-600 hover:underline inline-flex items-center gap-1" onClick={() => open(i, 'attachment')}><Download className="w-3 h-3" aria-hidden="true" />PDF</button>
                                            </>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            <PdfPreviewModal open={!!view} onClose={() => setView(null)} title={view?.name ?? ''} url={view?.url} error={view?.error} fileName="certificate.pdf" />
            <ConfirmDialog open={confirmCancel} busy={busy} title="Cancel this run?" message="Students not processed yet will not get a certificate from this run. Certificates already generated stay issued." confirmLabel="Cancel run" cancelLabel="Keep running"
                onConfirm={() => act(() => certificateAdminApi.cancelJob(jobId), 'Run cancelled')} onCancel={() => setConfirmCancel(false)} />
        </div>
    );
}
