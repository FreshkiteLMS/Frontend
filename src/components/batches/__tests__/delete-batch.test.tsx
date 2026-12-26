import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';

const api = vi.hoisted(() => ({ deletionPlan: vi.fn(), delete: vi.fn(), deletion: vi.fn(), unfinishedDeletions: vi.fn() }));
const toast = vi.hoisted(() => Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }));
vi.mock('@/services/api/batch-admin.api', () => ({ batchAdminService: api }));
vi.mock('react-hot-toast', () => ({ default: toast }));

import { DeleteBatchDialog, UnfinishedDeletions } from '../delete-batch';

const batch = { id: 'b1', name: 'Java 01' };
const plan = { batch, students: 3, courses: 2, groups: 1, messages: 12, sharedGroupsKept: 1, meetings: 0, blockedBy: null };
const job = (over = {}) => ({ id: 'j', batchId: 'b1', batchName: 'Java 01', status: 'completed', step: { key: 'chat', number: 3, of: 6 }, accessRevoked: true, counts: {}, error: null, willRetry: true, ...over });
const failure = (code: string) => ({ response: { status: 503, data: { error: { code, message: 'server says' } } } });

const submit = () => screen.getByRole('button', { name: /Delete batch|Retry now/ }) as HTMLButtonElement;
const confirmAndDelete = async () => {
    await screen.findByText('Permanently removed');
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Java 01' } });
    fireEvent.click(submit());
};

beforeEach(() => {
    Object.values(api).forEach(f => f.mockReset());
    toast.success.mockReset();
    api.deletionPlan.mockResolvedValue(plan);
});
afterEach(() => { cleanup(); vi.useRealTimers(); });

describe('DeleteBatchDialog', () => {
    it('explains what goes and what stays, and needs the batch name', async () => {
        render(<DeleteBatchDialog batch={batch} onClose={vi.fn()} />);
        expect(await screen.findByText(/3 student memberships/)).toBeTruthy();
        expect(screen.getByText(/1 batch group with 12 messages/)).toBeTruthy();
        expect(screen.getByText(/Courses students bought/)).toBeTruthy();
        expect(screen.getByText(/1 group shared with students outside/)).toBeTruthy();
        expect(submit().disabled).toBe(true);
        fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Java' } });
        expect(submit().disabled).toBe(true);
        fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Java 01' } });
        expect(submit().disabled).toBe(false);
        expect(api.delete).not.toHaveBeenCalled();
    });

    it('sends one request for repeated clicks and reports success only when it is done', async () => {
        let finish!: (v: unknown) => void;
        api.delete.mockReturnValue(new Promise(r => { finish = r; }));
        const onClose = vi.fn();
        render(<DeleteBatchDialog batch={batch} onClose={onClose} />);
        await confirmAndDelete();
        const button = screen.getByRole('button', { name: 'Deleting…' }) as HTMLButtonElement;
        expect(button.disabled).toBe(true);
        fireEvent.click(button);
        expect(api.delete).toHaveBeenCalledTimes(1);
        expect(toast.success).not.toHaveBeenCalled();
        finish(job());
        await waitFor(() => expect(onClose).toHaveBeenCalledWith(true));
        expect(toast.success).toHaveBeenCalled();
    });

    it('follows a long deletion until it completes', async () => {
        vi.useFakeTimers({ shouldAdvanceTime: true });
        api.delete.mockResolvedValue(job({ status: 'running' }));
        api.deletion.mockResolvedValueOnce(job({ status: 'running', step: { key: 'files', number: 5, of: 6 } })).mockResolvedValueOnce(job());
        const onClose = vi.fn();
        render(<DeleteBatchDialog batch={batch} onClose={onClose} />);
        await confirmAndDelete();
        expect(await screen.findByText(/Step 3 of 6/)).toBeTruthy();
        await act(() => vi.advanceTimersByTimeAsync(2100));
        expect(screen.getByText(/Step 5 of 6/)).toBeTruthy();
        expect(onClose).not.toHaveBeenCalled();
        await act(() => vi.advanceTimersByTimeAsync(2100));
        expect(onClose).toHaveBeenCalledWith(true);
    });

    it('says so when some data is left, and can retry', async () => {
        api.delete.mockRejectedValueOnce(failure('BATCH_DELETE_INCOMPLETE')).mockResolvedValueOnce(job());
        api.deletion.mockResolvedValue(job({ status: 'failed' }));
        const onClose = vi.fn();
        render(<DeleteBatchDialog batch={batch} onClose={onClose} />);
        await confirmAndDelete();
        expect(await screen.findByText(/could not be removed yet/)).toBeTruthy();
        expect(toast.success).not.toHaveBeenCalled();
        fireEvent.click(submit());
        await waitFor(() => expect(onClose).toHaveBeenCalledWith(true));
    });

    it('says nothing changed when the deletion was rolled back', async () => {
        api.delete.mockRejectedValue(failure('BATCH_DELETE_FAILED'));
        api.deletion.mockResolvedValue(job({ status: 'aborted', accessRevoked: false }));
        const onClose = vi.fn();
        render(<DeleteBatchDialog batch={batch} onClose={onClose} />);
        await confirmAndDelete();
        expect((await screen.findByRole('alert')).textContent).toMatch(/nothing was changed/);
        fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
        expect(onClose).toHaveBeenCalledWith(false);
    });

    it('blocks deletion while certificates are generated', async () => {
        api.deletionPlan.mockResolvedValue({ ...plan, blockedBy: 'certificates' });
        render(<DeleteBatchDialog batch={batch} onClose={vi.fn()} />);
        expect(await screen.findByText(/Certificates are being generated/)).toBeTruthy();
        expect(submit().disabled).toBe(true);
    });
});

describe('UnfinishedDeletions', () => {
    it('lists stuck deletions and opens them for a retry', async () => {
        api.unfinishedDeletions.mockResolvedValue([job({ status: 'failed', willRetry: false })]);
        render(<UnfinishedDeletions onChange={vi.fn()} />);
        fireEvent.click(await screen.findByRole('button', { name: 'Review and retry' }));
        expect(await screen.findByText(/Automatic retries have stopped/)).toBeTruthy();
        expect(api.deletionPlan).not.toHaveBeenCalled();
        expect(submit().disabled).toBe(false);
    });
    it('shows nothing when there are none', async () => {
        api.unfinishedDeletions.mockResolvedValue([]);
        const { container } = render(<UnfinishedDeletions onChange={vi.fn()} />);
        await waitFor(() => expect(api.unfinishedDeletions).toHaveBeenCalled());
        expect(container.textContent).toBe('');
    });
});
