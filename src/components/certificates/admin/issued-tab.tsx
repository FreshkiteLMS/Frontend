"use client";

import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Award, Bell, Download, Eye, RotateCcw, Search, ShieldOff } from 'lucide-react';
import { Modal } from '@/components/ui/modal';
import { certificateAdminApi, apiErrorMessage, apiUrl } from '@/services/api/certificate.api';
import type { CertificateDetail, CertificateMeta, IssuedCertificate, IssuedList } from '@/types/certificates';
import { CertificateStatusBadge, EmptyState, GenerationBadge, PdfPreviewModal, StatCard, cardCls, fmtDateTime, fmtDay, inputCls, labelCls, notificationLabel, primaryBtn, secondaryBtn } from '../shared';
import type { CertificateOptions } from './use-certificate-options';

interface Filters { q: string; status: string; generation: string; type: string; batchId: string; courseId: string; from: string; to: string }
const EMPTY: Filters = { q: '', status: '', generation: '', type: '', batchId: '', courseId: '', from: '', to: '' };

export function IssuedTab({ meta, options, openId, onOpen }: { meta: CertificateMeta; options: CertificateOptions; openId: string | null; onOpen: (id: string | null) => void }) {
    const [filters, setFilters] = useState<Filters>(EMPTY);
    const [page, setPage] = useState(1);
    const [data, setData] = useState<IssuedList | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [nonce, setNonce] = useState(0);
    const set = (p: Partial<Filters>) => { setFilters(f => ({ ...f, ...p })); setPage(1); };

    useEffect(() => {
        let alive = true;
        const t = setTimeout(() => {
            certificateAdminApi.issued({ ...filters, page, limit: 25 })
                .then(d => { if (alive) { setData(d); setError(null); } })
                .catch(e => alive && setError(apiErrorMessage(e, 'Could not load certificates')));
        }, 250);
        return () => { alive = false; clearTimeout(t); };
    }, [filters, page, nonce]);

    const s = data?.stats;
    return (
        <div className="space-y-5">
            {s && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <StatCard label="Active" value={s.active} tone="text-emerald-600 dark:text-emerald-400" onClick={() => set({ status: 'active', generation: '' })} active={filters.status === 'active'} />
                    <StatCard label="Revoked" value={s.revoked} tone="text-red-600 dark:text-red-400" onClick={() => set({ status: 'revoked', generation: '' })} active={filters.status === 'revoked'} />
                    <StatCard label="Superseded" value={s.superseded} tone="text-gray-600" hint="replaced by a newer version" onClick={() => set({ status: 'superseded', generation: '' })} active={filters.status === 'superseded'} />
                    <StatCard label="Failed generations" value={s.failed} tone="text-amber-600 dark:text-amber-400" hint="can be retried" onClick={() => set({ status: '', generation: 'failed' })} active={filters.generation === 'failed'} />
                </div>
            )}

            <div className={`${cardCls} p-3 flex flex-wrap gap-2 items-end`}>
                <div className="relative flex-1 min-w-[220px]">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" aria-hidden="true" />
                    <input value={filters.q} onChange={e => set({ q: e.target.value })} placeholder="Student name, email, Student ID or certificate ID" aria-label="Search certificates" className={`${inputCls} pl-9`} />
                </div>
                <select value={filters.status} onChange={e => set({ status: e.target.value })} aria-label="Status" className={`${inputCls} w-auto`}>
                    <option value="">Any status</option><option value="active">Active</option><option value="revoked">Revoked</option><option value="superseded">Superseded</option><option value="pending">Not issued yet</option>
                </select>
                <select value={filters.type} onChange={e => set({ type: e.target.value })} aria-label="Type" className={`${inputCls} w-auto`}>
                    <option value="">Any type</option>{meta.types.map(t => <option key={t.key} value={t.key}>{t.label}</option>)}
                </select>
                <select value={filters.batchId} onChange={e => set({ batchId: e.target.value })} aria-label="Batch" className={`${inputCls} w-auto max-w-[200px]`}>
                    <option value="">Any batch</option>{options.batches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                </select>
                <select value={filters.courseId} onChange={e => set({ courseId: e.target.value })} aria-label="Course" className={`${inputCls} w-auto max-w-[200px]`}>
                    <option value="">Any course</option>{options.courses.map(c => <option key={c.id} value={c.id}>{c.title}</option>)}
                </select>
                <label className="text-xs text-gray-500">Issued from<input type="date" value={filters.from} onChange={e => set({ from: e.target.value })} className={`${inputCls} w-auto mt-0.5`} /></label>
                <label className="text-xs text-gray-500">to<input type="date" value={filters.to} onChange={e => set({ to: e.target.value })} className={`${inputCls} w-auto mt-0.5`} /></label>
                {JSON.stringify(filters) !== JSON.stringify(EMPTY) && <button type="button" className="text-sm font-semibold text-blue-600 px-2 py-2" onClick={() => set(EMPTY)}>Clear</button>}
            </div>

            {error ? <p className="text-sm text-red-600" role="alert">{error}</p> : !data ? (
                <div className="h-60 bg-gray-100 dark:bg-gray-800/60 rounded-2xl animate-pulse" role="status" aria-label="Loading" />
            ) : data.rows.length === 0 ? (
                <div className={cardCls}><EmptyState icon={<Award className="w-6 h-6" />} title={JSON.stringify(filters) === JSON.stringify(EMPTY) ? 'No certificates issued yet' : 'No certificates match'}>{JSON.stringify(filters) === JSON.stringify(EMPTY) ? 'Certificates you generate appear here.' : 'Try other filters.'}</EmptyState></div>
            ) : (
                <div className={`${cardCls} overflow-hidden`}>
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="bg-gray-50 dark:bg-gray-800/60 text-left text-xs text-gray-500">
                                <tr><th className="p-3">Certificate ID</th><th className="p-3">Student</th><th className="p-3">Type · template</th><th className="p-3">Course · batch</th><th className="p-3">Issued</th><th className="p-3">Generation</th><th className="p-3">Status</th></tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                                {data.rows.map(c => (
                                    <tr key={c.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/40 cursor-pointer" onClick={() => onOpen(c.id)}>
                                        <td className="p-3 font-mono text-xs"><button type="button" className="hover:underline text-blue-700 dark:text-blue-300" onClick={e => { e.stopPropagation(); onOpen(c.id); }}>{c.certificateNumber}</button>{c.version > 1 && <span className="ml-1 text-gray-400">v{c.version}</span>}</td>
                                        <td className="p-3"><p className="font-medium text-gray-900 dark:text-white">{c.studentName}</p><p className="text-xs text-gray-500">{c.studentCode ?? c.studentEmail}</p></td>
                                        <td className="p-3"><p className="text-gray-800 dark:text-gray-200">{c.certificateTypeLabel}</p><p className="text-xs text-gray-500">{c.templateName}</p></td>
                                        <td className="p-3 text-xs text-gray-600 dark:text-gray-400"><p>{c.courseName ?? '—'}</p><p>{c.batchName ?? ''}</p></td>
                                        <td className="p-3 text-xs whitespace-nowrap">{fmtDay(c.issueDate)}</td>
                                        <td className="p-3"><GenerationBadge status={c.generationStatus} /></td>
                                        <td className="p-3"><CertificateStatusBadge status={c.status} /></td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    <div className="flex items-center justify-between gap-2 p-3 border-t border-gray-100 dark:border-gray-800 text-sm text-gray-500">
                        <span>{data.total} certificate{data.total === 1 ? '' : 's'} · page {data.page} of {data.totalPages}</span>
                        <div className="flex gap-2">
                            <button type="button" className={secondaryBtn} disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</button>
                            <button type="button" className={secondaryBtn} disabled={page >= data.totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
                        </div>
                    </div>
                </div>
            )}

            {openId && <CertificateDrawer id={openId} onClose={() => onOpen(null)} onChanged={() => setNonce(n => n + 1)} onOpen={onOpen} />}
        </div>
    );
}

const ACTION_LABEL: Record<string, string> = {
    'certificate.issued': 'Issued', 'certificate.regenerated': 'Issued (regenerated)', 'certificate.superseded': 'Superseded by a newer version',
    'certificate.revoked': 'Revoked', 'certificate.generation_failed': 'Generation failed', 'certificate.generation_retried': 'Generation retried',
    'certificate.notification_sent': 'Student notified', 'certificate.notification_resent': 'Notification resent',
};

function CertificateDrawer({ id, onClose, onChanged, onOpen }: { id: string; onClose: () => void; onChanged: () => void; onOpen: (id: string) => void }) {
    const [detail, setDetail] = useState<CertificateDetail | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [busy, setBusy] = useState<string | null>(null);
    const [view, setView] = useState<string | null>(null);
    const [revoking, setRevoking] = useState(false);
    const [reason, setReason] = useState('');

    const load = () => certificateAdminApi.certificate(id).then(d => { setDetail(d); setError(null); }).catch(e => setError(apiErrorMessage(e, 'Could not load the certificate')));
    // eslint-disable-next-line react-hooks/exhaustive-deps
    useEffect(() => { setDetail(null); load(); }, [id]);

    const c = detail?.certificate;
    const run = async (key: string, fn: () => Promise<unknown>, ok: string) => {
        setBusy(key);
        try { await fn(); toast.success(ok); await load(); onChanged(); } catch (e) { toast.error(apiErrorMessage(e, 'That did not work')); } finally { setBusy(null); }
    };
    const openFile = async (disposition: 'inline' | 'attachment') => {
        if (!c) return;
        try {
            const { path } = await certificateAdminApi.downloadLink(c.id, disposition);
            if (disposition === 'attachment') window.location.href = apiUrl(path); else setView(apiUrl(path));
        } catch (e) { toast.error(apiErrorMessage(e, 'Could not open the PDF')); }
    };

    return (
        <Modal open onClose={onClose} title={c ? c.certificateNumber : 'Certificate'} description={c ? `${c.certificateTypeLabel} · ${c.studentName}` : undefined} size="xl"
            footer={c && (
                <div className="flex flex-wrap justify-end gap-2">
                    {c.hasFile && <button type="button" className={secondaryBtn} onClick={() => openFile('inline')}><Eye className="w-4 h-4" aria-hidden="true" /> Preview</button>}
                    {c.hasFile && <button type="button" className={secondaryBtn} onClick={() => openFile('attachment')}><Download className="w-4 h-4" aria-hidden="true" /> Download</button>}
                    {c.generationStatus === 'failed' && <button type="button" className={secondaryBtn} disabled={!!busy} onClick={() => run('retry', () => certificateAdminApi.retry(c.id), 'Certificate generated')}><RotateCcw className="w-4 h-4" aria-hidden="true" /> {busy === 'retry' ? 'Retrying…' : 'Retry generation'}</button>}
                    {c.status === 'active' && <button type="button" className={secondaryBtn} disabled={!!busy} onClick={() => run('resend', () => certificateAdminApi.resend(c.id), 'Notification sent')}><Bell className="w-4 h-4" aria-hidden="true" /> {busy === 'resend' ? 'Sending…' : 'Resend notification'}</button>}
                    {c.status === 'active' && <button type="button" className={`${secondaryBtn} text-red-600 dark:text-red-400`} onClick={() => { setReason(''); setRevoking(true); }}><ShieldOff className="w-4 h-4" aria-hidden="true" /> Revoke</button>}
                </div>
            )}>
            {error ? <p className="text-sm text-red-600" role="alert">{error}</p> : !c || !detail ? (
                <div className="h-40 bg-gray-100 dark:bg-gray-800/60 rounded-xl animate-pulse" role="status" aria-label="Loading" />
            ) : (
                <div className="space-y-5 text-sm">
                    <div className="flex flex-wrap items-center gap-2">
                        <CertificateStatusBadge status={c.status} /><GenerationBadge status={c.generationStatus} />
                        {c.version > 1 && <span className="text-xs text-gray-500">Version {c.version}</span>}
                    </div>
                    {c.status === 'revoked' && (
                        <div className="p-3 rounded-xl bg-red-50 dark:bg-red-500/10 text-red-800 dark:text-red-200">Revoked {fmtDateTime(c.revokedAt)}{c.revokedByName ? ` by ${c.revokedByName}` : ''}: {c.revocationReason}</div>
                    )}
                    {c.generationError && c.generationStatus === 'failed' && <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-500/10 text-amber-900 dark:text-amber-100">Generation failed: {c.generationError}</div>}
                    <dl className="grid sm:grid-cols-2 gap-x-6 gap-y-2">
                        {([
                            ['Student', `${c.studentName} (${c.studentEmail})`], ['Student ID', c.studentCode ?? '—'],
                            ['For', c.title ?? '—'], ['Template', `${c.templateName} (revision ${c.templateRevision})`],
                            ['Course', c.courseName ?? '—'], ['Batch', c.batchName ?? '—'],
                            ['Issue date', fmtDay(c.issueDate)], ['Generated', c.issuedAt ? `${fmtDateTime(c.issuedAt)} by ${c.generatedByName || 'admin'}` : '—'],
                            ['Notification', `${notificationLabel(c.notification.status)}${c.notification.sentCount > 1 ? ` (${c.notification.sentCount} sent)` : ''}${c.notification.lastError && c.notification.status !== 'sent' ? ` — ${c.notification.lastError}` : ''}`],
                            ['Regeneration reason', c.regenerationReason ?? '—'],
                        ] as const).map(([k, v]) => (
                            <div key={k}><dt className="text-xs text-gray-500">{k}</dt><dd className="text-gray-900 dark:text-gray-100 break-words">{v}</dd></div>
                        ))}
                    </dl>

                    {detail.versions.length > 1 && (
                        <div>
                            <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Versions</h3>
                            <ul className="space-y-1">
                                {detail.versions.map(v => (
                                    <li key={v.id} className="flex items-center gap-2">
                                        <span className="text-xs text-gray-500 w-8">v{v.version}</span>
                                        <button type="button" className={`font-mono text-xs ${v.id === c.id ? 'font-bold' : 'text-blue-600 hover:underline'}`} disabled={v.id === c.id} onClick={() => onOpen(v.id)}>{v.certificateNumber}</button>
                                        <CertificateStatusBadge status={v.status} />
                                        <span className="text-xs text-gray-500">{fmtDay(v.issueDate)}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}

                    <details>
                        <summary className="text-xs font-semibold text-gray-500 uppercase tracking-wide cursor-pointer">Values printed on the certificate</summary>
                        <dl className="mt-2 grid sm:grid-cols-2 gap-x-6 gap-y-1">
                            {Object.entries(detail.values).filter(([, v]) => v).map(([k, v]) => <div key={k}><dt className="text-xs text-gray-500 font-mono">{k}</dt><dd className="text-gray-800 dark:text-gray-200 break-all">{v}</dd></div>)}
                        </dl>
                    </details>

                    <div>
                        <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">History</h3>
                        <ol className="space-y-1.5 border-l border-gray-200 dark:border-gray-700 pl-3">
                            {detail.history.map(h => (
                                <li key={h.id} className="text-xs"><span className="font-medium text-gray-800 dark:text-gray-200">{ACTION_LABEL[h.action] ?? h.action}</span> <span className="text-gray-500">· {h.by} · {fmtDateTime(h.at)}</span>{h.reason && <p className="text-gray-600 dark:text-gray-400">“{h.reason}”</p>}</li>
                            ))}
                            {detail.history.length === 0 && <li className="text-xs text-gray-500">No history yet.</li>}
                        </ol>
                    </div>
                </div>
            )}

            <PdfPreviewModal open={!!view} onClose={() => setView(null)} title={c?.certificateNumber ?? ''} url={view} fileName={`Certificate-${c?.certificateNumber}.pdf`} />
            <Modal open={revoking} onClose={() => busy !== 'revoke' && setRevoking(false)} title="Revoke certificate" size="md"
                description="The student can no longer download it, and public verification will show it as revoked. The record and history are kept."
                footer={<div className="flex justify-end gap-2">
                    <button type="button" className={secondaryBtn} onClick={() => setRevoking(false)} disabled={busy === 'revoke'}>Cancel</button>
                    <button type="button" className={`${primaryBtn} bg-red-600 hover:bg-red-700`} disabled={busy === 'revoke' || reason.trim().length < 5}
                        onClick={() => c && run('revoke', () => certificateAdminApi.revoke(c.id, reason.trim()), 'Certificate revoked').then(() => setRevoking(false))}>{busy === 'revoke' ? 'Revoking…' : 'Revoke'}</button>
                </div>}>
                <label htmlFor="revoke-reason" className={labelCls}>Reason (kept in the audit trail)</label>
                <textarea id="revoke-reason" rows={3} maxLength={500} value={reason} onChange={e => setReason(e.target.value)} className={inputCls} placeholder="e.g. Issued to the wrong student" />
            </Modal>
        </Modal>
    );
}

export type { IssuedCertificate };
