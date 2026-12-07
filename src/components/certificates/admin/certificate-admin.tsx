"use client";

import { useCallback, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Award, AlertTriangle } from 'lucide-react';
import { certificateAdminApi, apiErrorMessage } from '@/services/api/certificate.api';
import type { CertificateMeta } from '@/types/certificates';
import { TemplatesTab } from './templates-tab';
import { GenerateTab } from './generate-tab';
import { JobsTab } from './jobs-tab';
import { IssuedTab } from './issued-tab';
import { useCertificateOptions } from './use-certificate-options';

type Tab = 'templates' | 'generate' | 'jobs' | 'issued';
const TABS: { id: Tab; label: string }[] = [
    { id: 'templates', label: 'Templates' },
    { id: 'generate', label: 'Generate' },
    { id: 'jobs', label: 'Bulk jobs' },
    { id: 'issued', label: 'Issued certificates' },
];

/**
 * /admin/certificates — Certificate Management for administrators (and
 * mentors granted "Manage certificates" with All-Student access). The API
 * authorises every request; this page only arranges the tools.
 */
export function CertificateAdmin() {
    const router = useRouter();
    const params = useSearchParams();
    const tab = (TABS.some(t => t.id === params.get('tab')) ? params.get('tab') : 'templates') as Tab;
    const [meta, setMeta] = useState<CertificateMeta | null>(null);
    const [error, setError] = useState<string | null>(null);
    const options = useCertificateOptions();

    useEffect(() => {
        certificateAdminApi.meta().then(setMeta).catch(e => setError(apiErrorMessage(e, 'Could not load Certificate Management')));
    }, []);

    const go = useCallback((t: Tab, extra: Record<string, string> = {}) => {
        const q = new URLSearchParams({ tab: t, ...extra });
        router.replace(`/admin/certificates?${q.toString()}`, { scroll: false });
    }, [router]);

    if (error) {
        return (
            <div className="max-w-3xl mx-auto px-4 py-16 text-center" role="alert">
                <Award className="w-10 h-10 text-gray-300 mx-auto mb-3" aria-hidden="true" />
                <p className="font-medium text-gray-700 dark:text-gray-300">{error}</p>
                <p className="text-sm text-gray-500 mt-1">Certificate Management is for administrators.</p>
            </div>
        );
    }

    return (
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <div className="mb-6">
                <p className="text-sm font-medium text-blue-600 dark:text-blue-400">Certificates</p>
                <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Certificate Management</h1>
                <p className="mt-0.5 text-sm text-gray-500 dark:text-gray-400">Design templates, issue personalised certificates to students or whole batches, and manage what has been issued.</p>
            </div>

            {meta && (!meta.verificationConfigured || !meta.durableStorage) && (
                <div className="mb-5 p-3 rounded-xl bg-amber-50 dark:bg-amber-500/10 text-amber-800 dark:text-amber-200 text-sm flex gap-2" role="status">
                    <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
                    <div>
                        {!meta.verificationConfigured && <p>The verification link is not configured (CERTIFICATE_VERIFY_BASE_URL), so templates with a QR code or verification link cannot be issued yet.</p>}
                        {!meta.durableStorage && <p>Cloudflare R2 is not configured: certificate files are being kept on this server&apos;s disk.</p>}
                    </div>
                </div>
            )}

            <div role="tablist" aria-label="Certificate sections" className="flex gap-1 border-b border-gray-200 dark:border-gray-800 mb-6 overflow-x-auto">
                {TABS.map(t => (
                    <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} onClick={() => go(t.id)}
                        className={`px-4 py-2.5 text-sm font-semibold whitespace-nowrap border-b-2 -mb-px transition-colors ${tab === t.id ? 'border-blue-600 text-blue-700 dark:text-blue-300' : 'border-transparent text-gray-500 hover:text-gray-800 dark:hover:text-gray-200'}`}>
                        {t.label}
                    </button>
                ))}
            </div>

            {!meta ? (
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4" role="status" aria-label="Loading">{[0, 1, 2].map(i => <div key={i} className="h-48 bg-gray-100 dark:bg-gray-800/60 rounded-2xl animate-pulse" />)}</div>
            ) : tab === 'templates' ? (
                <TemplatesTab meta={meta} onGenerate={id => go('generate', { template: id })} />
            ) : tab === 'generate' ? (
                <GenerateTab meta={meta} options={options} initialTemplateId={params.get('template')} onJobStarted={id => go('jobs', { job: id })} onOpenCertificate={id => go('issued', { certificate: id })} />
            ) : tab === 'jobs' ? (
                <JobsTab options={options} openJobId={params.get('job')} onOpenJob={id => go('jobs', id ? { job: id } : {})} />
            ) : (
                <IssuedTab meta={meta} options={options} openId={params.get('certificate')} onOpen={id => go('issued', id ? { certificate: id } : {})} />
            )}
        </div>
    );
}
