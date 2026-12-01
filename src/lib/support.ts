import type { TicketActivity, TicketCategory, TicketPriority, TicketStatus } from '@/types/support';

export const STATUS_LABEL: Record<TicketStatus, string> = {
    OPEN: 'Open',
    ASSIGNED: 'Assigned',
    IN_PROGRESS: 'In progress',
    WAITING_FOR_USER: 'Waiting for user',
    RESOLVED: 'Resolved',
    CLOSED: 'Closed',
    REOPENED: 'Reopened',
};

/** What the ticket owner sees for "waiting for user" — it is waiting for them. */
export const USER_STATUS_LABEL: Record<TicketStatus, string> = { ...STATUS_LABEL, WAITING_FOR_USER: 'Needs your reply' };

export const STATUS_TONE: Record<TicketStatus, string> = {
    OPEN: 'bg-blue-50 text-blue-700 ring-blue-600/20 dark:bg-blue-900/30 dark:text-blue-300 dark:ring-blue-500/30',
    ASSIGNED: 'bg-indigo-50 text-indigo-700 ring-indigo-600/20 dark:bg-indigo-900/30 dark:text-indigo-300 dark:ring-indigo-500/30',
    IN_PROGRESS: 'bg-violet-50 text-violet-700 ring-violet-600/20 dark:bg-violet-900/30 dark:text-violet-300 dark:ring-violet-500/30',
    WAITING_FOR_USER: 'bg-amber-50 text-amber-800 ring-amber-600/20 dark:bg-amber-900/30 dark:text-amber-300 dark:ring-amber-500/30',
    RESOLVED: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-900/30 dark:text-emerald-300 dark:ring-emerald-500/30',
    CLOSED: 'bg-gray-100 text-gray-600 ring-gray-500/20 dark:bg-gray-800 dark:text-gray-400 dark:ring-gray-600/40',
    REOPENED: 'bg-orange-50 text-orange-700 ring-orange-600/20 dark:bg-orange-900/30 dark:text-orange-300 dark:ring-orange-500/30',
};

export const PRIORITY_LABEL: Record<TicketPriority, string> = { LOW: 'Low', MEDIUM: 'Medium', HIGH: 'High', URGENT: 'Urgent' };
export const PRIORITY_TONE: Record<TicketPriority, string> = {
    LOW: 'text-gray-500 dark:text-gray-400',
    MEDIUM: 'text-blue-600 dark:text-blue-400',
    HIGH: 'text-orange-600 dark:text-orange-400',
    URGENT: 'text-red-600 dark:text-red-400',
};
export const PRIORITIES: TicketPriority[] = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'];

export const CATEGORY_LABEL: Record<TicketCategory, string> = {
    TECHNICAL: 'Technical issue',
    LOGIN_ACCOUNT: 'Login and account',
    COURSE_ACCESS: 'Course access',
    PAYMENT_SUBSCRIPTION: 'Payment and subscription',
    VIDEO_CONTENT: 'Video or content',
    ASSIGNMENTS_ASSESSMENTS: 'Assignments and assessments',
    AUDIO_RECORDING: 'Audio recording',
    BUG_REPORT: 'Bug report',
    OTHER: 'Other',
};
export const CATEGORIES = Object.keys(CATEGORY_LABEL) as TicketCategory[];

/** Hints shown under the description box, per category. */
export const CATEGORY_HINT: Partial<Record<TicketCategory, string>> = {
    LOGIN_ACCOUNT: 'Tell us how you sign in (Google or email) and the exact error message. Never share your password.',
    COURSE_ACCESS: 'Name the course or bundle and how you got access (payment, batch, admin grant).',
    PAYMENT_SUBSCRIPTION: 'Include the date, amount and order or payment ID if you have it. Never share card or UPI PINs.',
    VIDEO_CONTENT: 'Name the course and lesson, and say whether the video does not load, stutters or has no sound.',
    AUDIO_RECORDING: 'Say which question, your browser, and whether the microphone permission prompt appeared.',
    BUG_REPORT: 'List the steps that trigger the bug, what you expected and what happened instead.',
};

