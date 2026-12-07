"use client";

import { useEffect, useMemo, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { AlertTriangle, CheckCircle2, Eye, Loader2, Search, Send, User, Users, X } from 'lucide-react';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Modal } from '@/components/ui/modal';
import { certificateAdminApi, apiErrorMessage, apiErrorCode, apiErrorDetails, newRequestId } from '@/services/api/certificate.api';
import type { CertificateMeta, ExistingSummary, IssuedCertificate, Roster, StudentOption, TemplateDetail, TemplateSummary } from '@/types/certificates';
import { todayIso } from '@/lib/certificate-layout';
import { PdfPreviewModal, blobErrorMessage, cardCls, fmtDay, inputCls, labelCls, primaryBtn, secondaryBtn } from '../shared';
import { courseTitle, type CertificateOptions } from './use-certificate-options';

interface Inputs {
    issueDate: string;
    completionDate: string;
    startDate: string;
    duration: string;
    internshipName: string;
    customValues: Record<string, string>;
}
const emptyInputs = (): Inputs => ({ issueDate: todayIso(), completionDate: '', startDate: '', duration: '', internshipName: '', customValues: {} });
const inputsBody = (i: Inputs) => ({
    issueDate: i.issueDate, completionDate: i.completionDate || undefined, startDate: i.startDate || undefined,
    duration: i.duration || undefined, internshipName: i.internshipName || undefined, customValues: i.customValues,
});

