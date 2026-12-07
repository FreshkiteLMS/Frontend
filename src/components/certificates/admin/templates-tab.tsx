"use client";

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { Archive, ArchiveRestore, Eye, FileImage, FileText, Pencil, Plus, Power, PowerOff, Search, Send, Upload } from 'lucide-react';
import { Modal } from '@/components/ui/modal';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { certificateAdminApi, apiErrorMessage, newRequestId } from '@/services/api/certificate.api';
import type { CertificateMeta, Paged, TemplateStatus, TemplateSummary } from '@/types/certificates';
import { EmptyState, PdfPreviewModal, TemplateStatusBadge, blobErrorMessage, cardCls, fmtRelative, inputCls, labelCls, primaryBtn, secondaryBtn } from '../shared';

const STATUS_FILTERS: { value: string; label: string }[] = [
    { value: '', label: 'All (not archived)' },
    { value: 'active', label: 'Active' },
    { value: 'draft', label: 'Draft' },
    { value: 'inactive', label: 'Inactive' },
    { value: 'archived', label: 'Archived' },
];

export function TemplatesTab({ meta, onGenerate }: { meta: CertificateMeta; onGenerate: (templateId: string) => void }) {
    const [q, setQ] = useState('');
    const [status, setStatus] = useState('');
    const [type, setType] = useState('');
    const [data, setData] = useState<Paged<TemplateSummary> | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [nonce, setNonce] = useState(0);
    const [creating, setCreating] = useState(false);
    const [preview, setPreview] = useState<{ template: TemplateSummary; blob: Blob | null; error: string | null; warnings: string[] } | null>(null);
    const [confirm, setConfirm] = useState<{ template: TemplateSummary; to: TemplateStatus } | null>(null);
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        let alive = true;
        const t = setTimeout(() => {
            certificateAdminApi.templates({ q, status, type, limit: 60 })
                .then(d => { if (alive) { setData(d); setError(null); } })
                .catch(e => alive && setError(apiErrorMessage(e, 'Could not load templates')));
        }, 250);
        return () => { alive = false; clearTimeout(t); };
    }, [q, status, type, nonce]);

    const openPreview = async (t: TemplateSummary) => {
        setPreview({ template: t, blob: null, error: null, warnings: [] });
        try {
            const { blob, warnings } = await certificateAdminApi.preview({ templateId: t.id });
            setPreview({ template: t, blob, error: null, warnings });
        } catch (e) {
            setPreview({ template: t, blob: null, error: await blobErrorMessage(e, 'The preview could not be rendered'), warnings: [] });
        }
    };

    const changeStatus = async () => {
        if (!confirm) return;
        setBusy(true);
        try {
            await certificateAdminApi.setTemplateStatus(confirm.template.id, confirm.to);
            toast.success(confirm.to === 'active' ? 'Template activated' : confirm.to === 'archived' ? 'Template archived' : confirm.to === 'inactive' ? (confirm.template.status === 'archived' ? 'Template restored as inactive' : 'Template deactivated') : 'Updated');
            setConfirm(null);
            setNonce(n => n + 1);
        } catch (e) {
            toast.error(apiErrorMessage(e, 'Could not change the status'));
        } finally {
            setBusy(false);
        }
    };

    return (
        <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
                <div className="relative flex-1 min-w-[200px] max-w-sm">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" aria-hidden="true" />
                    <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search templates" aria-label="Search templates" className={`${inputCls} pl-9`} />
                </div>
                <select value={status} onChange={e => setStatus(e.target.value)} aria-label="Status" className={`${inputCls} w-auto`}>
                    {STATUS_FILTERS.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
                </select>
                <select value={type} onChange={e => setType(e.target.value)} aria-label="Certificate type" className={`${inputCls} w-auto`}>
                    <option value="">All types</option>
                    {meta.types.map(t => <option key={t.key} value={t.key}>{t.label}</option>)}
                </select>
                <div className="flex-1" />
                <button type="button" onClick={() => setCreating(true)} className={primaryBtn}><Plus className="w-4 h-4" aria-hidden="true" /> New template</button>
            </div>

            {error ? (
                <p className="text-sm text-red-600" role="alert">{error}</p>
            ) : !data ? (
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4" role="status" aria-label="Loading">{[0, 1, 2].map(i => <div key={i} className="h-48 bg-gray-100 dark:bg-gray-800/60 rounded-2xl animate-pulse" />)}</div>
            ) : data.rows.length === 0 ? (
                <div className={cardCls}>
                    <EmptyState icon={<FileImage className="w-6 h-6" />} title={q || status || type ? 'No templates match' : 'No certificate templates yet'}>
                        {q || status || type ? 'Try another search or filter.' : 'Upload a certificate design (PDF, PNG or JPG), then place the student name and other details on it.'}
                    </EmptyState>
                </div>
            ) : (
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {data.rows.map(t => (
                        <div key={t.id} className={`${cardCls} p-4 flex flex-col`}>
                            <div className="flex items-start gap-3">
                                <div className={`shrink-0 rounded-lg border border-gray-200 dark:border-gray-700 bg-gradient-to-br from-amber-50 to-white dark:from-gray-800 dark:to-gray-900 flex items-center justify-center text-gray-400 ${t.orientation === 'landscape' ? 'w-16 h-11' : 'w-11 h-16'}`} aria-hidden="true">
                                    {t.backgroundType === 'pdf' ? <FileText className="w-5 h-5" /> : <FileImage className="w-5 h-5" />}
                                </div>
                                <div className="min-w-0 flex-1">
                                    <div className="flex items-center gap-2">
                                        <h3 className="font-semibold text-gray-900 dark:text-white truncate" title={t.name}>{t.name}</h3>
                                    </div>
                                    <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{t.certificateTypeLabel}</p>
                                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                                        <TemplateStatusBadge status={t.status} />
                                        <span className="text-[11px] text-gray-500">{t.backgroundType.toUpperCase()} · {t.orientation} · {t.pageSize === 'BACKGROUND' ? 'own size' : t.pageSize}</span>
                                    </div>
                                </div>
                            </div>
                            {t.description && <p className="mt-3 text-sm text-gray-600 dark:text-gray-400 line-clamp-2">{t.description}</p>}
                            <div className="mt-3 flex flex-wrap gap-1">
                                {t.placeholders.slice(0, 6).map(p => <code key={p} className="px-1.5 py-0.5 rounded bg-gray-100 dark:bg-gray-800 text-[11px] text-gray-600 dark:text-gray-300">{`{{${p}}}`}</code>)}
                                {t.placeholders.length > 6 && <span className="text-[11px] text-gray-500">+{t.placeholders.length - 6} more</span>}
                                {t.placeholders.length === 0 && <span className="text-xs text-gray-500">No dynamic fields yet</span>}
                            </div>
                            <p className="mt-3 text-xs text-gray-500">{t.issuedCount} issued · updated {fmtRelative(t.updatedAt)}{t.createdByName ? ` · by ${t.createdByName}` : ''}</p>
                            <div className="mt-auto pt-3 flex flex-wrap gap-1.5 border-t border-gray-100 dark:border-gray-800 mt-4">
                                {t.status !== 'archived' && <Link href={`/admin/certificates/templates/${t.id}`} className={`${secondaryBtn} px-3 py-1.5`}><Pencil className="w-3.5 h-3.5" aria-hidden="true" /> Edit</Link>}
                                <button type="button" onClick={() => openPreview(t)} className={`${secondaryBtn} px-3 py-1.5`}><Eye className="w-3.5 h-3.5" aria-hidden="true" /> Preview</button>
                                {t.status === 'active' && <button type="button" onClick={() => onGenerate(t.id)} className={`${secondaryBtn} px-3 py-1.5`}><Send className="w-3.5 h-3.5" aria-hidden="true" /> Issue</button>}
                                {(t.status === 'draft' || t.status === 'inactive') && <button type="button" onClick={() => setConfirm({ template: t, to: 'active' })} className={`${secondaryBtn} px-3 py-1.5`}><Power className="w-3.5 h-3.5" aria-hidden="true" /> Activate</button>}
                                {t.status === 'active' && <button type="button" onClick={() => setConfirm({ template: t, to: 'inactive' })} className={`${secondaryBtn} px-3 py-1.5`}><PowerOff className="w-3.5 h-3.5" aria-hidden="true" /> Deactivate</button>}
                                {t.status !== 'archived'
                                    ? <button type="button" onClick={() => setConfirm({ template: t, to: 'archived' })} className={`${secondaryBtn} px-3 py-1.5`} aria-label={`Archive ${t.name}`}><Archive className="w-3.5 h-3.5" aria-hidden="true" /></button>
                                    : <button type="button" onClick={() => setConfirm({ template: t, to: 'inactive' })} className={`${secondaryBtn} px-3 py-1.5`}><ArchiveRestore className="w-3.5 h-3.5" aria-hidden="true" /> Restore</button>}
                            </div>
                        </div>
                    ))}
                </div>
            )}

            <CreateTemplateModal open={creating} meta={meta} onClose={() => setCreating(false)} />

            <PdfPreviewModal
                open={!!preview}
                onClose={() => setPreview(null)}
                title={preview ? `Preview — ${preview.template.name}` : ''}
                description="Rendered with sample student information. Nothing is issued."
                blob={preview?.blob}
                loading={!!preview && !preview.blob && !preview.error}
                error={preview?.error}
                warnings={preview?.warnings}
                fileName="certificate-preview.pdf"
            />

            <ConfirmDialog
                open={!!confirm}
                busy={busy}
                tone={confirm?.to === 'archived' || confirm?.to === 'inactive' && confirm.template.status === 'active' ? 'danger' : 'primary'}
                title={confirm?.to === 'active' ? 'Activate template?' : confirm?.to === 'archived' ? 'Archive template?' : confirm?.template.status === 'archived' ? 'Restore template?' : 'Deactivate template?'}
                message={confirm?.to === 'active'
                    ? 'Administrators will be able to issue certificates with this template.'
                    : confirm?.to === 'archived'
                        ? 'It will no longer be offered for new certificates. Certificates already issued with it are not affected.'
                        : confirm?.template.status === 'archived' ? 'The template comes back as inactive. Activate it to issue certificates again.' : 'No new certificates can be issued with it until it is activated again. Issued certificates are not affected.'}
                confirmLabel={confirm?.to === 'active' ? 'Activate' : confirm?.to === 'archived' ? 'Archive' : confirm?.template.status === 'archived' ? 'Restore' : 'Deactivate'}
                onConfirm={changeStatus}
                onCancel={() => setConfirm(null)}
            />
        </div>
    );
}