export const ALLOWED_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'application/pdf'];
export const MAX_FILE_BYTES = 5 * 1024 * 1024;
export const MAX_FILES = 5;

/** Client-side check (the server re-checks file contents). Returns an error message or null. */
export function checkFile(f: { name: string; type: string; size: number }): string | null {
    if (!ALLOWED_TYPES.includes(f.type)) return `${f.name}: only PNG, JPG, GIF, WebP or PDF files can be attached.`;
    if (f.size > MAX_FILE_BYTES) return `${f.name} is larger than 5 MB.`;
    if (f.size === 0) return `${f.name} is empty.`;
    return null;
}

export function formatBytes(n: number): string {
    if (n < 1024) return `${n} B`;
    if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
    return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

export function newRequestId(): string {
    if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

/** A notification deep link is followed only when it is a same-site path. */
export function safeInternalLink(link: unknown): string | null {
    if (typeof link !== 'string') return null;
    return /^\/(?!\/)[\w\-./?=&%#]*$/.test(link) && !link.includes('..') ? link : null;
}

/** One line describing a history entry. */
export function describeActivity(a: TicketActivity, viewer: 'user' | 'staff'): string {
    const status = (s: string | null) => (s ? (viewer === 'user' ? USER_STATUS_LABEL : STATUS_LABEL)[s as TicketStatus] ?? s : '');
    switch (a.action) {
        case 'created': return `${a.actor} created the ticket`;
        case 'status_changed': return `${a.actor} changed the status to ${status(a.to)}`;
        case 'assigned': return a.from ? `${a.actor} reassigned the ticket to ${a.to}` : viewer === 'user' ? `Assigned to ${a.to}` : `${a.actor} assigned the ticket to ${a.to}`;
        case 'unassigned': return `${a.actor} unassigned ${a.from ?? 'the ticket'}`;
        case 'priority_changed': return `${a.actor} changed the priority to ${PRIORITY_LABEL[a.to as TicketPriority] ?? a.to}`;
        case 'reopened': return `${a.actor} reopened the ticket`;
        case 'attachment_added': return `${a.actor} added ${a.to ?? ''} attachment${a.to === '1' ? '' : 's'}`;
        case 'auto_closed': return 'Closed automatically after being resolved for 7 days';
        default: return a.action;
    }
}

/**
 * Status choices offered in the desk's quick-update menu. Display only: the API
 * enforces the real workflow (and refuses anything else with a clear message).
 * ASSIGNED / OPEN come from assignment, never from this menu.
 */
const MANAGER_NEXT: Record<TicketStatus, TicketStatus[]> = {
    OPEN: ['IN_PROGRESS', 'WAITING_FOR_USER', 'RESOLVED', 'CLOSED'],
    ASSIGNED: ['IN_PROGRESS', 'WAITING_FOR_USER', 'RESOLVED', 'CLOSED'],
    IN_PROGRESS: ['WAITING_FOR_USER', 'RESOLVED', 'CLOSED'],
    WAITING_FOR_USER: ['IN_PROGRESS', 'RESOLVED', 'CLOSED'],
    RESOLVED: ['CLOSED', 'REOPENED'],
    CLOSED: ['REOPENED'],
    REOPENED: ['IN_PROGRESS', 'WAITING_FOR_USER', 'RESOLVED', 'CLOSED'],
};
export function quickStatusOptions(from: TicketStatus, level: 'manager' | 'agent'): TicketStatus[] {
    const all = MANAGER_NEXT[from] ?? [];
    return level === 'manager' ? all : all.filter(s => s === 'IN_PROGRESS' || s === 'WAITING_FOR_USER' || s === 'RESOLVED');
}
