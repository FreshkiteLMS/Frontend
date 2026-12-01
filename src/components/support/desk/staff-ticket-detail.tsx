"use client";

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { ArrowLeft, Clock, Loader2, Monitor, UserRound } from 'lucide-react';
import { supportDeskApi, apiErrorMessage } from '@/services/api/support.api';
import { PRIORITIES, PRIORITY_LABEL, STATUS_LABEL, describeActivity } from '@/lib/support';
import type { Assignee, StaffTicketDetail, TicketPriority, TicketStatus } from '@/types/support';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Composer, Conversation, useMessageList, useTicketLive } from '../conversation';
import { AttachmentList, PriorityLabel, StatusBadge, cardCls, categoryLabel, fmtDate, fmtDateTime, inputCls, primaryBtn } from '../shared';

const CONFIRM_STATUSES: TicketStatus[] = ['RESOLVED', 'CLOSED', 'REOPENED'];

export function StaffTicketDetailView({ ticketId }: { ticketId: string }) {
    const [d, setD] = useState<StaffTicketDetail | null>(null);
    const { messages, hasMore, setLatest, prependOlder, append } = useMessageList();
    const [error, setError] = useState<{ message: string; notFound: boolean } | null>(null);
    const [loadingOlder, setLoadingOlder] = useState(false);
    const [assignees, setAssignees] = useState<Assignee[]>([]);
    const [pendingStatus, setPendingStatus] = useState<TicketStatus | null>(null);
    const [statusComment, setStatusComment] = useState('');
    const [saving, setSaving] = useState<string | null>(null);

    const apply = useCallback((x: StaffTicketDetail) => { setD(x); setLatest(x.messages, x.hasMoreMessages); }, [setLatest]);

    const load = useCallback(async () => {
        try {
            apply(await supportDeskApi.get(ticketId));
            setError(null);
        } catch (e) {
            const status = (e as { response?: { status?: number } })?.response?.status;
            setError({ message: status === 404 ? 'This ticket does not exist or is not assigned to you.' : apiErrorMessage(e, 'Could not load the ticket'), notFound: status === 404 || status === 403 });
        }
    }, [ticketId, apply]);
    useEffect(() => { load(); }, [load]);
    useTicketLive(d?.ticket.id, load);

    const canAssign = !!d?.permissions.canAssign;
    useEffect(() => {
        if (!canAssign) return;
        supportDeskApi.assignees().then(setAssignees).catch(() => undefined);
    }, [canAssign]);

    const run = async (key: string, fn: () => Promise<StaffTicketDetail>, success: string) => {
        setSaving(key);
        try {
            apply(await fn());
            toast.success(success);
            return true;
        } catch (e) {
            toast.error(apiErrorMessage(e, 'That change could not be saved'));
            await load();
            return false;
        } finally {
            setSaving(null);
        }
    };

    if (error) {
        return (
            <div className="max-w-3xl mx-auto px-4 py-12 text-center" role="alert">
                <p className="font-medium text-gray-700 dark:text-gray-300">{error.message}</p>
                <div className="mt-4 flex justify-center gap-2">
                    {!error.notFound && <button type="button" onClick={load} className="text-sm text-blue-600 hover:underline">Try again</button>}
                    <Link href="/admin/support" className={primaryBtn}>Back to the support desk</Link>
                </div>
            </div>
        );
    }
    if (!d) return <div className="max-w-6xl mx-auto px-4 py-8 space-y-3" role="status" aria-label="Loading">{[0, 1, 2].map(i => <div key={i} className="h-24 bg-gray-100 dark:bg-gray-800/60 rounded-2xl animate-pulse" />)}</div>;

    const t = d.ticket;
    const p = d.permissions;
    const pathFor = (attId: string) => supportDeskApi.attachmentUrl(t.id, attId);

    const changeStatus = (s: TicketStatus) => {
        if (CONFIRM_STATUSES.includes(s)) { setStatusComment(''); setPendingStatus(s); return; }
        run('status', () => supportDeskApi.setStatus(t.id, s), `Status changed to ${STATUS_LABEL[s]}`);
    };

    return (
        <div className="max-w-[1300px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <Link href="/admin/support" className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-800 dark:hover:text-gray-200 mb-4">
                <ArrowLeft className="w-4 h-4" aria-hidden="true" /> Support desk
            </Link>

            <div className="grid lg:grid-cols-[1fr_340px] gap-6 items-start">
                <div className="space-y-5 min-w-0">
                    <header className={`${cardCls} p-5`}>
                        <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono text-sm text-gray-500">{t.ticketNumber}</span>
                            <StatusBadge status={t.status} />
                            <PriorityLabel priority={t.priority} />
                            <span className="text-xs text-gray-500">· {categoryLabel(t.category)}</span>
                        </div>
                        <h1 className="mt-1 text-xl font-bold text-gray-900 dark:text-white break-words">{t.subject}</h1>
                        <p className="mt-3 text-sm text-gray-800 dark:text-gray-200 whitespace-pre-wrap break-words">{t.description}</p>
                        <AttachmentList attachments={t.attachments} pathFor={pathFor} />
                    </header>

                    <Conversation messages={messages} hasMore={hasMore} loadingOlder={loadingOlder} viewer="staff" pathFor={pathFor} emptyText="No messages yet."
                        onLoadOlder={async () => {
                            if (!messages.length) return;
                            setLoadingOlder(true);
                            try { const r = await supportDeskApi.olderMessages(t.id, messages[0].id); prependOlder(r.messages, r.hasMore); }
                            catch (e) { toast.error(apiErrorMessage(e, 'Could not load earlier messages')); }
                            finally { setLoadingOlder(false); }
                        }} />

                    <Composer mode="staff" disabledReason={p.canReply ? null : 'This ticket is closed. Reopen it to reply to the user.'}
                        onSubmit={async (v, onProgress) => {
                            try {
                                const r = await supportDeskApi.reply(t.id, { message: v.message, type: v.type, requestInfo: v.requestInfo, clientRequestId: v.clientRequestId }, v.files, onProgress);
                                append(r.message);
                                toast.success(v.type === 'INTERNAL_NOTE' ? 'Internal note added' : v.requestInfo ? 'Sent — waiting for the user' : 'Reply sent');
                                await load();
                            } catch (e) {
                                toast.error(apiErrorMessage(e, 'Could not send'));
                                throw e;
                            }
                        }} />
                </div>

                <aside className="space-y-4 lg:sticky lg:top-20" aria-label="Ticket details">
                    <section className={`${cardCls} p-4 space-y-4`} aria-label="Manage ticket">
                        <div>
                            <label htmlFor="st-status" className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1.5">Status</label>
                            <select id="st-status" className={inputCls} value="" disabled={!p.allowedStatuses.length || saving === 'status'} onChange={e => e.target.value && changeStatus(e.target.value as TicketStatus)}>
                                <option value="">{STATUS_LABEL[t.status]} — change to…</option>
                                {p.allowedStatuses.map(s => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
                            </select>
                            {p.level === 'agent' && <p className="mt-1 text-[11px] text-gray-500">Closing and reopening are done by support managers.</p>}
                        </div>
                        <div>
                            <label htmlFor="st-assignee" className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1.5">Assigned to</label>
                            {canAssign ? (
                                <select id="st-assignee" className={inputCls} value={t.assignee?.id ?? ''} disabled={saving === 'assign' || t.status === 'CLOSED'}
                                    onChange={e => {
                                        const v = e.target.value || null;
                                        const who = assignees.find(a => a.userId === v)?.name;
                                        run('assign', () => supportDeskApi.assign(t.id, v), v ? `Assigned to ${who ?? 'support member'}` : 'Ticket unassigned');
                                    }}>
                                    <option value="">Unassigned</option>
                                    {t.assignee && !assignees.some(a => a.userId === t.assignee!.id) && <option value={t.assignee.id}>{t.assignee.name} (not available)</option>}
                                    <optgroup label="Support team">
                                        {assignees.filter(a => a.kind === 'support' && a.userId !== t.requester?.id).map(a => <option key={a.userId} value={a.userId}>{a.name} · {a.openTickets} open</option>)}
                                    </optgroup>
                                    <optgroup label="Administrators">
                                        {assignees.filter(a => a.kind === 'admin' && a.userId !== t.requester?.id).map(a => <option key={a.userId} value={a.userId}>{a.name} · {a.openTickets} open</option>)}
                                    </optgroup>
                                </select>
                            ) : <p className="text-sm text-gray-900 dark:text-white">{t.assignee?.name ?? 'Unassigned'}</p>}
                            {t.status === 'CLOSED' && canAssign && <p className="mt-1 text-[11px] text-gray-500">Reopen the ticket to reassign it.</p>}
                        </div>
                        <div>
                            <label htmlFor="st-priority" className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1.5">Priority</label>
                            {p.canChangePriority ? (
                                <select id="st-priority" className={inputCls} value={t.priority} disabled={saving === 'priority'}
                                    onChange={e => run('priority', () => supportDeskApi.setPriority(t.id, e.target.value as TicketPriority), `Priority set to ${PRIORITY_LABEL[e.target.value as TicketPriority]}`)}>
                                    {PRIORITIES.map(x => <option key={x} value={x}>{PRIORITY_LABEL[x]}</option>)}
                                </select>
                            ) : <PriorityLabel priority={t.priority} />}
                        </div>
                        {saving && <p className="text-xs text-gray-500 flex items-center gap-1"><Loader2 className="w-3 h-3 animate-spin" aria-hidden="true" /> Saving…</p>}
                    </section>

                    <section className={`${cardCls} p-4`} aria-label="Requester">
                        <h2 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-1.5"><UserRound className="w-4 h-4" aria-hidden="true" /> Raised by</h2>
                        <dl className="mt-2 text-sm space-y-1.5">
                            <div><dt className="sr-only">Name</dt><dd className="font-medium text-gray-900 dark:text-white">{d.requester.name}</dd></div>
                            {d.requester.email && <div><dt className="sr-only">Email</dt><dd className="text-gray-600 dark:text-gray-300 break-all">{d.requester.email}</dd></div>}
                            <div className="flex justify-between"><dt className="text-gray-500">Role</dt><dd className="capitalize">{d.requester.role ?? '—'}</dd></div>
                            {d.requester.studentCode && <div className="flex justify-between"><dt className="text-gray-500">Student ID</dt><dd className="font-mono">{d.requester.studentCode}</dd></div>}
                            <div className="flex justify-between"><dt className="text-gray-500">Member since</dt><dd>{fmtDate(d.requester.joinedAt)}</dd></div>
                            <div className="flex justify-between"><dt className="text-gray-500">Tickets raised</dt><dd>{d.requester.totalTickets}</dd></div>
                        </dl>
                    </section>

                    <section className={`${cardCls} p-4`} aria-label="Context">
                        <h2 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-1.5"><Monitor className="w-4 h-4" aria-hidden="true" /> Context</h2>
                        <dl className="mt-2 text-sm space-y-1.5">
                            <div className="flex justify-between gap-3"><dt className="text-gray-500">Created</dt><dd className="text-right">{fmtDateTime(t.createdAt)}</dd></div>
                            <div className="flex justify-between gap-3"><dt className="text-gray-500">Page</dt><dd className="text-right font-mono text-xs break-all">{t.context.page ?? '—'}</dd></div>
                            <div className="flex justify-between gap-3"><dt className="text-gray-500">Browser</dt><dd className="text-right">{t.context.browser ?? '—'}</dd></div>
                            <div className="flex justify-between gap-3"><dt className="text-gray-500">Device</dt><dd className="text-right capitalize">{[t.context.device_type, t.context.os].filter(Boolean).join(' · ') || '—'}</dd></div>
                            <div className="flex justify-between gap-3"><dt className="text-gray-500">First response</dt><dd className="text-right">{fmtDateTime(t.firstResponseAt)}</dd></div>
                            {t.reopenedCount > 0 && <div className="flex justify-between gap-3"><dt className="text-gray-500">Reopened</dt><dd>{t.reopenedCount}×</dd></div>}
                        </dl>
                    </section>

                    <section className={`${cardCls} p-4`} aria-label="History">
                        <h2 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-1.5"><Clock className="w-4 h-4" aria-hidden="true" /> History</h2>
                        <ol className="mt-3 space-y-3 max-h-80 overflow-y-auto pr-1">
                            {d.activity.map(a => (
                                <li key={a.id} className="text-xs">
                                    <p className="text-gray-700 dark:text-gray-300">{describeActivity(a, 'staff')}</p>
                                    {a.comment && <p className="mt-0.5 text-gray-500 italic">“{a.comment}”</p>}
                                    <time className="text-gray-400" dateTime={a.createdAt}>{fmtDateTime(a.createdAt)}</time>
                                </li>
                            ))}
                        </ol>
                    </section>
                </aside>
            </div>

            <ConfirmDialog
                open={!!pendingStatus}
                tone={pendingStatus === 'CLOSED' ? 'danger' : 'primary'}
                busy={saving === 'status'}
                title={pendingStatus ? `Mark as ${STATUS_LABEL[pendingStatus].toLowerCase()}?` : ''}
                confirmLabel={pendingStatus ? STATUS_LABEL[pendingStatus] : 'Confirm'}
                message={
                    <div className="space-y-2">
                        <p>{pendingStatus === 'RESOLVED' ? 'The user is notified and can reopen the ticket if the issue continues. It closes automatically after 7 days.'
                            : pendingStatus === 'CLOSED' ? 'The user is notified. They can reopen it for 14 days.' : 'The ticket goes back into the active queue and the assignee is notified.'}</p>
                        <label htmlFor="st-comment" className="block text-xs font-semibold text-gray-600 dark:text-gray-400">Note for the history (staff only, optional)</label>
                        <textarea id="st-comment" rows={2} maxLength={1000} value={statusComment} onChange={e => setStatusComment(e.target.value)} className={inputCls} />
                    </div>
                }
                onConfirm={async () => {
                    const s = pendingStatus!;
                    const ok = await run('status', () => supportDeskApi.setStatus(t.id, s, statusComment.trim() || undefined), `Status changed to ${STATUS_LABEL[s]}`);
                    if (ok) setPendingStatus(null);
                }}
                onCancel={() => setPendingStatus(null)}
            />
        </div>
    );
}
