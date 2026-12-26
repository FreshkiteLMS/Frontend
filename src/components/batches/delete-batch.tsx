"use client";

import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, Loader2, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { btnSecondary, inputCls, useAsync } from '@/components/admin/insights/ui';
import { Modal } from '@/components/ui/modal';
import { batchAdminService } from '@/services/api/batch-admin.api';
import { apiErrorCode, apiErrorMessage } from '@/services/api/structured-course.api';
import type { BatchDeletion, BatchDeletionPlan } from '@/types/batch-deletion';

const POLL_MS = 2000;
const STEP_LABEL: Record<string, string> = {
    access: 'Ending memberships and batch course access',
    verify_access: 'Checking each student’s remaining access',
    chat: 'Removing batch groups and messages',
    records: 'Removing announcements and notifications',
    files: 'Removing shared files',
    verify: 'Checking that nothing is left',
};

const count = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString('en-IN')} ${n === 1 ? one : many}`;
const btnDanger = 'inline-flex items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50';

function PlanSummary({ plan }: { plan: BatchDeletionPlan }) {
    const removed = [
        `${count(plan.students, 'student membership')} (the student accounts stay)`,
        plan.courses > 0 && `Access to ${count(plan.courses, 'course')} that students have only through this batch`,
        plan.groups > 0 && `${count(plan.groups, 'batch group')} with ${count(plan.messages, 'message')} and their files`,
        plan.meetings > 0 && count(plan.meetings, 'meeting'),
        'Its invitation link, join requests and announcements',
    ].filter(Boolean) as string[];
    const kept = [
        'Courses students bought or can open through a bundle, subscription, admin grant or another batch',
        'Learning progress, submissions, attendance and certificates',
        plan.sharedGroupsKept > 0 && `${count(plan.sharedGroupsKept, 'group')} shared with students outside this batch`,
    ].filter(Boolean) as string[];
    return (
        <div className="space-y-4">
            <div>
                <h3 className="font-semibold text-gray-900 dark:text-white">Permanently removed</h3>
                <ul className="mt-1.5 list-disc space-y-1 pl-5">{removed.map(r => <li key={r}>{r}</li>)}</ul>
            </div>
            <div>
                <h3 className="font-semibold text-gray-900 dark:text-white">Kept</h3>
                <ul className="mt-1.5 list-disc space-y-1 pl-5">{kept.map(k => <li key={k}>{k}</li>)}</ul>
            </div>
        </div>
    );
}

/**
 * Confirms and runs a batch deletion, and stays open until the server reports
 * the outcome. `job` opens it on a deletion that already started. `onClose`
 * says whether the batch is gone, so the caller can refresh or leave the page.
 */
export function DeleteBatchDialog({ batch, job: initialJob = null, onClose }: {
    batch: { id: string; name: string };
    job?: BatchDeletion | null;
    onClose: (gone: boolean) => void;
}) {
    const [job, setJob] = useState<BatchDeletion | null>(initialJob);
    const [typed, setTyped] = useState('');
    const [sending, setSending] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const inFlight = useRef(false);
    const plan = useAsync(() => batchAdminService.deletionPlan(batch.id), `delete-plan:${batch.id}`, !initialJob);

    const running = job?.status === 'running';
    const gone = !!job?.accessRevoked;
    const blocked = plan.data?.blockedBy === 'certificates';

    const settle = useCallback((next: BatchDeletion) => {
        if (next.status === 'completed') {
            toast.success(`${batch.name} was deleted`);
            onClose(true);
            return;
        }
        setJob(next);
        setError(next.status === 'aborted' ? 'The batch was not deleted and nothing was changed. Please try again.' : null);
    }, [batch.name, onClose]);

    const settleRef = useRef(settle);
    useEffect(() => { settleRef.current = settle; }, [settle]);
    useEffect(() => {
        if (!running) return;
        let live = true;
        let timer: ReturnType<typeof setTimeout>;
        const poll = async () => {
            const next = await batchAdminService.deletion(batch.id).catch(() => null);
            if (!live) return;
            if (next && next.status !== 'running') { settleRef.current(next); return; }
            if (next) setJob(next);
            timer = setTimeout(poll, POLL_MS);
        };
        timer = setTimeout(poll, POLL_MS);
        return () => { live = false; clearTimeout(timer); };
    }, [running, batch.id]);

    const started = !!job && job.status !== 'aborted';
    const run = async () => {
        if (inFlight.current) return;
        inFlight.current = true;
        setSending(true);
        setError(null);
        try {
            settle(await batchAdminService.delete(batch.id));
        } catch (err) {
            const code = apiErrorCode(err);
            // An interrupted deletion, or no answer at all: ask the server where it stands.
            const now = code === 'CERTIFICATES_RUNNING' ? null : await batchAdminService.deletion(batch.id).catch(() => null);
            if (now) {
                settle(now);
                if (now.status === 'failed' && started) setError('It didn’t finish this time either. Please try again in a few minutes.');
            }
            else setError(apiErrorMessage(err, 'The batch was not deleted. Please try again.'));
        } finally {
            inFlight.current = false;
            setSending(false);
        }
    };

    const canDelete = started || (!!plan.data && !blocked && typed.trim() === batch.name.trim());

    return (
        <Modal
            open
            onClose={() => { if (!sending) onClose(gone); }}
            closeOnBackdrop={!sending && !running}
            title={running ? `Deleting ${batch.name}` : started ? `${batch.name} is only partly removed` : `Delete ${batch.name}?`}
            icon={<span className="flex h-9 w-9 items-center justify-center rounded-full bg-red-50 text-red-600 dark:bg-red-900/30 dark:text-red-400"><Trash2 className="h-4.5 w-4.5" aria-hidden="true" /></span>}
            footer={
                <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                    <button type="button" disabled={sending} onClick={() => onClose(gone)} className={`${btnSecondary} justify-center px-4`}>{running ? 'Continue in background' : started ? 'Close' : 'Cancel'}</button>
                    {!running && (
                        <button type="button" onClick={run} disabled={sending || !canDelete} className={btnDanger}>
                            {sending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                            {sending ? 'Deleting…' : started ? 'Retry now' : 'Delete batch'}
                        </button>
                    )}
                </div>
            }
        >
            <div className="space-y-4 text-sm leading-relaxed text-gray-600 dark:text-gray-300">
                {running ? (
                    <div role="status">
                        <p className="flex items-center gap-2 font-medium text-gray-900 dark:text-white"><Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> {STEP_LABEL[job.step.key] ?? 'Working'}</p>
                        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-700">
                            <div className="h-full rounded-full bg-blue-600 transition-all" style={{ width: `${Math.max(5, Math.round(((job.step.number - 1) / job.step.of) * 100))}%` }} />
                        </div>
                        <p className="mt-2">Step {job.step.number} of {job.step.of}. You can leave this page; the deletion continues on the server.</p>
                    </div>
                ) : started ? (
                    <p>The batch is gone and the course access it gave has ended, but some of its messages, files or records could not be removed yet. {job.willRetry ? 'The server retries this by itself. You can also retry now.' : 'Automatic retries have stopped, so please retry it here.'}</p>
                ) : plan.error ? (
                    <p>We couldn’t check what this batch contains. <button type="button" onClick={plan.reload} className="font-semibold text-blue-600 hover:underline dark:text-blue-400">Try again</button></p>
                ) : !plan.data ? (
                    <p role="status" className="flex items-center gap-2"><Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Checking what this batch contains…</p>
                ) : (
                    <>
                        <PlanSummary plan={plan.data} />
                        {blocked ? (
                            <p className="rounded-lg bg-amber-50 p-3 text-amber-900 dark:bg-amber-900/20 dark:text-amber-200">Certificates are being generated for this batch. Delete it once they are finished.</p>
                        ) : (
                            <label className="block">
                                This can’t be undone. Type <strong className="text-gray-900 dark:text-white">{batch.name}</strong> to confirm.
                                <input className={`${inputCls} mt-2 w-full`} value={typed} onChange={e => setTyped(e.target.value)} disabled={sending} autoComplete="off" spellCheck={false} />
                            </label>
                        )}
                        {sending && <p role="status">Deleting the batch. This can take a few seconds.</p>}
                    </>
                )}
                {error && <p role="alert" className="flex items-start gap-2 rounded-lg bg-red-50 p-3 text-red-800 dark:bg-red-900/20 dark:text-red-200"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />{error}</p>}
            </div>
        </Modal>
    );
}

/** Deletions still running, or stopped before everything was removed. Shows nothing when there are none. */
export function UnfinishedDeletions({ onChange }: { onChange: () => void }) {
    const list = useAsync(() => batchAdminService.unfinishedDeletions(), 'unfinished-deletions');
    const [open, setOpen] = useState<BatchDeletion | null>(null);
    if (!list.data?.length && !open) return null;
    return (
        <>
            {!!list.data?.length && (
                <section aria-label="Unfinished batch deletions" className="mb-4 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-900/20 dark:text-amber-100">
                    <ul className="space-y-2">
                        {list.data.map(d => (
                            <li key={d.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                                <span>{d.status === 'running' ? <><strong>{d.batchName}</strong> is being deleted.</> : <><strong>{d.batchName}</strong> was deleted, but some of its data is still there.</>}</span>
                                <button type="button" onClick={() => setOpen(d)} className="font-semibold underline underline-offset-2">{d.status === 'running' ? 'View progress' : 'Review and retry'}</button>
                            </li>
                        ))}
                    </ul>
                </section>
            )}
            {open && <DeleteBatchDialog batch={{ id: open.batchId, name: open.batchName }} job={open} onClose={() => { setOpen(null); list.reload(); onChange(); }} />}
        </>
    );
}
