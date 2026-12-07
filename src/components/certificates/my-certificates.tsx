"use client";

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import toast from 'react-hot-toast';
import { Award, BadgeCheck, Copy, Download, Eye, ShieldX } from 'lucide-react';
import { myCertificatesApi, apiErrorMessage, apiUrl } from '@/services/api/certificate.api';
import type { MyCertificate } from '@/types/certificates';
import { EmptyState, PdfPreviewModal, cardCls, fmtDay, secondaryBtn } from './shared';

/**
 * /certificates — the signed-in student's own certificates. Files are opened
 * through short-lived signed links the API issues only to the owner of an
 * active certificate. A notification links here with ?open=<certificate id>.
 */
export function MyCertificates() {
    const router = useRouter();
    const params = useSearchParams();
    const [rows, setRows] = useState<MyCertificate[] | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [view, setView] = useState<{ cert: MyCertificate; url: string | null; error: string | null } | null>(null);

    useEffect(() => {
        myCertificatesApi.list().then(d => setRows(d.certificates)).catch(e => setError(apiErrorMessage(e, 'Could not load your certificates')));
    }, []);

    const open = useCallback(async (cert: MyCertificate) => {
        if (cert.status !== 'active') return;
        setView({ cert, url: null, error: null });
        try {
            const { path } = await myCertificatesApi.downloadLink(cert.id, 'inline');
            setView({ cert, url: apiUrl(path), error: null });
        } catch (e) {
            setView({ cert, url: null, error: apiErrorMessage(e, 'The certificate could not be opened') });
        }
    }, []);

    const download = async (cert: MyCertificate) => {
        try {
            const { path } = await myCertificatesApi.downloadLink(cert.id, 'attachment');
            window.location.href = apiUrl(path);
        } catch (e) { toast.error(apiErrorMessage(e, 'The certificate could not be downloaded')); }
    };

    // Deep link from the notification.
    const openParam = params.get('open');
    useEffect(() => {
        if (!openParam || !rows) return;
        const cert = rows.find(r => r.certificateNumber === openParam.toUpperCase() || r.id === openParam);
        if (cert?.status === 'active') open(cert);
        router.replace('/certificates', { scroll: false });
    }, [openParam, rows, open, router]);

    const copy = (n: string) => navigator.clipboard?.writeText(n).then(() => toast.success('Certificate ID copied')).catch(() => undefined);

    return (
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
            <div className="mb-6">
                <h1 className="text-2xl font-bold text-gray-900 dark:text-white">My Certificates</h1>
                <p className="mt-0.5 text-sm text-gray-500 dark:text-gray-400">Certificates issued to you. Anyone can check one with its certificate ID on the verification page.</p>
            </div>

            {error ? <p className="text-sm text-red-600" role="alert">{error}</p> : !rows ? (
                <div className="grid sm:grid-cols-2 gap-4" role="status" aria-label="Loading">{[0, 1].map(i => <div key={i} className="h-44 bg-gray-100 dark:bg-gray-800/60 rounded-2xl animate-pulse" />)}</div>
            ) : rows.length === 0 ? (
                <div className={cardCls}>
                    <EmptyState icon={<Award className="w-6 h-6" />} title="No certificates yet">
                        When you complete a course or internship and a certificate is issued to you, it appears here and you get a notification.
                    </EmptyState>
                </div>
            ) : (
                <ul className="grid sm:grid-cols-2 gap-4">
                    {rows.map(c => {
                        const revoked = c.status === 'revoked';
                        return (
                            <li key={c.id} className={`${cardCls} p-5 flex flex-col ${revoked ? 'opacity-80' : ''}`}>
                                <div className="flex items-start gap-3">
                                    <div className={`shrink-0 w-11 h-11 rounded-xl flex items-center justify-center ${revoked ? 'bg-red-50 text-red-500 dark:bg-red-500/10' : 'bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-300'}`} aria-hidden="true">
                                        {revoked ? <ShieldX className="w-6 h-6" /> : <Award className="w-6 h-6" />}
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <p className="text-xs font-semibold text-gray-500 dark:text-gray-400">{c.certificateType}</p>
                                        <h2 className="font-semibold text-gray-900 dark:text-white leading-snug">{c.title ?? c.certificateType}</h2>
                                        {(c.courseName || c.batchName) && <p className="text-xs text-gray-500 mt-0.5">{[c.courseName, c.batchName].filter(Boolean).join(' · ')}</p>}
                                    </div>
                                    {revoked
                                        ? <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-300">Revoked</span>
                                        : <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300"><BadgeCheck className="w-3 h-3" aria-hidden="true" />Valid</span>}
                                </div>
                                <dl className="mt-4 grid grid-cols-2 gap-2 text-sm">
                                    <div><dt className="text-xs text-gray-500">Issued</dt><dd className="text-gray-900 dark:text-gray-100">{fmtDay(c.issueDate)}</dd></div>
                                    <div><dt className="text-xs text-gray-500">Certificate ID</dt><dd className="font-mono text-xs text-gray-900 dark:text-gray-100 flex items-center gap-1">{c.certificateNumber}
                                        <button type="button" onClick={() => copy(c.certificateNumber)} className="p-0.5 text-gray-400 hover:text-gray-700" aria-label="Copy certificate ID"><Copy className="w-3 h-3" /></button></dd></div>
                                </dl>
                                {revoked && <p className="mt-3 text-xs text-red-700 dark:text-red-300">This certificate was revoked{c.revokedAt ? ` on ${fmtDay(c.revokedAt)}` : ''} and is no longer valid. Contact support if you think this is a mistake.</p>}
                                <div className="mt-auto pt-4 flex flex-wrap gap-2">
                                    {!revoked && <button type="button" className={`${secondaryBtn} py-1.5`} onClick={() => open(c)}><Eye className="w-4 h-4" aria-hidden="true" /> View</button>}
                                    {!revoked && <button type="button" className={`${secondaryBtn} py-1.5`} onClick={() => download(c)}><Download className="w-4 h-4" aria-hidden="true" /> Download PDF</button>}
                                    <Link href={c.verificationPath} className="inline-flex items-center px-3 py-1.5 text-sm font-medium text-blue-600 hover:underline">Verification page</Link>
                                </div>
                            </li>
                        );
                    })}
                </ul>
            )}

            <PdfPreviewModal open={!!view} onClose={() => setView(null)} title={view?.cert.title ?? view?.cert.certificateType ?? ''} description={view ? `Certificate ID ${view.cert.certificateNumber}` : undefined}
                url={view?.url} loading={!!view && !view.url && !view.error} error={view?.error} fileName={view ? `Certificate-${view.cert.certificateNumber}.pdf` : undefined} />
        </div>
    );
}