export function GenerateTab({ meta, options, initialTemplateId, onJobStarted, onOpenCertificate }: {
    meta: CertificateMeta;
    options: CertificateOptions;
    initialTemplateId: string | null;
    onJobStarted: (jobId: string) => void;
    onOpenCertificate: (id: string) => void;
}) {
    void meta;
    const [mode, setMode] = useState<'individual' | 'batch'>('individual');
    const [templates, setTemplates] = useState<TemplateSummary[] | null>(null);
    const [templateId, setTemplateId] = useState(initialTemplateId ?? '');
    const [template, setTemplate] = useState<TemplateDetail | null>(null);
    const [inputs, setInputs] = useState<Inputs>(emptyInputs);

    useEffect(() => {
        certificateAdminApi.templates({ status: 'active', limit: 100 }).then(d => {
            setTemplates(d.rows);
            if (!initialTemplateId && d.rows.length === 1) setTemplateId(d.rows[0].id);
        }).catch(() => setTemplates([]));
    }, [initialTemplateId]);

    useEffect(() => {
        if (!templateId) { setTemplate(null); return; }
        certificateAdminApi.template(templateId).then(t => {
            setTemplate(t);
            setInputs(i => ({ ...i, customValues: Object.fromEntries(t.customFields.map(f => [f.key, i.customValues[f.key] ?? f.default_value ?? ''])) }));
        }).catch(e => toast.error(apiErrorMessage(e, 'Could not load the template')));
    }, [templateId]);

    return (
        <div className="space-y-5">
            <div className="inline-flex p-1 rounded-xl bg-gray-100 dark:bg-gray-800" role="tablist" aria-label="Generation mode">
                {([['individual', 'One student', User], ['batch', 'A whole batch', Users]] as const).map(([m, label, Icon]) => (
                    <button key={m} type="button" role="tab" aria-selected={mode === m} onClick={() => setMode(m)}
                        className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold ${mode === m ? 'bg-white dark:bg-gray-900 text-gray-900 dark:text-white shadow-sm' : 'text-gray-500'}`}>
                        <Icon className="w-4 h-4" aria-hidden="true" /> {label}
                    </button>
                ))}
            </div>

            <div className="grid lg:grid-cols-[360px_1fr] gap-5 items-start">
                <section className={`${cardCls} p-4 space-y-4`} aria-label="Certificate details">
                    <div>
                        <label htmlFor="g-template" className={labelCls}>Template</label>
                        <select id="g-template" value={templateId} onChange={e => setTemplateId(e.target.value)} className={inputCls}>
                            <option value="">{templates === null ? 'Loading…' : templates.length ? 'Choose a template' : 'No active templates'}</option>
                            {templates?.map(t => <option key={t.id} value={t.id}>{t.name} — {t.certificateTypeLabel}</option>)}
                        </select>
                        {templates?.length === 0 && <p className="mt-1 text-xs text-gray-500">Activate a template in the Templates tab first.</p>}
                    </div>
                    <InputsForm template={template} inputs={inputs} onChange={setInputs} />
                </section>

                {mode === 'individual'
                    ? <IndividualMode template={template} options={options} inputs={inputs} onOpenCertificate={onOpenCertificate} />
                    : <BatchMode template={template} options={options} inputs={inputs} onJobStarted={onJobStarted} />}
            </div>
        </div>
    );
}

function InputsForm({ template, inputs, onChange }: { template: TemplateDetail | null; inputs: Inputs; onChange: (i: Inputs) => void }) {
    const set = (p: Partial<Inputs>) => onChange({ ...inputs, ...p });
    const uses = (k: string) => !template || template.placeholders.includes(k);
    return (
        <div className="space-y-3">
            <div>
                <label htmlFor="g-issue" className={labelCls}>Issue date</label>
                <input id="g-issue" type="date" required value={inputs.issueDate} onChange={e => set({ issueDate: e.target.value })} className={inputCls} />
            </div>
            {(uses('completion_date') || uses('duration')) && (
                <div>
                    <label htmlFor="g-complete" className={labelCls}>Completion date <span className="font-normal text-gray-500">(optional)</span></label>
                    <input id="g-complete" type="date" value={inputs.completionDate} onChange={e => set({ completionDate: e.target.value })} className={inputCls} />
                    <p className="mt-1 text-xs text-gray-500">Empty: the batch end date, else the issue date.</p>
                </div>
            )}
            {(uses('start_date') || uses('duration')) && (
                <div>
                    <label htmlFor="g-start" className={labelCls}>Start date <span className="font-normal text-gray-500">(optional)</span></label>
                    <input id="g-start" type="date" value={inputs.startDate} onChange={e => set({ startDate: e.target.value })} className={inputCls} />
                    <p className="mt-1 text-xs text-gray-500">Empty: the batch start date.</p>
                </div>
            )}
            {uses('duration') && (
                <div>
                    <label htmlFor="g-duration" className={labelCls}>Duration <span className="font-normal text-gray-500">(optional)</span></label>
                    <input id="g-duration" value={inputs.duration} maxLength={60} placeholder="Worked out from the dates" onChange={e => set({ duration: e.target.value })} className={inputCls} />
                </div>
            )}
            {(uses('internship_name')) && (
                <div>
                    <label htmlFor="g-intern" className={labelCls}>Internship / program name <span className="font-normal text-gray-500">(optional)</span></label>
                    <input id="g-intern" value={inputs.internshipName} maxLength={150} placeholder="Defaults to the course, then the batch" onChange={e => set({ internshipName: e.target.value })} className={inputCls} />
                </div>
            )}
            {template?.customFields.map(f => (
                <div key={f.key}>
                    <label htmlFor={`g-cf-${f.key}`} className={labelCls}>{f.label}{f.required ? '' : <span className="font-normal text-gray-500"> (optional)</span>}</label>
                    <input id={`g-cf-${f.key}`} value={inputs.customValues[f.key] ?? ''} maxLength={f.max_length} required={f.required}
                        onChange={e => set({ customValues: { ...inputs.customValues, [f.key]: e.target.value } })} className={inputCls} />
                </div>
            ))}
        </div>
    );
}

/* ───────────────────────── One student ───────────────────────── */

function IndividualMode({ template, options, inputs, onOpenCertificate }: { template: TemplateDetail | null; options: CertificateOptions; inputs: Inputs; onOpenCertificate: (id: string) => void }) {
    const [q, setQ] = useState('');
    const [results, setResults] = useState<StudentOption[]>([]);
    const [searching, setSearching] = useState(false);
    const [student, setStudent] = useState<StudentOption | null>(null);
    const [batchId, setBatchId] = useState('');
    const [courseId, setCourseId] = useState('');
    const [studentName, setStudentName] = useState('');
    const [check, setCheck] = useState<{ ready: boolean; problems: string[]; existing: ExistingSummary | null } | null>(null);
    const [preview, setPreview] = useState<{ blob: Blob | null; error: string | null; warnings: string[] } | null>(null);
    const [confirm, setConfirm] = useState(false);
    const [busy, setBusy] = useState(false);
    const [result, setResult] = useState<IssuedCertificate | null>(null);
    const [regen, setRegen] = useState<{ existing: ExistingSummary; reason: string } | null>(null);
    const requestId = useRef(newRequestId());

    useEffect(() => {
        if (q.trim().length < 2) { setResults([]); return; }
        let alive = true;
        setSearching(true);
        const t = setTimeout(() => {
            certificateAdminApi.searchStudents(q.trim()).then(r => alive && setResults(r.students)).catch(() => undefined).finally(() => alive && setSearching(false));
        }, 300);
        return () => { alive = false; clearTimeout(t); };
    }, [q]);

    // Any change of what would be issued invalidates the earlier check and request id.
    useEffect(() => { setCheck(null); setResult(null); setRegen(null); requestId.current = newRequestId(); }, [template?.id, student?.id, batchId, courseId, studentName, inputs]);

    const studentBatch = student?.batches.find(b => b.id === batchId);
    const courseChoices = studentBatch ? studentBatch.courseIds : options.courses.map(c => c.id);

    const body = () => ({
        templateId: template?.id, studentId: student?.id, batchId: batchId || undefined, courseId: courseId || undefined,
        studentName: studentName.trim() && studentName.trim() !== student?.name ? studentName.trim() : undefined, ...inputsBody(inputs),
    });

    const runCheck = async () => {
        try {
            const c = await certificateAdminApi.check(body());
            setCheck(c);
            return c;
        } catch (e) {
            toast.error(apiErrorMessage(e, 'Could not check this certificate'));
            return null;
        }
    };

    const openPreview = async () => {
        const c = await runCheck();
        if (!c) return;
        if (!c.ready) return;
        setPreview({ blob: null, error: null, warnings: [] });
        try {
            const out = await certificateAdminApi.preview(body() as never);
            setPreview({ blob: out.blob, error: null, warnings: out.warnings });
        } catch (e) {
            setPreview({ blob: null, error: await blobErrorMessage(e, 'The preview could not be rendered'), warnings: [] });
        }
    };

    const generate = async (regenerate?: { certificateId: string; reason: string }) => {
        setBusy(true);
        try {
            const out = await certificateAdminApi.generate({ ...body(), clientRequestId: requestId.current, regenerate });
            setResult(out.certificate);
            setConfirm(false);
            setRegen(null);
            toast.success(`Certificate ${out.certificate.certificateNumber} issued and the student notified`);
        } catch (e) {
            setConfirm(false);
            if (apiErrorCode(e) === 'CERTIFICATE_EXISTS') {
                const existing = apiErrorDetails<{ existing: ExistingSummary }>(e)?.existing ?? null;
                setCheck(c => ({ ready: true, problems: [], ...(c ?? {}), existing }));
            } else {
                toast.error(apiErrorMessage(e, 'The certificate could not be generated'), { duration: 8000 });
            }
            requestId.current = newRequestId();
        } finally {
            setBusy(false);
        }
    };

    if (!template) return <div className={`${cardCls} p-8 text-center text-sm text-gray-500`}>Choose a template to start.</div>;

    return (
        <section className={`${cardCls} p-4 space-y-4`} aria-label="Student">
            {!student ? (
                <div>
                    <label htmlFor="g-student" className={labelCls}>Student</label>
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" aria-hidden="true" />
                        <input id="g-student" value={q} onChange={e => setQ(e.target.value)} placeholder="Search by name, email or Student ID" className={`${inputCls} pl-9`} autoComplete="off" />
                    </div>
                    <ul className="mt-2 divide-y divide-gray-100 dark:divide-gray-800">
                        {searching && <li className="py-2 text-sm text-gray-500">Searching…</li>}
                        {!searching && q.trim().length >= 2 && results.length === 0 && <li className="py-2 text-sm text-gray-500">No students found.</li>}
                        {results.map(s => (
                            <li key={s.id}>
                                <button type="button" onClick={() => { setStudent(s); setStudentName(s.name); setBatchId(s.batches.length === 1 ? s.batches[0].id : ''); setCourseId(''); }} className="w-full text-left py-2 px-1 hover:bg-gray-50 dark:hover:bg-gray-800/50 rounded">
                                    <p className="text-sm font-medium text-gray-900 dark:text-white">{s.name || s.email}</p>
                                    <p className="text-xs text-gray-500">{s.email}{s.studentCode ? ` · ${s.studentCode}` : ''}{s.batches.length ? ` · ${s.batches.map(b => b.name).join(', ')}` : ''}</p>
                                </button>
                            </li>
                        ))}
                    </ul>
                </div>
            ) : (
                <>
                    <div className="flex items-start gap-3 p-3 rounded-xl bg-gray-50 dark:bg-gray-800/50">
                        <div className="min-w-0 flex-1">
                            <p className="font-semibold text-gray-900 dark:text-white">{student.name || student.email}</p>
                            <p className="text-xs text-gray-500">{student.email}{student.studentCode ? ` · ${student.studentCode}` : ''}</p>
                        </div>
                        <button type="button" onClick={() => { setStudent(null); setQ(''); }} className="p-1 text-gray-400 hover:text-gray-700" aria-label="Choose another student"><X className="w-4 h-4" /></button>
                    </div>
                    <div className="grid sm:grid-cols-2 gap-3">
                        <div>
                            <label htmlFor="g-batch" className={labelCls}>Batch <span className="font-normal text-gray-500">(optional)</span></label>
                            <select id="g-batch" value={batchId} onChange={e => { setBatchId(e.target.value); setCourseId(''); }} className={inputCls}>
                                <option value="">No batch</option>
                                {student.batches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                            </select>
                        </div>
                        <div>
                            <label htmlFor="g-course" className={labelCls}>Course <span className="font-normal text-gray-500">(optional)</span></label>
                            <select id="g-course" value={courseId} onChange={e => setCourseId(e.target.value)} className={inputCls}>
                                <option value="">No course</option>
                                {courseChoices.map(id => <option key={id} value={id}>{courseTitle(options, id)}</option>)}
                            </select>
                        </div>
                    </div>
                    <div>
                        <label htmlFor="g-name" className={labelCls}>Name on the certificate</label>
                        <input id="g-name" value={studentName} maxLength={120} onChange={e => setStudentName(e.target.value)} className={inputCls} />
                        <p className="mt-1 text-xs text-gray-500">From the student&apos;s profile. Correct it here if the certificate needs a different form of the name.</p>
                    </div>

                    {check && check.problems.length > 0 && (
                        <div className="p-3 rounded-xl bg-red-50 dark:bg-red-500/10 text-sm text-red-800 dark:text-red-200" role="alert">
                            <p className="font-semibold mb-1">This certificate cannot be generated yet:</p>
                            <ul className="list-disc pl-5 space-y-0.5">{check.problems.map(p => <li key={p}>{p}</li>)}</ul>
                        </div>
                    )}
                    {check?.existing && !result && (
                        <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-500/10 text-sm text-amber-900 dark:text-amber-100 space-y-2" role="alert">
                            <p className="flex items-start gap-2"><AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
                                <span>{student.name} already has this certificate: <strong>{check.existing.certificateNumber}</strong>, issued {fmtDay(check.existing.issueDate)}. Generating again is blocked so nobody gets duplicates.</span></p>
                            <div className="flex flex-wrap gap-2">
                                <button type="button" className={`${secondaryBtn} py-1.5`} onClick={() => onOpenCertificate(check.existing!.id)}>View existing certificate</button>
                                <button type="button" className={`${secondaryBtn} py-1.5`} onClick={() => setRegen({ existing: check.existing!, reason: '' })}>Regenerate (replace it)…</button>
                            </div>
                        </div>
                    )}
                    {result && (
                        <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 text-sm text-emerald-900 dark:text-emerald-100 flex items-start gap-2" role="status">
                            <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
                            <div>
                                <p><strong>{result.certificateNumber}</strong> issued to {result.studentName}. The student has been notified and can download it from My Certificates.</p>
                                <button type="button" className="mt-1 font-semibold underline" onClick={() => onOpenCertificate(result.id)}>Open in Issued certificates</button>
                            </div>
                        </div>
                    )}

                    <div className="flex flex-wrap gap-2 pt-1">
                        <button type="button" className={secondaryBtn} onClick={openPreview}><Eye className="w-4 h-4" aria-hidden="true" /> Preview</button>
                        <button type="button" className={primaryBtn} disabled={busy || !!result || !inputs.issueDate} onClick={async () => {
                            const c = check ?? await runCheck();
                            if (c?.ready && !c.existing) setConfirm(true);
                        }}><Send className="w-4 h-4" aria-hidden="true" /> Generate &amp; Send</button>
                    </div>
                </>
            )}

            <PdfPreviewModal open={!!preview} onClose={() => setPreview(null)} title={`Preview — ${student?.name ?? ''}`}
                description="Exactly what will be issued, with this student's details. Nothing is stored or sent until you choose Generate & Send."
                blob={preview?.blob} loading={!!preview && !preview.blob && !preview.error} error={preview?.error} warnings={preview?.warnings}
                fileName="certificate-preview.pdf"
                footer={check?.ready && !check.existing && !result ? <button type="button" className={primaryBtn} onClick={() => { setPreview(null); setConfirm(true); }}><Send className="w-4 h-4" aria-hidden="true" /> Generate &amp; Send</button> : null}
            />

            <ConfirmDialog open={confirm} busy={busy} tone="primary" title="Generate and send this certificate?"
                message={<>A PDF certificate will be generated for <strong>{student?.name}</strong> with <strong>{template.name}</strong>, stored, and the student notified.</>}
                confirmLabel={busy ? 'Generating…' : 'Generate & Send'} onConfirm={() => generate()} onCancel={() => setConfirm(false)} />

            <Modal open={!!regen} onClose={() => !busy && setRegen(null)} title="Regenerate certificate" size="md"
                description={regen ? `${regen.existing.certificateNumber} will be marked as superseded (kept in the history, still verifiable as replaced) and a new certificate issued.` : ''}
                footer={<div className="flex justify-end gap-2">
                    <button type="button" className={secondaryBtn} onClick={() => setRegen(null)} disabled={busy}>Cancel</button>
                    <button type="button" className={primaryBtn} disabled={busy || (regen?.reason.trim().length ?? 0) < 5} onClick={() => regen && generate({ certificateId: regen.existing.id, reason: regen.reason.trim() })}>{busy ? 'Generating…' : 'Regenerate'}</button>
                </div>}>
                <label htmlFor="regen-reason" className={labelCls}>Reason</label>
                <textarea id="regen-reason" rows={3} maxLength={500} value={regen?.reason ?? ''} onChange={e => setRegen(r => (r ? { ...r, reason: e.target.value } : r))} className={inputCls} placeholder="e.g. Corrected the student's legal name" />
            </Modal>
        </section>
    );
}

/* ───────────────────────── A whole batch ───────────────────────── */

function BatchMode({ template, options, inputs, onJobStarted }: { template: TemplateDetail | null; options: CertificateOptions; inputs: Inputs; onJobStarted: (jobId: string) => void }) {
    const [batchId, setBatchId] = useState('');
    const [courseId, setCourseId] = useState('');
    const [roster, setRoster] = useState<Roster | null>(null);
    const [loading, setLoading] = useState(false);
    const [selected, setSelected] = useState<Set<string>>(new Set());
    const [search, setSearch] = useState('');
    const [completedOnly, setCompletedOnly] = useState(false);
    const [hideIssued, setHideIssued] = useState(true);
    const [activeOnly, setActiveOnly] = useState(true);
    const [regenerate, setRegenerate] = useState(false);
    const [reason, setReason] = useState('');
    const [confirm, setConfirm] = useState(false);
    const [busy, setBusy] = useState(false);
    const [preview, setPreview] = useState<{ name: string; blob: Blob | null; error: string | null; warnings: string[] } | null>(null);
    const requestId = useRef(newRequestId());

    const batch = options.batches.find(b => b.id === batchId);

    useEffect(() => {
        if (!batchId || !template) { setRoster(null); return; }
        let alive = true;
        setLoading(true);
        certificateAdminApi.roster(batchId, { templateId: template.id, courseId: courseId || undefined })
            .then(r => {
                if (!alive) return;
                setRoster(r);
                setSelected(new Set(r.students.filter(s => s.membershipStatus === 'active' && s.certificate?.status !== 'active').map(s => s.id)));
            })
            .catch(e => toast.error(apiErrorMessage(e, 'Could not load the batch')))
            .finally(() => alive && setLoading(false));
        return () => { alive = false; };
    }, [batchId, courseId, template]);

    useEffect(() => { requestId.current = newRequestId(); }, [batchId, courseId, template?.id, inputs, selected, regenerate, reason]);

    const visible = useMemo(() => (roster?.students ?? []).filter(s => {
        if (activeOnly && s.membershipStatus !== 'active') return false;
        if (hideIssued && s.certificate?.status === 'active') return false;
        if (completedOnly && s.course?.status !== 'completed') return false;
        const t = search.trim().toLowerCase();
        return !t || s.name.toLowerCase().includes(t) || s.email.toLowerCase().includes(t) || (s.studentCode ?? '').toLowerCase().includes(t);
    }), [roster, activeOnly, hideIssued, completedOnly, search]);

    const chosen = (roster?.students ?? []).filter(s => selected.has(s.id));
    const chosenWithExisting = chosen.filter(s => s.certificate?.status === 'active').length;
    const allVisibleSelected = visible.length > 0 && visible.every(s => selected.has(s.id));

    const toggleAll = () => setSelected(sel => {
        const next = new Set(sel);
        if (allVisibleSelected) visible.forEach(s => next.delete(s.id)); else visible.forEach(s => next.add(s.id));
        return next;
    });

    const previewFor = async (s: Roster['students'][number]) => {
        if (!template) return;
        setPreview({ name: s.name, blob: null, error: null, warnings: [] });
        try {
            const out = await certificateAdminApi.preview({ templateId: template.id, studentId: s.id, batchId, courseId: courseId || undefined, ...inputsBody(inputs) });
            setPreview({ name: s.name, blob: out.blob, error: null, warnings: out.warnings });
        } catch (e) {
            setPreview({ name: s.name, blob: null, error: await blobErrorMessage(e, 'The preview could not be rendered'), warnings: [] });
        }
    };

    const start = async () => {
        if (!template) return;
        setBusy(true);
        try {
            const out = await certificateAdminApi.startJob({
                templateId: template.id, batchId, courseId: courseId || undefined, studentIds: chosen.map(s => s.id),
                ...inputsBody(inputs), clientRequestId: requestId.current,
                ...(regenerate ? { regenerateExisting: { reason: reason.trim() } } : {}),
            });
            toast.success(`Generating ${out.job.total} certificates — you can follow the progress here`);
            onJobStarted(out.job.id);
        } catch (e) {
            toast.error(apiErrorMessage(e, 'Could not start the bulk generation'), { duration: 8000 });
            setConfirm(false);
        } finally {
            setBusy(false);
        }
    };

    if (!template) return <div className={`${cardCls} p-8 text-center text-sm text-gray-500`}>Choose a template to start.</div>;

    return (
        <section className={`${cardCls} p-4 space-y-4`} aria-label="Batch">
            <div className="grid sm:grid-cols-2 gap-3">
                <div>
                    <label htmlFor="b-batch" className={labelCls}>Batch</label>
                    <select id="b-batch" value={batchId} onChange={e => { setBatchId(e.target.value); setCourseId(''); }} className={inputCls}>
                        <option value="">{options.loaded ? 'Choose a batch' : 'Loading…'}</option>
                        {options.batches.map(b => <option key={b.id} value={b.id}>{b.name}{b.status === 'archived' ? ' (archived)' : ''}</option>)}
                    </select>
                </div>
                <div>
                    <label htmlFor="b-course" className={labelCls}>Course <span className="font-normal text-gray-500">(optional)</span></label>
                    <select id="b-course" value={courseId} onChange={e => setCourseId(e.target.value)} className={inputCls} disabled={!batch}>
                        <option value="">No course</option>
                        {batch?.courses.map(c => <option key={c.id} value={c.id}>{c.title}</option>)}
                    </select>
                </div>
            </div>

            {loading ? (
                <div className="py-10 text-center text-sm text-gray-500" role="status"><Loader2 className="w-5 h-5 animate-spin inline mr-2" aria-hidden="true" />Loading students…</div>
            ) : roster ? (
                <>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" aria-hidden="true" />
                            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Filter students" aria-label="Filter students" className={`${inputCls} pl-9 w-56 py-1.5`} />
                        </div>
                        <label className="flex items-center gap-1.5 text-gray-700 dark:text-gray-300"><input type="checkbox" checked={activeOnly} onChange={e => setActiveOnly(e.target.checked)} className="rounded" /> Current members only</label>
                        <label className="flex items-center gap-1.5 text-gray-700 dark:text-gray-300"><input type="checkbox" checked={hideIssued} onChange={e => setHideIssued(e.target.checked)} className="rounded" /> Hide students who already have it</label>
                        <label className={`flex items-center gap-1.5 ${courseId ? 'text-gray-700 dark:text-gray-300' : 'text-gray-400'}`} title={courseId ? '' : 'Choose a course to filter by completion'}>
                            <input type="checkbox" disabled={!courseId} checked={completedOnly && !!courseId} onChange={e => setCompletedOnly(e.target.checked)} className="rounded" /> Completed the course only
                        </label>
                    </div>

                    <div className="overflow-x-auto border border-gray-200 dark:border-gray-800 rounded-xl">
                        <table className="w-full text-sm">
                            <thead className="bg-gray-50 dark:bg-gray-800/60 text-left text-xs text-gray-500">
                                <tr>
                                    <th className="p-2.5 w-8"><input type="checkbox" checked={allVisibleSelected} onChange={toggleAll} aria-label="Select all shown students" className="rounded" /></th>
                                    <th className="p-2.5">Student</th>
                                    <th className="p-2.5">Membership</th>
                                    {courseId && <th className="p-2.5">Course</th>}
                                    <th className="p-2.5">Certificate</th>
                                    <th className="p-2.5"><span className="sr-only">Preview</span></th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                                {visible.length === 0 && <tr><td colSpan={6} className="p-6 text-center text-gray-500">No students match these filters.</td></tr>}
                                {visible.map(s => (
                                    <tr key={s.id} className={selected.has(s.id) ? 'bg-blue-50/40 dark:bg-blue-500/5' : ''}>
                                        <td className="p-2.5"><input type="checkbox" checked={selected.has(s.id)} aria-label={`Select ${s.name}`} className="rounded"
                                            onChange={() => setSelected(sel => { const n = new Set(sel); if (n.has(s.id)) n.delete(s.id); else n.add(s.id); return n; })} /></td>
                                        <td className="p-2.5"><p className="font-medium text-gray-900 dark:text-white">{s.name || s.email}</p><p className="text-xs text-gray-500">{s.email}{s.studentCode ? ` · ${s.studentCode}` : ''}</p></td>
                                        <td className="p-2.5 text-xs capitalize text-gray-600 dark:text-gray-400">{s.membershipStatus}</td>
                                        {courseId && <td className="p-2.5 text-xs text-gray-600 dark:text-gray-400">{s.course ? `${s.course.status === 'completed' ? 'Completed' : s.course.status === 'in-progress' ? 'In progress' : 'Not started'} · ${Math.round(s.course.progress)}%` : 'No data'}</td>}
                                        <td className="p-2.5 text-xs">{s.certificate ? (s.certificate.status === 'active' ? <span className="text-amber-700 dark:text-amber-300">Has {s.certificate.certificateNumber}</span> : <span className="text-gray-500">Unfinished ({s.certificate.generationStatus})</span>) : <span className="text-gray-400">—</span>}</td>
                                        <td className="p-2.5 text-right"><button type="button" onClick={() => previewFor(s)} className="text-xs font-semibold text-blue-600 hover:underline">Preview</button></td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {chosenWithExisting > 0 && (
                        <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-500/10 text-sm text-amber-900 dark:text-amber-100 space-y-2">
                            <p>{chosenWithExisting} selected student{chosenWithExisting === 1 ? ' already has' : 's already have'} this certificate. They are skipped unless you choose to regenerate.</p>
                            <label className="flex items-center gap-2"><input type="checkbox" checked={regenerate} onChange={e => setRegenerate(e.target.checked)} className="rounded" /> Regenerate their certificates (the old ones become superseded)</label>
                            {regenerate && <input value={reason} onChange={e => setReason(e.target.value)} maxLength={500} placeholder="Reason (required)" aria-label="Reason for regenerating" className={inputCls} />}
                        </div>
                    )}

                    <div className="flex flex-wrap items-center gap-3 pt-1">
                        <p className="text-sm text-gray-600 dark:text-gray-400 flex-1">{chosen.length} of {roster.students.length} students selected. Each gets their own PDF and notification.</p>
                        <button type="button" className={primaryBtn} disabled={!chosen.length || !inputs.issueDate || (regenerate && reason.trim().length < 5)} onClick={() => setConfirm(true)}>
                            <Send className="w-4 h-4" aria-hidden="true" /> Generate {chosen.length || ''} certificate{chosen.length === 1 ? '' : 's'}
                        </button>
                    </div>
                </>
            ) : (
                <p className="text-sm text-gray-500 py-6 text-center">Choose a batch to see its students.</p>
            )}

            <PdfPreviewModal open={!!preview} onClose={() => setPreview(null)} title={`Preview — ${preview?.name ?? ''}`} description="This student's certificate as it would be issued. Nothing is stored or sent."
                blob={preview?.blob} loading={!!preview && !preview.blob && !preview.error} error={preview?.error} warnings={preview?.warnings} fileName="certificate-preview.pdf" />

            <ConfirmDialog open={confirm} busy={busy} tone="primary" title={`Generate ${chosen.length} certificate${chosen.length === 1 ? '' : 's'}?`}
                message={<>Each selected student of <strong>{batch?.name}</strong> gets an individual <strong>{template.name}</strong> PDF with their own details, and a notification. {chosenWithExisting > 0 && !regenerate ? `${chosenWithExisting} who already have it will be skipped. ` : ''}This runs in the background; you can follow the progress.</>}
                confirmLabel={busy ? 'Starting…' : 'Start generating'} onConfirm={start} onCancel={() => setConfirm(false)} />
        </section>
    );
}
