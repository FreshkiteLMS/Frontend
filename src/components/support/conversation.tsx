"use client";

import { useCallback, useEffect, useRef, useState } from 'react';
import { Lock, Loader2, Send, Headset, ShieldAlert } from 'lucide-react';
import { getSocket } from '@/services/socket';
import { newRequestId } from '@/lib/support';
import type { TicketMessage } from '@/types/support';
import { AttachmentList, AttachmentPicker, UploadProgressBar, fmtDateTime, inputCls, primaryBtn } from './shared';

/** Refetch when the server says this ticket changed (ids only arrive over the socket). */
export function useTicketLive(ticketId: string | undefined, onChange: () => void) {
    const ref = useRef(onChange);
    useEffect(() => { ref.current = onChange; });
    useEffect(() => {
        if (!ticketId) return;
        const socket = getSocket();
        const handler = (p: { ticketId?: string; ticketNumber?: string }) => {
            if (p?.ticketId === ticketId || p?.ticketNumber === ticketId) ref.current();
        };
        socket.on('support_ticket_updated', handler);
        return () => { socket.off('support_ticket_updated', handler); };
    }, [ticketId]);
}

/**
 * The visible message list: the latest page from each (re)load, plus any
 * earlier pages the reader already opened with "Show earlier messages".
 */
export function useMessageList() {
    const [messages, setMessages] = useState<TicketMessage[]>([]);
    const [hasMore, setHasMore] = useState(false);
    const olderLoaded = useRef(false);

    const setLatest = useCallback((latest: TicketMessage[], latestHasMore: boolean) => {
        setMessages(prev => {
            if (!olderLoaded.current || !latest.length) return latest;
            const ids = new Set(latest.map(m => m.id));
            const first = new Date(latest[0].createdAt).getTime();
            return [...prev.filter(m => !ids.has(m.id) && new Date(m.createdAt).getTime() <= first), ...latest];
        });
        if (!olderLoaded.current) setHasMore(latestHasMore);
    }, []);
    const prependOlder = useCallback((older: TicketMessage[], more: boolean) => {
        olderLoaded.current = true;
        setMessages(prev => {
            const ids = new Set(prev.map(m => m.id));
            return [...older.filter(m => !ids.has(m.id)), ...prev];
        });
        setHasMore(more);
    }, []);
    const append = useCallback((m: TicketMessage) => setMessages(prev => (prev.some(x => x.id === m.id) ? prev : [...prev, m])), []);
    return { messages, hasMore, setLatest, prependOlder, append };
}

export function Conversation({ messages, hasMore, onLoadOlder, loadingOlder, viewer, pathFor, emptyText }: {
    messages: TicketMessage[];
    hasMore: boolean;
    onLoadOlder: () => void;
    loadingOlder: boolean;
    viewer: 'user' | 'staff';
    pathFor: (attachmentId: string) => string;
    emptyText: string;
}) {
    return (
        <section aria-label="Conversation">
            {hasMore && (
                <div className="text-center mb-3">
                    <button type="button" onClick={onLoadOlder} disabled={loadingOlder} className="text-sm text-blue-600 dark:text-blue-400 hover:underline disabled:opacity-50 inline-flex items-center gap-1">
                        {loadingOlder && <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />} Show earlier messages
                    </button>
                </div>
            )}
            {messages.length === 0 ? (
                <p className="text-sm text-gray-500 dark:text-gray-400 text-center py-6">{emptyText}</p>
            ) : (
                <ol className="space-y-4">
                    {messages.map(m => <MessageBubble key={m.id} m={m} viewer={viewer} pathFor={pathFor} />)}
                </ol>
            )}
        </section>
    );
}

function MessageBubble({ m, viewer, pathFor }: { m: TicketMessage; viewer: 'user' | 'staff'; pathFor: (id: string) => string }) {
    const internal = m.type === 'INTERNAL_NOTE';
    const staff = m.senderKind === 'staff';
    // The person reading sees their side on the right.
    const right = viewer === 'user' ? !staff : staff;
    const bubble = internal
        ? 'bg-amber-50 border border-amber-200 text-amber-950 dark:bg-amber-900/20 dark:border-amber-800/60 dark:text-amber-100'
        : right
            ? 'bg-blue-600 text-white'
            : 'bg-white border border-gray-200 text-gray-900 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-100';
    return (
        <li className={`flex ${right ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[92%] sm:max-w-[78%] ${right ? 'items-end' : 'items-start'} flex flex-col`}>
                <div className={`flex items-center gap-1.5 text-xs mb-1 ${right ? 'flex-row-reverse' : ''} text-gray-500 dark:text-gray-400`}>
                    {staff && !internal && <Headset className="w-3.5 h-3.5" aria-hidden="true" />}
                    {internal && <Lock className="w-3.5 h-3.5 text-amber-600" aria-hidden="true" />}
                    <span className="font-semibold text-gray-700 dark:text-gray-300">{m.isMine ? 'You' : m.senderName}</span>
                    {internal && <span className="font-semibold text-amber-700 dark:text-amber-400">Internal note</span>}
                    <time dateTime={m.createdAt}>{fmtDateTime(m.createdAt)}</time>
                </div>
                <div className={`rounded-2xl px-4 py-2.5 ${bubble}`}>
                    {m.body && <p className="text-sm whitespace-pre-wrap break-words">{m.body}</p>}
                    <AttachmentList attachments={m.attachments} pathFor={pathFor} tone={right && !internal ? 'onBlue' : 'default'} />
                </div>
            </div>
        </li>
    );
}

