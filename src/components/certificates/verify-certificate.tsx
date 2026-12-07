"use client";

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { BadgeCheck, Loader2, Search, ShieldAlert, ShieldX } from 'lucide-react';
import { publicCertificatesApi, apiErrorCode } from '@/services/api/certificate.api';
import type { Verification } from '@/types/certificates';
import { cardCls, fmtDay, inputCls, primaryBtn } from './shared';

/**
 * Public certificate verification (/verify and /verify/[id]). No sign-in.
 * Shows only what the API publishes: validity, number, the holder's name (per
 * the platform's privacy setting), type, issuer and dates — never contact details.
 */
export function VerifyCertificate({ number }: { number?: string }) {
    const router = useRouter();
    const [input, setInput] = useState(number ?? '');
    const [state, setState] = useState<{ loading: boolean; result: Verification | null; notFound: boolean; error: string | null }>({ loading: !!number, result: null, notFound: false, error: null });

    useEffect(() => {
        if (!number) return;
        setState({ loading: true, result: null, notFound: false, error: null });
        publicCertificatesApi.verify(number)
            .then(result => setState({ loading: false, result, notFound: false, error: null }))
            .catch(e => setState({ loading: false, result: null, notFound: apiErrorCode(e) === 'CERTIFICATE_NOT_FOUND' || (e as { response?: { status?: number } })?.response?.status === 404, error: 'Verification is unavailable right now. Please try again.' }));
    }, [number]);

    const r = state.result;
    return (
        <div className="max-w-xl mx-auto px-4 py-12">
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white text-center">Verify a certificate</h1>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400 text-center">Enter the certificate ID printed on the certificate.</p>
            <form className="mt-6 flex gap-2" onSubmit={e => { e.preventDefault(); const v = input.trim(); if (v) router.push(`/verify/${encodeURIComponent(v.toUpperCase())}`); }}>
                <label htmlFor="verify-id" className="sr-only">Certificate ID</label>
                <input id="verify-id" value={input} onChange={e => setInput(e.target.value)} placeholder="e.g. CERT-2026-7K4M9QX2" className={`${inputCls} font-mono uppercase`} autoComplete="off" />
                <button type="submit" className={primaryBtn}><Search className="w-4 h-4" aria-hidden="true" /> Verify</button>
            </form>

            <div className="mt-8" aria-live="polite">
                {state.loading ? (
                    <p className="text-center text-sm text-gray-500"><Loader2 className="w-5 h-5 animate-spin inline mr-2" aria-hidden="true" />Checking…</p>
                ) : state.notFound ? (
                    <div className={`${cardCls} p-6 text-center`}>
                        <ShieldAlert className="w-10 h-10 text-amber-500 mx-auto mb-2" aria-hidden="true" />
                        <p className="font-semibold text-gray-900 dark:text-white">No certificate found</p>
                        <p className="text-sm text-gray-500 mt-1">Check the ID for typing mistakes. Certificate IDs look like CERT-2026-7K4M9QX2.</p>
                    </div>
                ) : state.error && !r && number ? (
                    <p className="text-center text-sm text-red-600" role="alert">{state.error}</p>
                ) : r ? (
                    <div className={`${cardCls} overflow-hidden`}>
                        <div className={`p-5 flex items-center gap-3 ${r.valid ? 'bg-emerald-50 dark:bg-emerald-500/10' : 'bg-red-50 dark:bg-red-500/10'}`}>
                            {r.valid ? <BadgeCheck className="w-9 h-9 text-emerald-600" aria-hidden="true" /> : <ShieldX className="w-9 h-9 text-red-600" aria-hidden="true" />}
                            <div>
                                <p className={`font-bold text-lg ${r.valid ? 'text-emerald-800 dark:text-emerald-200' : 'text-red-800 dark:text-red-200'}`}>
                                    {r.valid ? 'Valid certificate' : r.status === 'revoked' ? 'This certificate has been revoked' : 'This certificate has been replaced'}
                                </p>
                                <p className="text-sm text-gray-600 dark:text-gray-300">
                                    {r.valid ? `Issued by ${r.organizationName}.` : r.status === 'revoked' ? `Revoked${r.revokedAt ? ` on ${fmtDay(r.revokedAt)}` : ''}; it is no longer valid.` : 'A newer version was issued and this one is no longer current.'}
                                </p>
                            </div>
                        </div>
                        <dl className="p-5 grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
                            <div className="col-span-2"><dt className="text-xs text-gray-500">Certificate ID</dt><dd className="font-mono text-gray-900 dark:text-white">{r.certificateNumber}</dd></div>
                            {r.studentName && <div className="col-span-2"><dt className="text-xs text-gray-500">Awarded to</dt><dd className="font-semibold text-gray-900 dark:text-white">{r.studentName}</dd></div>}
                            <div><dt className="text-xs text-gray-500">Certificate</dt><dd className="text-gray-900 dark:text-white">{r.certificateType}</dd></div>
                            {r.title && <div><dt className="text-xs text-gray-500">For</dt><dd className="text-gray-900 dark:text-white">{r.title}</dd></div>}
                            <div><dt className="text-xs text-gray-500">Issued by</dt><dd className="text-gray-900 dark:text-white">{r.organizationName}</dd></div>
                            <div><dt className="text-xs text-gray-500">Issue date</dt><dd className="text-gray-900 dark:text-white">{fmtDay(r.issueDate)}</dd></div>
                            {r.replacedBy && <div className="col-span-2"><dt className="text-xs text-gray-500">Replaced by</dt><dd><a className="font-mono text-blue-600 hover:underline" href={`/verify/${encodeURIComponent(r.replacedBy)}`}>{r.replacedBy}</a></dd></div>}
                        </dl>
                    </div>
                ) : null}
            </div>
        </div>
    );
}
