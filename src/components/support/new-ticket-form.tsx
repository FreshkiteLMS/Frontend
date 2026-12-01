"use client";

import { useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import toast from 'react-hot-toast';
import { ArrowLeft, CheckCircle2, Loader2 } from 'lucide-react';
import { supportApi, apiErrorMessage } from '@/services/api/support.api';
import { CATEGORIES, CATEGORY_HINT, CATEGORY_LABEL, PRIORITIES, PRIORITY_LABEL, newRequestId, safeInternalLink } from '@/lib/support';
import type { TicketCategory, TicketPriority, UserTicket } from '@/types/support';
import { AttachmentPicker, UploadProgressBar, cardCls, inputCls, labelCls, primaryBtn, secondaryBtn } from './shared';

const PRIORITY_HELP: Record<TicketPriority, string> = {
    LOW: 'A question or minor annoyance',
    MEDIUM: 'Something is not working as expected',
    HIGH: 'I cannot continue my course',
    URGENT: 'Payment taken but no access, or I am locked out',
};

/**
 * New ticket. The page the user came from (?from=) is sent as context; the
 * browser and device are read by the server from the request itself.
 */
export function NewTicketForm() {
    const router = useRouter();
    const params = useSearchParams();
    const [subject, setSubject] = useState('');
    const [category, setCategory] = useState<TicketCategory | ''>('');
    const [priority, setPriority] = useState<TicketPriority>('MEDIUM');
    const [description, setDescription] = useState('');
    const [files, setFiles] = useState<File[]>([]);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [busy, setBusy] = useState(false);
    const [progress, setProgress] = useState<number | null>(null);
    const [created, setCreated] = useState<UserTicket | null>(null);
    // Stable for this form: a double click or retry returns the same ticket.
    const requestId = useRef(newRequestId());
    const fromPage = safeInternalLink(params.get('from')) ?? undefined;

    const validate = () => {
        const e: Record<string, string> = {};
        if (subject.trim().length < 5) e.subject = 'Give your ticket a short title (at least 5 characters).';
        if (!category) e.category = 'Choose the kind of issue.';
        if (description.trim().length < 20) e.description = 'Describe the issue in at least 20 characters.';
        setErrors(e);
        return Object.keys(e).length === 0;
    };

    const submit = async (ev: React.FormEvent) => {
        ev.preventDefault();
        if (busy || !validate()) return;
        setBusy(true);
        setProgress(files.length ? 0 : null);
        try {
            const t = await supportApi.create({
                subject: subject.trim(), category, description: description.trim(), priority, currentPage: fromPage, clientRequestId: requestId.current,
            }, files, p => setProgress(p));
            setCreated(t);
            toast.success(`Ticket ${t.ticketNumber} created`);
        } catch (e) {
            toast.error(apiErrorMessage(e, 'Could not create the ticket. Please try again.'));
        } finally {
            setBusy(false);
            setProgress(null);
        }
    };

    if (created) {
        return (
            <div className="max-w-xl mx-auto px-4 py-12">
                <div className={`${cardCls} p-8 text-center`} role="status">
                    <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" aria-hidden="true" />
                    <h1 className="mt-4 text-xl font-bold text-gray-900 dark:text-white">Your ticket has been received</h1>
                    <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
                        Your reference is <span className="font-mono font-semibold text-gray-900 dark:text-white">{created.ticketNumber}</span>.
                        We&apos;ll notify you as soon as our support team replies.
                    </p>
                    <div className="mt-6 flex flex-col sm:flex-row gap-2 justify-center">
                        <button type="button" onClick={() => router.push(`/support/tickets/${created.ticketNumber}`)} className={primaryBtn}>View ticket</button>
                        <Link href="/support" className={secondaryBtn}>Back to Help &amp; Support</Link>
                    </div>
                </div>
            </div>
        );
    }

    const hint = category ? CATEGORY_HINT[category] : undefined;
    return (
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
            <Link href="/support" className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-800 dark:hover:text-gray-200 mb-4">
                <ArrowLeft className="w-4 h-4" aria-hidden="true" /> Help &amp; Support
            </Link>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Create a support ticket</h1>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">The more detail you give, the faster we can help.</p>

            <form onSubmit={submit} noValidate className={`${cardCls} mt-6 p-5 sm:p-6 space-y-5`}>
                <div>
                    <label htmlFor="t-subject" className={labelCls}>Subject <span className="text-red-500">*</span></label>
                    <input id="t-subject" value={subject} onChange={e => setSubject(e.target.value)} maxLength={150} disabled={busy} className={inputCls}
                        placeholder="e.g. Lesson 3 video keeps buffering" aria-invalid={!!errors.subject} aria-describedby={errors.subject ? 't-subject-err' : undefined} />
                    {errors.subject && <p id="t-subject-err" className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.subject}</p>}
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                        <label htmlFor="t-category" className={labelCls}>Issue category <span className="text-red-500">*</span></label>
                        <select id="t-category" value={category} onChange={e => setCategory(e.target.value as TicketCategory)} disabled={busy} className={inputCls}
                            aria-invalid={!!errors.category} aria-describedby={errors.category ? 't-category-err' : undefined}>
                            <option value="">Choose a category…</option>
                            {CATEGORIES.map(c => <option key={c} value={c}>{CATEGORY_LABEL[c]}</option>)}
                        </select>
                        {errors.category && <p id="t-category-err" className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.category}</p>}
                    </div>
                    <div>
                        <label htmlFor="t-priority" className={labelCls}>Priority</label>
                        <select id="t-priority" value={priority} onChange={e => setPriority(e.target.value as TicketPriority)} disabled={busy} className={inputCls} aria-describedby="t-priority-help">
                            {PRIORITIES.map(p => <option key={p} value={p}>{PRIORITY_LABEL[p]}</option>)}
                        </select>
                        <p id="t-priority-help" className="mt-1 text-xs text-gray-500 dark:text-gray-400">{PRIORITY_HELP[priority]}</p>
                    </div>
                </div>

                <div>
                    <label htmlFor="t-description" className={labelCls}>Description <span className="text-red-500">*</span></label>
                    <div id="t-description-help" className="mb-2 text-xs text-gray-500 dark:text-gray-400 space-y-1">
                        <p>Please include: what you were trying to do, the steps to reproduce the problem, what you expected and what happened instead, and any error message.</p>
                        {hint && <p className="text-blue-700 dark:text-blue-300">{hint}</p>}
                    </div>
                    <textarea id="t-description" value={description} onChange={e => setDescription(e.target.value)} rows={8} maxLength={5000} disabled={busy}
                        className={`${inputCls} resize-y`} placeholder={'1. Opened the course…\n2. Clicked…\n3. Saw…'}
                        aria-invalid={!!errors.description} aria-describedby={`t-description-help${errors.description ? ' t-description-err' : ''}`} />
                    <div className="mt-1 flex justify-between text-xs">
                        <span id="t-description-err" className="text-red-600 dark:text-red-400">{errors.description}</span>
                        <span className="text-gray-400">{description.length}/5000</span>
                    </div>
                </div>

                <div>
                    <span className={labelCls}>Screenshots or attachments</span>
                    <AttachmentPicker files={files} onChange={setFiles} disabled={busy} />
                </div>

                <p className="text-xs text-gray-500 dark:text-gray-400">
                    We attach your account, the page you came from and your browser and device type to help us investigate. Never include passwords, OTPs or card details.
                </p>

                <UploadProgressBar percent={progress} />

                <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2">
                    <Link href="/support" className={secondaryBtn}>Cancel</Link>
                    <button type="submit" disabled={busy} className={primaryBtn}>
                        {busy && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />} Submit ticket
                    </button>
                </div>
            </form>
        </div>
    );
}
