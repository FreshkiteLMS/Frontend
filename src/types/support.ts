export type TicketStatus = 'OPEN' | 'ASSIGNED' | 'IN_PROGRESS' | 'WAITING_FOR_USER' | 'RESOLVED' | 'CLOSED' | 'REOPENED';
export type TicketPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
export type TicketCategory =
    | 'TECHNICAL' | 'LOGIN_ACCOUNT' | 'COURSE_ACCESS' | 'PAYMENT_SUBSCRIPTION' | 'VIDEO_CONTENT'
    | 'ASSIGNMENTS_ASSESSMENTS' | 'AUDIO_RECORDING' | 'BUG_REPORT' | 'OTHER';

export interface TicketAttachment {
    id: string;
    fileName: string;
    mimeType: string;
    size: number;
    uploadedAt: string;
    isImage: boolean;
}

export interface PageMeta { page: number; limit: number; total: number; totalPages: number }

interface TicketCore {
    id: string;
    ticketNumber: string;
    subject: string;
    category: TicketCategory;
    priority: TicketPriority;
    status: TicketStatus;
    createdAt: string;
    lastActivityAt: string;
    resolvedAt: string | null;
    closedAt: string | null;
    messageCount: number;
    lastReplyBy: 'user' | 'staff' | null;
}

/* ── User side ── */

export interface MyTicketRow extends TicketCore {
    assignee: { name: string } | null;
}

export interface MyTicketList {
    stats: { total: number; open: number; inProgress: number; waitingForYou: number; resolved: number };
    rows: MyTicketRow[];
    meta: PageMeta;
}

export interface UserTicket extends TicketCore {
    description: string;
    attachments: TicketAttachment[];
    assignee: { name: string } | null;
    canReply: boolean;
    canReopen: boolean;
    reopenBlockedReason: string | null;
}

export interface TicketMessage {
    id: string;
    type: 'PUBLIC_REPLY' | 'INTERNAL_NOTE';
    body: string;
    senderKind: 'user' | 'staff';
    senderName: string;
    senderRole?: string;
    isMine: boolean;
    createdAt: string;
    attachments: TicketAttachment[];
}

export interface TicketActivity {
    id: string;
    action: 'created' | 'status_changed' | 'assigned' | 'unassigned' | 'priority_changed' | 'reopened' | 'attachment_added' | 'auto_closed';
    from: string | null;
    to: string | null;
    actor: string;
    comment: string | null;
    createdAt: string;
}

export interface UserTicketDetail {
    ticket: UserTicket;
    messages: TicketMessage[];
    hasMoreMessages: boolean;
    activity: TicketActivity[];
}

/* ── Staff side ── */

export interface Person {
    id: string;
    name: string;
    email: string | null;
    role: string | null;
    studentCode: string | null;
}

export interface StaffTicketRow extends TicketCore {
    updatedAt: string;
    requester: Person | null;
    assignee: Person | null;
}

export interface StaffTicketList { rows: StaffTicketRow[]; meta: PageMeta }

export interface StaffTicketDetail {
    ticket: StaffTicketRow & {
        description: string;
        attachments: TicketAttachment[];
        context: { page: string | null; browser: string | null; os: string | null; device_type: string | null };
        firstResponseAt: string | null;
        reopenedCount: number;
    };
    requester: Person & { joinedAt: string | null; totalTickets: number };
    messages: TicketMessage[];
    hasMoreMessages: boolean;
    activity: TicketActivity[];
    permissions: {
        level: 'manager' | 'agent';
        canAssign: boolean;
        canChangePriority: boolean;
        canReply: boolean;
        allowedStatuses: TicketStatus[];
    };
}

export interface SupportStats {
    total: number; new: number; open: number; assigned: number; inProgress: number; waitingForUser: number;
    reopened: number; resolved: number; closed: number; unassigned: number;
}

export interface SupportOverview {
    level: 'manager' | 'agent';
    scope: 'mine' | 'all';
    stats: SupportStats;
    recent: StaffTicketRow[];
    highPriority: StaffTicketRow[];
    unassigned: StaffTicketRow[];
    waitingForUser: StaffTicketRow[];
    recentlyResolved: StaffTicketRow[];
}

export interface Assignee { userId: string; name: string; email: string; kind: 'admin' | 'support'; openTickets: number }

export interface SupportAnalytics {
    range: { from: string | null; to: string | null };
    total: number;
    open: number;
    resolved: number;
    unassigned: number;
    averageResolutionHours: number | null;
    resolvedCount: number;
    averageFirstResponseHours: number | null;
    byStatus: { key: TicketStatus; count: number }[];
    byCategory: { key: TicketCategory; count: number }[];
    byPriority: { key: TicketPriority; count: number }[];
    byAssignee: { userId: string; name: string; role: string | null; assigned: number; active: number; resolved: number; avgResolutionHours: number | null }[];
}

export interface SupportTeamMember {
    userId: string;
    mentorId: string;
    mentorCode: string;
    name: string;
    email: string;
    supportStatus: 'active' | 'inactive';
    mentorStatus: 'active' | 'inactive';
    canManageAll: boolean;
    addedAt: string | null;
    stats: { assigned: number; open: number; waitingForUser: number; resolved: number; resolvedLast30Days: number };
    lastActivityAt: string | null;
}

export interface SupportCandidate { userId: string; name: string; email: string; role: string; studentCode: string | null; convertsAccount: boolean }
