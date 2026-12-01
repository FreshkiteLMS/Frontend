"use client";

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { Loader2, Search, UserPlus, Users } from 'lucide-react';
import { supportDeskApi, apiErrorMessage } from '@/services/api/support.api';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Modal } from '@/components/ui/modal';
import type { SupportCandidate, SupportTeamMember } from '@/types/support';
import { cardCls, fmtRelative, inputCls, primaryBtn, secondaryBtn } from '../shared';

/**
 * Support team management (administrators only — the API refuses anyone else).
 * Members are existing accounts; nobody gets a second account.
 */
export function TeamTab({ onViewTickets }: { onViewTickets: (userId: string) => void }) {
    const [rows, setRows] = useState<SupportTeamMember[] | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [adding, setAdding] = useState(false);
    const [confirm, setConfirm] = useState<{ kind: 'deactivate' | 'remove'; m: SupportTeamMember } | null>(null);
    const [busy, setBusy] = useState(false);

    const load = useCallback(async () => {
        try { setRows((await supportDeskApi.team()).rows); setError(null); } catch (e) { setError(apiErrorMessage(e, 'Could not load the support team')); }
    }, []);
    useEffect(() => { load(); }, [load]);

    const act = async () => {
        if (!confirm) return;
        setBusy(true);
        try {
            if (confirm.kind === 'remove') {
                const r = await supportDeskApi.removeMember(confirm.m.userId);
                toast.success(r.ticketsReleased ? `Removed. ${r.ticketsReleased} open ticket(s) returned to the unassigned queue.` : 'Removed from the support team');
            } else {
                const r = await supportDeskApi.setMemberActive(confirm.m.userId, false);
                toast.success(r.openTickets ? `Support access paused. Reassign their ${r.openTickets} open ticket(s).` : 'Support access paused');
            }
            setConfirm(null);
            await load();
        } catch (e) {
            toast.error(apiErrorMessage(e, 'That did not work'));
        } finally {
            setBusy(false);
        }
    };

    const activate = async (m: SupportTeamMember) => {
        try { await supportDeskApi.setMemberActive(m.userId, true); toast.success(`${m.name} can handle tickets again`); await load(); } catch (e) { toast.error(apiErrorMessage(e, 'Could not activate')); }
    };

    return (
        <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-sm text-gray-600 dark:text-gray-400 max-w-2xl">
                    Support mentors handle only the tickets assigned to them. They get no admin rights. To let a mentor see and assign every ticket, give them “Manage all support tickets” in <Link href="/admin/mentors" className="text-blue-600 hover:underline">Mentors</Link>.
                </p>
                <button type="button" onClick={() => setAdding(true)} className={primaryBtn}><UserPlus className="w-4 h-4" aria-hidden="true" /> Add support mentor</button>
            </div>

            {error ? <p className="text-red-600" role="alert">{error}</p> : !rows ? (
                <div className="space-y-2" role="status" aria-label="Loading">{[0, 1].map(i => <div key={i} className="h-16 bg-gray-100 dark:bg-gray-800/60 rounded-xl animate-pulse" />)}</div>
            ) : rows.length === 0 ? (
                <div className="p-12 text-center border border-dashed border-gray-200 dark:border-gray-800 rounded-2xl">
                    <Users className="w-10 h-10 text-gray-300 dark:text-gray-700 mx-auto mb-3" aria-hidden="true" />
                    <p className="font-medium text-gray-700 dark:text-gray-300">No support mentors yet</p>
                    <p className="text-sm text-gray-500 mt-1">Administrators can handle tickets themselves, or add existing users here.</p>
                </div>
            ) : (
                <div className={`${cardCls} overflow-hidden`}>
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="bg-gray-50 dark:bg-gray-800/50 border-b border-gray-100 dark:border-gray-800">
                                <tr>{['Member', 'Status', 'Open', 'Waiting', 'Resolved', 'Last 30 days', 'Last activity'].map(h => <th key={h} scope="col" className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider whitespace-nowrap">{h}</th>)}<th className="px-4 py-3"><span className="sr-only">Actions</span></th></tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                                {rows.map(m => {
                                    const active = m.supportStatus === 'active' && m.mentorStatus === 'active';
                                    return (
                                        <tr key={m.userId}>
                                            <td className="px-4 py-3">
                                                <p className="font-medium text-gray-900 dark:text-white">{m.name}</p>
                                                <p className="text-xs text-gray-500">{m.email} · <span className="font-mono">{m.mentorCode}</span>{m.canManageAll && ' · manages all tickets'}</p>
                                            </td>
                                            <td className="px-4 py-3">
                                                <span className={`inline-flex text-[11px] font-semibold px-2 py-0.5 rounded-full ring-1 ring-inset ${active ? 'bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-900/30 dark:text-emerald-300' : 'bg-gray-100 text-gray-600 ring-gray-500/20 dark:bg-gray-800 dark:text-gray-400'}`}>
                                                    {m.mentorStatus !== 'active' ? 'Mentor account inactive' : active ? 'Active' : 'Paused'}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3">{m.stats.open}</td>
                                            <td className="px-4 py-3">{m.stats.waitingForUser}</td>
                                            <td className="px-4 py-3">{m.stats.resolved}</td>
                                            <td className="px-4 py-3">{m.stats.resolvedLast30Days}</td>
                                            <td className="px-4 py-3 text-gray-500 whitespace-nowrap">{fmtRelative(m.lastActivityAt)}</td>
                                            <td className="px-4 py-3 whitespace-nowrap text-right space-x-2">
                                                <button type="button" onClick={() => onViewTickets(m.userId)} className="text-xs text-blue-600 hover:underline">Tickets</button>
                                                {m.supportStatus === 'active'
                                                    ? <button type="button" onClick={() => setConfirm({ kind: 'deactivate', m })} className="text-xs text-gray-600 dark:text-gray-300 hover:underline">Pause</button>
                                                    : <button type="button" onClick={() => activate(m)} className="text-xs text-emerald-600 hover:underline">Activate</button>}
                                                <button type="button" onClick={() => setConfirm({ kind: 'remove', m })} className="text-xs text-red-600 hover:underline">Remove</button>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            <AddMemberDialog open={adding} onClose={() => setAdding(false)} onAdded={() => { setAdding(false); load(); }} />
            <ConfirmDialog
                open={!!confirm}
                busy={busy}
                title={confirm?.kind === 'remove' ? `Remove ${confirm.m.name} from the support team?` : `Pause support access for ${confirm?.m.name}?`}
                message={confirm?.kind === 'remove'
                    ? <>Their {confirm.m.stats.open} open ticket(s) go back to the unassigned queue. Their mentor account and other mentor access stay as they are.</>
                    : <>They lose access to support tickets at once and can’t be assigned new ones. Their {confirm?.m.stats.open ?? 0} open ticket(s) stay assigned until you reassign them.</>}
                confirmLabel={confirm?.kind === 'remove' ? 'Remove' : 'Pause access'}
                onConfirm={act}
                onCancel={() => setConfirm(null)}
            />
        </div>
    );
}

function AddMemberDialog({ open, onClose, onAdded }: { open: boolean; onClose: () => void; onAdded: () => void }) {
    const [q, setQ] = useState('');
    const [results, setResults] = useState<SupportCandidate[]>([]);
    const [searching, setSearching] = useState(false);
    const [pick, setPick] = useState<SupportCandidate | null>(null);
    const [saving, setSaving] = useState(false);

    useEffect(() => { if (!open) { setQ(''); setResults([]); setPick(null); } }, [open]);
    useEffect(() => {
        if (q.trim().length < 2) { setResults([]); return; }
        const id = setTimeout(async () => {
            setSearching(true);
            try { setResults(await supportDeskApi.candidates(q.trim())); } catch { setResults([]); } finally { setSearching(false); }
        }, 300);
        return () => clearTimeout(id);
    }, [q]);

    const save = async () => {
        if (!pick) return;
        setSaving(true);
        try {
            const r = await supportDeskApi.addMember(pick.userId);
            toast.success(r.convertedFrom ? `${pick.name} is now a support mentor (converted from ${r.convertedFrom}).` : `${pick.name} added to the support team`);
            onAdded();
        } catch (e) {
            toast.error(apiErrorMessage(e, 'Could not add this person'));
        } finally {
            setSaving(false);
        }
    };

    return (
        <Modal open={open} onClose={() => !saving && onClose()} title="Add a support mentor" description="Choose an existing account. Mentors keep their current access and gain support tickets."
            footer={
                <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
                    <button type="button" onClick={onClose} disabled={saving} className={secondaryBtn}>Cancel</button>
                    <button type="button" onClick={save} disabled={!pick || saving} className={primaryBtn}>{saving && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />} Add to support team</button>
                </div>
            }>
            <div className="relative">
                <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                <input value={q} onChange={e => { setQ(e.target.value); setPick(null); }} placeholder="Search by name, email or student ID" aria-label="Search users" className={`${inputCls} pl-9`} />
            </div>
            <div className="mt-3 min-h-[8rem]" aria-live="polite">
                {searching ? <p className="text-sm text-gray-500 flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> Searching…</p>
                    : q.trim().length >= 2 && results.length === 0 ? <p className="text-sm text-gray-500">No matching users (administrators and existing members are not listed).</p>
                        : (
                            <ul className="space-y-1" role="listbox" aria-label="Matching users">
                                {results.map(c => (
                                    <li key={c.userId}>
                                        <button type="button" role="option" aria-selected={pick?.userId === c.userId} onClick={() => setPick(c)}
                                            className={`w-full text-left px-3 py-2 rounded-lg border ${pick?.userId === c.userId ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20' : 'border-transparent hover:bg-gray-50 dark:hover:bg-gray-800'}`}>
                                            <p className="text-sm font-medium text-gray-900 dark:text-white">{c.name} <span className="text-xs font-normal text-gray-500">· {c.role}</span></p>
                                            <p className="text-xs text-gray-500">{c.email}{c.studentCode ? ` · ${c.studentCode}` : ''}</p>
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        )}
            </div>
            {pick?.convertsAccount && (
                <p className="mt-3 rounded-lg bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/50 px-3 py-2 text-xs text-amber-900 dark:text-amber-200">
                    {pick.name} is a {pick.role}. Their account becomes a mentor account with no batch permissions (they sign in again). Their previous role is restored if mentor access is later removed in Mentors.
                </p>
            )}
        </Modal>
    );
}
