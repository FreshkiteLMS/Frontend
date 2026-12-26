/** What deleting a batch would remove (GET /batches/:id/deletion-plan). */
export interface BatchDeletionPlan {
    batch: { id: string; name: string };
    students: number;
    /** Courses members can open through this batch. */
    courses: number;
    groups: number;
    messages: number;
    sharedGroupsKept: number;
    meetings: number;
    blockedBy: 'certificates' | null;
}

/** Progress or outcome of a deletion. */
export interface BatchDeletion {
    id: string;
    batchId: string;
    batchName: string;
    /** `aborted`: nothing was changed. `failed`: the batch and its access are gone, some data remains. */
    status: 'running' | 'completed' | 'failed' | 'aborted';
    step: { key: string; number: number; of: number };
    accessRevoked: boolean;
    counts: Record<string, number>;
    error: string | null;
    willRetry: boolean;
}