export interface ComposerSubmit {
    message: string;
    files: File[];
    clientRequestId: string;
    type: 'PUBLIC_REPLY' | 'INTERNAL_NOTE';
    requestInfo: boolean;
}

/**
 * Message box with attachments and upload progress. The staff version adds
 * Reply / Internal note tabs and "ask the user for more information".
 */
export function Composer({ mode, onSubmit, disabledReason }: {
    mode: 'user' | 'staff';
    onSubmit: (v: ComposerSubmit, onProgress: (p: number) => void) => Promise<void>;
    disabledReason?: string | null;
}) {
    const [message, setMessage] = useState('');
    const [files, setFiles] = useState<File[]>([]);
    const [type, setType] = useState<'PUBLIC_REPLY' | 'INTERNAL_NOTE'>('PUBLIC_REPLY');
    const [requestInfo, setRequestInfo] = useState(false);
    const [progress, setProgress] = useState<number | null>(null);
    const [busy, setBusy] = useState(false);
    // One id per draft: a retry after a network error can't post twice.
    const requestId = useRef(newRequestId());

    const internal = type === 'INTERNAL_NOTE';
    const canSend = !busy && (message.trim().length > 0 || files.length > 0) && message.length <= 5000;

    const submit = async (e?: React.FormEvent) => {
        e?.preventDefault();
        if (!canSend) return;
        setBusy(true);
        setProgress(files.length ? 0 : null);
        try {
            await onSubmit({ message: message.trim(), files, clientRequestId: requestId.current, type, requestInfo: !internal && requestInfo }, p => setProgress(p));
            setMessage('');
            setFiles([]);
            setRequestInfo(false);
            requestId.current = newRequestId();
        } finally {
            setBusy(false);
            setProgress(null);
        }
    };

    if (disabledReason && !(mode === 'staff' && internal)) {
        return (
            <div className="rounded-xl border border-dashed border-gray-300 dark:border-gray-700 p-4 text-sm text-gray-600 dark:text-gray-400 flex items-start gap-2">
                <ShieldAlert className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
                <div className="flex-1">
                    {disabledReason}
                    {mode === 'staff' && <button type="button" onClick={() => setType('INTERNAL_NOTE')} className="ml-2 text-blue-600 hover:underline">Add an internal note</button>}
                </div>
            </div>
        );
    }

    return (
        <form onSubmit={submit} className={`rounded-2xl border p-3 sm:p-4 ${internal ? 'border-amber-300 bg-amber-50/60 dark:border-amber-800/60 dark:bg-amber-900/10' : 'border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900'}`}>
            {mode === 'staff' && (
                <div role="tablist" aria-label="Message type" className="flex gap-1 mb-3">
                    {([['PUBLIC_REPLY', 'Reply to user'], ['INTERNAL_NOTE', 'Internal note']] as const).map(([v, label]) => (
                        <button key={v} type="button" role="tab" aria-selected={type === v} onClick={() => setType(v)}
                            className={`px-3 py-1.5 rounded-lg text-sm font-semibold transition-colors ${type === v ? (v === 'INTERNAL_NOTE' ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300' : 'bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300') : 'text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800'}`}>
                            {v === 'INTERNAL_NOTE' && <Lock className="inline w-3.5 h-3.5 mr-1 -mt-0.5" aria-hidden="true" />}{label}
                        </button>
                    ))}
                </div>
            )}
            <label htmlFor="ticket-message" className="sr-only">{internal ? 'Internal note' : 'Message'}</label>
            <textarea
                id="ticket-message"
                value={message}
                onChange={e => setMessage(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) submit(); }}
                rows={4}
                maxLength={5000}
                disabled={busy}
                placeholder={internal ? 'Visible to admins and support staff only' : mode === 'user' ? 'Add details or answer our questions…' : 'Write a reply to the user…'}
                className={`${inputCls} resize-y min-h-[96px]`}
            />
            {internal && <p className="mt-1 text-xs text-amber-700 dark:text-amber-400">The user will never see this note.</p>}
            <div className="mt-3 flex flex-col sm:flex-row sm:items-start gap-3">
                <div className="flex-1 min-w-0">
                    <AttachmentPicker files={files} onChange={setFiles} disabled={busy} compact={mode === 'staff'} />
                </div>
                <div className="flex items-center gap-3 sm:justify-end">
                    {mode === 'staff' && !internal && (
                        <label className="inline-flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300 cursor-pointer select-none">
                            <input type="checkbox" checked={requestInfo} onChange={e => setRequestInfo(e.target.checked)} className="rounded border-gray-300 text-blue-600 focus:ring-blue-500" />
                            Ask for more information
                        </label>
                    )}
                    <button type="submit" disabled={!canSend} className={`${primaryBtn} ${internal ? '!bg-amber-600 hover:!bg-amber-700' : ''}`}>
                        {busy ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> : <Send className="w-4 h-4" aria-hidden="true" />}
                        {internal ? 'Add note' : 'Send'}
                    </button>
                </div>
            </div>
            <UploadProgressBar percent={progress} />
            <p className="mt-2 text-[11px] text-gray-400 hidden sm:block">Ctrl + Enter to send · {message.length}/5000</p>
        </form>
    );
}
