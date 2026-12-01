"use client";

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { ArrowLeft, Clock, RotateCcw } from 'lucide-react';
import { supportApi, apiErrorMessage } from '@/services/api/support.api';
import { describeActivity } from '@/lib/support';
import type { UserTicketDetail } from '@/types/support';
import { Modal } from '@/components/ui/modal';
import { Composer, Conversation, useMessageList, useTicketLive } from './conversation';
import { AttachmentList, PriorityLabel, StatusBadge, cardCls, categoryLabel, fmtDateTime, inputCls, primaryBtn, secondaryBtn } from './shared';

export function UserTicketDetailView({ ticketId }: { ticketId: string }) {
    const [d, setD] = useState<UserTicketDetail | null>(null);
    const { messages, hasMore, setLatest, prependOlder, append } = useMessageList();
    const [error, setError] = useState<{ message: string; notFound: boolean } | null>(null);
    const [loadingOlder, setLoadingOlder] = useState(false);
    const [reopenOpen, setReopenOpen] = useState(false);
    const [reason, setReason] = useState('');
    const [reopening, setReopening] = useState(false);

    const apply = useCallback((x: UserTicketDetail) => {
        setD(x);
        setLatest(x.messages, x.hasMoreMessages);
    }, [setLatest]);

    const load = useCallback(async () => {
        try {
            apply(await supportApi.get(ticketId));
            setError(null);
        } catch (e) {
            const status = (e as { response?: { status?: number } })?.response?.status;
            setError({ message: status === 404 ? 'This ticket does not exist or is not yours.' : apiErrorMessage(e, 'Could not load the ticket'), notFound: status === 404 });
        }
    }, [ticketId, apply]);
    useEffect(() => { load(); }, [load]);
    useTicketLive(d?.ticket.id, load);

    const loadOlder = async () => {
        if (!d || !messages.length) return;
        setLoadingOlder(true);
        try {
            const r = await supportApi.olderMessages(d.ticket.id, messages[0].id);
            prependOlder(r.messages, r.hasMore);
        } catch (e) {
            toast.error(apiErrorMessage(e, 'Could not load earlier messages'));
        } finally {
            setLoadingOlder(false);
        }
    };

    const doReopen = async () => {
        if (!d) return;
        setReopening(true);
        try {
            apply(await supportApi.reopen(d.ticket.id, reason.trim()));
            setReopenOpen(false);
            setReason('');
            toast.success('Ticket reopened');
        } catch (e) {
            toast.error(apiErrorMessage(e, 'Could not reopen the ticket'));
        } finally {
            setReopening(false);
        }
    };

    if (error) {
        return (
            <div className="max-w-3xl mx-auto px-4 py-12 text-center">
                <p className="text-gray-700 dark:text-gray-300 font-medium" role="alert">{error.message}</p>
                <div className="mt-4 flex justify-center gap-2">
                    {!error.notFound && <button type="button" onClick={load} className={secondaryBtn}>Try again</button>}
                    <Link href="/support" className={primaryBtn}>Back to Help &amp; Support</Link>
                </div>
            </div>
        );
    }
    if (!d) {
        return <div className="max-w-4xl mx-auto px-4 py-8 space-y-3" role="status" aria-label="Loading">{[0, 1, 2].map(i => <div key={i} className="h-24 bg-gray-100 dark:bg-gray-800/60 rounded-2xl animate-pulse" />)}</div>;
    }

    const t = d.ticket;
    const pathFor = (attId: string) => supportApi.attachmentUrl(t.id, attId);
    const resolvedLike = t.status === 'RESOLVED' || t.status === 'CLOSED';

    return (
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
            <Link href="/support" className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-800 dark:hover:text-gray-200 mb-4">
                <ArrowLeft className="w-4 h-4" aria-hidden="true" /> My tickets
            </Link>

            <header className={`${cardCls} p-5`}>
                <div className="flex flex-col sm:flex-row sm:items-start gap-3">
                    <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono text-sm text-gray-500">{t.ticketNumber}</span>
                            <StatusBadge status={t.status} viewer="user" />
                            <PriorityLabel priority={t.priority} />
                        </div>
                        <h1 className="mt-1 text-xl font-bold text-gray-900 dark:text-white break-words">{t.subject}</h1>
                    </div>
                    {t.canReopen && <button type="button" onClick={() => setReopenOpen(true)} className={secondaryBtn}><RotateCcw className="w-4 h-4" aria-hidden="true" /> Reopen ticket</button>}
                </div>
                <dl className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
                    <div><dt className="text-xs text-gray-500">Category</dt><dd className="font-medium text-gray-900 dark:text-white">{categoryLabel(t.category)}</dd></div>
                    <div><dt className="text-xs text-gray-500">Created</dt><dd className="font-medium text-gray-900 dark:text-white">{fmtDateTime(t.createdAt)}</dd></div>
                    <div><dt className="text-xs text-gray-500">Handled by</dt><dd className="font-medium text-gray-900 dark:text-white">{t.assignee ? `${t.assignee.name} (Support)` : 'Not assigned yet'}</dd></div>
                    <div><dt className="text-xs text-gray-500">Last update</dt><dd className="font-medium text-gray-900 dark:text-white">{fmtDateTime(t.lastActivityAt)}</dd></div>
                </dl>
                <div className="mt-4 pt-4 border-t border-gray-100 dark:border-gray-800">
                    <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Description</h2>
                    <p className="mt-1 text-sm text-gray-800 dark:text-gray-200 whitespace-pre-wrap break-words">{t.description}</p>
                    <AttachmentList attachments={t.attachments} pathFor={pathFor} />
                </div>
            </header>

            {t.status === 'WAITING_FOR_USER' && (
                <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 dark:border-amber-800/50 dark:bg-amber-900/20 px-4 py-3 text-sm text-amber-900 dark:text-amber-200" role="status">
                    Our support team needs more information from you. Please reply below.
                </p>
            )}
            {t.status === 'RESOLVED' && (
                <p className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 dark:border-emerald-800/50 dark:bg-emerald-900/20 px-4 py-3 text-sm text-emerald-900 dark:text-emerald-200" role="status">
                    This ticket is resolved. If the problem continues, reopen it. It closes automatically after 7 days.
                </p>
            )}

            <div className="mt-6 grid lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 space-y-4">
                    <Conversation messages={messages} hasMore={hasMore} onLoadOlder={loadOlder} loadingOlder={loadingOlder} viewer="user" pathFor={pathFor}
                        emptyText="No replies yet. We'll notify you when our support team responds." />
                    <Composer mode="user"
                        disabledReason={t.canReply ? null : resolvedLike ? (t.canReopen ? 'This ticket is resolved. Reopen it to send another message.' : t.reopenBlockedReason ?? 'This ticket is closed.') : 'You cannot reply to this ticket right now.'}
                        onSubmit={async (v, onProgress) => {
                            try {
                                const r = await supportApi.reply(t.id, { message: v.message, clientRequestId: v.clientRequestId }, v.files, onProgress);
                                append(r.message);
                                await load();
                            } catch (e) {
                                toast.error(apiErrorMessage(e, 'Could not send your message'));
                                throw e;
                            }
                        }}
                    />
                </div>
                <aside aria-label="Ticket history">
                    <div className={`${cardCls} p-4`}>
                        <h2 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-1.5"><Clock className="w-4 h-4" aria-hidden="true" /> History</h2>
                        <ol className="mt-3 space-y-3">
                            {d.activity.map(a => (
                                <li key={a.id} className="text-xs">
                                    <p className="text-gray-700 dark:text-gray-300">{describeActivity(a, 'user')}</p>
                                    <time className="text-gray-400" dateTime={a.createdAt}>{fmtDateTime(a.createdAt)}</time>
                                </li>
                            ))}
                        </ol>
                    </div>
                </aside>
            </div>

            <Modal open={reopenOpen} onClose={() => !reopening && setReopenOpen(false)} title="Reopen this ticket?" description="Tell us what is still wrong. Your previous conversation is kept."
                footer={
                    <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
                        <button type="button" onClick={() => setReopenOpen(false)} disabled={reopening} className={secondaryBtn}>Cancel</button>
                        <button type="button" onClick={doReopen} disabled={reopening} className={primaryBtn}>Reopen ticket</button>
                    </div>
                }>
                <label htmlFor="reopen-reason" className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">What is still happening? <span className="font-normal text-gray-400">(optional)</span></label>
                <textarea id="reopen-reason" value={reason} onChange={e => setReason(e.target.value)} rows={4} maxLength={1000} className={inputCls} />
            </Modal>
        </div>
    );
}
