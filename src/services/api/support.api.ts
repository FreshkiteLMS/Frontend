import api from './axios';
import type {
    Assignee, MyTicketList, StaffTicketDetail, StaffTicketList, SupportAnalytics, SupportCandidate, SupportOverview, SupportStats,
    SupportTeamMember, TicketAttachment, TicketMessage, TicketPriority, TicketStatus, UserTicketDetail, UserTicket,
} from '@/types/support';

export { apiErrorMessage, apiErrorCode } from './structured-course.api';

type Params = Record<string, string | number | undefined | null>;
const clean = (p: Params) => Object.fromEntries(Object.entries(p).filter(([, v]) => v !== undefined && v !== null && v !== ''));
const data = <T>(p: Promise<{ data: { data: T } }>) => p.then(r => r.data.data);
const enc = encodeURIComponent;

export type UploadProgress = (percent: number) => void;

function form(fields: Record<string, string | boolean | undefined | null>, files: File[]): FormData {
    const fd = new FormData();
    for (const [k, v] of Object.entries(fields)) if (v !== undefined && v !== null && v !== '') fd.append(k, String(v));
    for (const f of files) fd.append('files', f, f.name);
    return fd;
}

// Let the browser set the multipart boundary (the shared client defaults to JSON).
const multipart = (onProgress?: UploadProgress) => ({
    headers: { 'Content-Type': undefined as unknown as string },
    onUploadProgress: (e: { loaded: number; total?: number }) => {
        if (onProgress && e.total) onProgress(Math.min(100, Math.round((e.loaded / e.total) * 100)));
    },
});

export interface NewTicketInput {
    subject: string;
    category: string;
    description: string;
    priority?: TicketPriority;
    currentPage?: string;
    clientRequestId: string;
}

/** The signed-in user's own tickets. */
export const supportApi = {
    list: (q: { status?: string; q?: string; page?: number; limit?: number }) => data<MyTicketList>(api.get('/support/tickets', { params: clean(q) })),
    create: (input: NewTicketInput, files: File[], onProgress?: UploadProgress) =>
        data<UserTicket>(api.post('/support/tickets', form({ ...input }, files), multipart(onProgress))),
    get: (id: string) => data<UserTicketDetail>(api.get(`/support/tickets/${enc(id)}`)),
    olderMessages: (id: string, before: string) => data<{ messages: TicketMessage[]; hasMore: boolean }>(api.get(`/support/tickets/${enc(id)}/messages`, { params: { before } })),
    reply: (id: string, body: { message: string; clientRequestId: string }, files: File[], onProgress?: UploadProgress) =>
        data<{ message: TicketMessage; status: TicketStatus }>(api.post(`/support/tickets/${enc(id)}/messages`, form(body, files), multipart(onProgress))),
    addAttachments: (id: string, files: File[], onProgress?: UploadProgress) =>
        data<{ attachments: TicketAttachment[] }>(api.post(`/support/tickets/${enc(id)}/attachments`, form({}, files), multipart(onProgress))),
    reopen: (id: string, reason: string) => data<UserTicketDetail>(api.post(`/support/tickets/${enc(id)}/reopen`, { reason })),
    attachmentUrl: (ticketId: string, attachmentId: string) => `/support/tickets/${enc(ticketId)}/attachments/${enc(attachmentId)}`,
};

/** The support desk (admins, support managers, support mentors — scoped by the API). */
export const supportDeskApi = {
    overview: () => data<SupportOverview>(api.get('/admin/support/overview')),
    myQueue: (q: Params) => data<StaffTicketList & { stats: SupportStats }>(api.get('/support/assigned-tickets', { params: clean(q) })),
    list: (q: Params) => data<StaffTicketList>(api.get('/admin/support/tickets', { params: clean(q) })),
    get: (id: string) => data<StaffTicketDetail>(api.get(`/admin/support/tickets/${enc(id)}`)),
    olderMessages: (id: string, before: string) => data<{ messages: TicketMessage[]; hasMore: boolean }>(api.get(`/admin/support/tickets/${enc(id)}/messages`, { params: { before } })),
    reply: (id: string, body: { message: string; type: 'PUBLIC_REPLY' | 'INTERNAL_NOTE'; requestInfo?: boolean; clientRequestId: string }, files: File[], onProgress?: UploadProgress) =>
        data<{ message: TicketMessage; status: TicketStatus }>(api.post(`/admin/support/tickets/${enc(id)}/messages`, form(body, files), multipart(onProgress))),
    setStatus: (id: string, status: TicketStatus, comment?: string) => data<StaffTicketDetail>(api.patch(`/admin/support/tickets/${enc(id)}/status`, { status, comment })),
    assign: (id: string, assigneeId: string | null, comment?: string) => data<StaffTicketDetail>(api.patch(`/admin/support/tickets/${enc(id)}/assign`, { assigneeId, comment })),
    setPriority: (id: string, priority: TicketPriority) => data<StaffTicketDetail>(api.patch(`/admin/support/tickets/${enc(id)}/priority`, { priority })),
    assignees: () => data<Assignee[]>(api.get('/admin/support/assignees')),
    analytics: (q: { from?: string; to?: string }) => data<SupportAnalytics>(api.get('/admin/support/analytics', { params: clean(q) })),
    attachmentUrl: (ticketId: string, attachmentId: string) => `/admin/support/tickets/${enc(ticketId)}/attachments/${enc(attachmentId)}`,
    team: () => data<{ rows: SupportTeamMember[]; stats: { total: number; active: number } }>(api.get('/admin/support/team')),
    candidates: (q: string) => data<SupportCandidate[]>(api.get('/admin/support/team/candidates', { params: { q } })),
    addMember: (userId: string) => data<{ member: SupportTeamMember; convertedFrom: string | null }>(api.post('/admin/support/team', { userId })),
    setMemberActive: (userId: string, active: boolean) => data<{ member: SupportTeamMember; openTickets: number }>(api.patch(`/admin/support/team/${enc(userId)}`, { active })),
    removeMember: (userId: string) => data<{ removed: boolean; ticketsReleased: number }>(api.delete(`/admin/support/team/${enc(userId)}`)),
};

/** Download an attachment with the user's token (the API never exposes a public file URL). */
export async function fetchAttachmentBlob(path: string): Promise<Blob> {
    const res = await api.get(path, { responseType: 'blob' });
    return res.data as Blob;
}