function CreateTemplateModal({ open, meta, onClose }: { open: boolean; meta: CertificateMeta; onClose: () => void }) {
    const router = useRouter();
    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [typeKey, setTypeKey] = useState(meta.types[0]?.key ?? 'custom');
    const [newType, setNewType] = useState('');
    const [file, setFile] = useState<File | null>(null);
    const [pageSize, setPageSize] = useState('A4');
    const [orientation, setOrientation] = useState('landscape');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const requestId = useRef(newRequestId());
    const isPdf = file?.type === 'application/pdf' || /\.pdf$/i.test(file?.name ?? '');

    useEffect(() => {
        if (open) { requestId.current = newRequestId(); setError(null); }
    }, [open]);

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!file) { setError('Choose the certificate design file'); return; }
        if (file.size > meta.limits.maxBackgroundMb * 1048576) { setError(`The file must be ${meta.limits.maxBackgroundMb} MB or smaller`); return; }
        setBusy(true);
        setError(null);
        try {
            const fields: Record<string, string> = { name, description, clientRequestId: requestId.current };
            if (typeKey === '__new') fields.certificateTypeLabel = newType;
            else fields.certificateType = typeKey;
            if (!isPdf) { fields.pageSize = pageSize; if (pageSize !== 'BACKGROUND') fields.orientation = orientation; }
            const out = await certificateAdminApi.createTemplate(fields, file);
            out.warnings.forEach(w => toast(w, { icon: '⚠️', duration: 7000 }));
            toast.success('Template created — now place the details on it');
            router.push(`/admin/certificates/templates/${out.template.id}`);
        } catch (err) {
            setError(apiErrorMessage(err, 'Could not create the template'));
            setBusy(false);
        }
    };

    return (
        <Modal open={open} onClose={busy ? () => undefined : onClose} title="New certificate template" description="Upload the finished design. The LMS prints each student's details on top of it — the design itself is never changed." size="lg"
            footer={
                <div className="flex justify-end gap-2">
                    <button type="button" className={secondaryBtn} onClick={onClose} disabled={busy}>Cancel</button>
                    <button type="submit" form="create-template" className={primaryBtn} disabled={busy}>{busy ? 'Uploading…' : 'Create and open editor'}</button>
                </div>
            }>
            <form id="create-template" onSubmit={submit} className="space-y-4">
                <div>
                    <label htmlFor="tpl-name" className={labelCls}>Template name</label>
                    <input id="tpl-name" required maxLength={120} value={name} onChange={e => setName(e.target.value)} className={inputCls} placeholder="e.g. MERN Internship Completion" />
                </div>
                <div>
                    <label htmlFor="tpl-desc" className={labelCls}>Description <span className="font-normal text-gray-500">(optional)</span></label>
                    <textarea id="tpl-desc" rows={2} maxLength={1000} value={description} onChange={e => setDescription(e.target.value)} className={inputCls} />
                </div>
                <div>
                    <label htmlFor="tpl-type" className={labelCls}>Certificate type</label>
                    <select id="tpl-type" value={typeKey} onChange={e => setTypeKey(e.target.value)} className={inputCls}>
                        {meta.types.map(t => <option key={t.key} value={t.key}>{t.label}</option>)}
                        <option value="__new">New type…</option>
                    </select>
                    {typeKey === '__new' && <input aria-label="New certificate type name" required maxLength={80} value={newType} onChange={e => setNewType(e.target.value)} className={`${inputCls} mt-2`} placeholder="e.g. Hackathon Winner Certificate" />}
                </div>
                <div>
                    <label htmlFor="tpl-file" className={labelCls}>Design file</label>
                    <label htmlFor="tpl-file" className="flex items-center gap-3 p-3 rounded-lg border border-dashed border-gray-300 dark:border-gray-700 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800/50">
                        <Upload className="w-5 h-5 text-gray-400" aria-hidden="true" />
                        <span className="text-sm text-gray-600 dark:text-gray-300 truncate">{file ? file.name : `PDF, PNG or JPG, up to ${meta.limits.maxBackgroundMb} MB`}</span>
                    </label>
                    <input id="tpl-file" type="file" accept="application/pdf,image/png,image/jpeg" className="sr-only" onChange={e => setFile(e.target.files?.[0] ?? null)} />
                    <p className="mt-1 text-xs text-gray-500">A PDF keeps its own page size and stays sharp at any zoom. For images, use at least 2000 pixels on the long side.</p>
                </div>
                {file && !isPdf && (
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label htmlFor="tpl-size" className={labelCls}>Page size</label>
                            <select id="tpl-size" value={pageSize} onChange={e => setPageSize(e.target.value)} className={inputCls}>
                                <option value="A4">A4</option>
                                <option value="LETTER">US Letter</option>
                                <option value="BACKGROUND">Match the image</option>
                            </select>
                        </div>
                        {pageSize !== 'BACKGROUND' && (
                            <div>
                                <label htmlFor="tpl-orient" className={labelCls}>Orientation</label>
                                <select id="tpl-orient" value={orientation} onChange={e => setOrientation(e.target.value)} className={inputCls}>
                                    <option value="landscape">Landscape</option>
                                    <option value="portrait">Portrait</option>
                                </select>
                            </div>
                        )}
                    </div>
                )}
                {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
            </form>
        </Modal>
    );
}
