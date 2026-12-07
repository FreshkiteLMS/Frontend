/** Certificate Management — shapes returned by /admin/certificates, /certificates and /public/certificates. */

export type TemplateStatus = 'draft' | 'active' | 'inactive' | 'archived';
export type CertificateStatus = 'pending' | 'active' | 'revoked' | 'superseded';
export type GenerationStatus = 'pending' | 'generating' | 'generated' | 'failed';
export type NotificationState = 'pending' | 'sending' | 'sent' | 'failed' | 'skipped';
export type JobStatus = 'queued' | 'processing' | 'completed' | 'completed_with_errors' | 'cancelled';
export type JobItemStatus = 'pending' | 'processing' | 'succeeded' | 'failed' | 'skipped' | 'cancelled';

export interface FontMetrics { ascent: number; descent: number; unitsPerEm: number }
export interface FontFamily {
    key: string;
    label: string;
    category: 'sans' | 'serif' | 'display' | 'script';
    hasBold: boolean;
    hasItalic: boolean;
    styles: Record<'regular' | 'bold' | 'italic' | 'boldItalic', { file: string; metrics: FontMetrics }>;
}

export interface VariableDef { key: string; label: string; group: 'student' | 'program' | 'dates' | 'certificate'; description: string }

export interface CertificateMeta {
    variables: VariableDef[];
    types: { key: string; label: string }[];
    fonts: FontFamily[];
    defaultFont: string;
    dateFormats: string[];
    pageSizes: string[];
    limits: { maxElements: number; maxBackgroundMb: number; maxAssetMb: number };
    verificationConfigured: boolean;
    durableStorage: boolean;
}

interface ElementBase {
    id: string;
    name: string;
    x: number;
    y: number;
    width: number;
    height: number;
    rotation: number;
    opacity: number;
}
export interface TextElement extends ElementBase {
    type: 'text';
    content: string;
    fontFamily: string;
    fontSize: number;
    fontWeight: 'normal' | 'bold';
    italic: boolean;
    color: string;
    align: 'left' | 'center' | 'right';
    verticalAlign: 'top' | 'middle' | 'bottom';
    multiline: boolean;
    lineHeight: number;
    autoShrink: boolean;
    textTransform: 'none' | 'uppercase' | 'lowercase' | 'capitalize';
}
export interface QrElement extends ElementBase { type: 'qr'; color: string; background: 'white' | 'transparent' }
export interface ImageElement extends ElementBase { type: 'image'; assetId: string }
export type CertificateElement = TextElement | QrElement | ImageElement;

export interface CustomField { key: string; label: string; required: boolean; default_value: string; max_length: number }
export interface StoredFileInfo { id: string; fileName: string; mimeType: string; size: number; width: number; height: number; pageCount: number | null; uploadedAt: string }

export interface TemplateSummary {
    id: string;
    name: string;
    description: string;
    certificateType: string;
    certificateTypeLabel: string;
    status: TemplateStatus;
    orientation: 'landscape' | 'portrait';
    pageSize: string;
    pageWidth: number;
    pageHeight: number;
    backgroundType: 'image' | 'pdf';
    placeholders: string[];
    elementCount: number;
    revision: number;
    createdByName: string;
    createdAt: string;
    updatedAt: string;
    issuedCount: number;
}
export interface TemplateDetail extends TemplateSummary {
    elements: CertificateElement[];
    customFields: CustomField[];
    settings: { date_format: string; organization_name: string | null };
    background: StoredFileInfo;
    assets: StoredFileInfo[];
}

export interface Paged<T> { rows: T[]; total: number; page: number; limit: number; totalPages: number }

export interface IssuedCertificate {
    id: string;
    certificateNumber: string;
    version: number;
    status: CertificateStatus;
    generationStatus: GenerationStatus;
    generationError: string | null;
    studentId: string;
    studentName: string;
    studentEmail: string;
    studentCode: string | null;
    templateId: string;
    templateName: string;
    templateRevision: number;
    certificateType: string;
    certificateTypeLabel: string;
    courseId: string | null;
    courseName: string | null;
    batchId: string | null;
    batchName: string | null;
    title: string | null;
    issueDate: string | null;
    completionDate: string | null;
    issuedAt: string | null;
    createdAt: string;
    generatedByName: string;
    jobId: string | null;
    hasFile: boolean;
    fileSize: number | null;
    supersedes: string | null;
    supersededBy: string | null;
    regenerationReason: string | null;
    revokedAt: string | null;
    revokedByName: string | null;
    revocationReason: string | null;
    notification: { status: NotificationState; attempts: number; sentCount: number; lastError: string | null; lastSentAt: string | null };
}

export interface IssuedList extends Paged<IssuedCertificate> { stats: Record<'active' | 'revoked' | 'superseded' | 'pending' | 'failed', number> }

export interface CertificateDetail {
    certificate: IssuedCertificate;
    values: Record<string, string>;
    versions: { id: string; certificateNumber: string; version: number; status: CertificateStatus; generationStatus: GenerationStatus; issueDate: string | null; createdAt: string }[];
    history: { id: string; action: string; by: string; reason: string | null; metadata: Record<string, unknown>; at: string }[];
}

export interface ExistingSummary { id: string; certificateNumber: string; issueDate: string | null; version: number }

export interface StudentOption {
    id: string;
    name: string;
    email: string;
    studentCode: string | null;
    batches: { id: string; name: string; courseIds: string[] }[];
}

export interface RosterStudent {
    id: string;
    name: string;
    email: string;
    studentCode: string | null;
    membershipStatus: string;
    course: { status: 'completed' | 'in-progress' | 'not-started'; progress: number } | null;
    certificate: (ExistingSummary & { status: CertificateStatus; generationStatus: GenerationStatus }) | null;
}
export interface Roster {
    batch: { id: string; name: string; startDate: string | null; endDate: string | null; courseIds: string[] };
    completionDataAvailable: boolean;
    students: RosterStudent[];
}

export interface GenerationJob {
    id: string;
    templateId: string;
    templateName: string;
    batchId: string;
    batchName: string;
    courseId: string | null;
    status: JobStatus;
    total: number;
    pending: number;
    processed: number;
    succeeded: number;
    failed: number;
    skipped: number;
    percent: number;
    regenerateExisting: boolean;
    issueDate: string | null;
    initiatedByName: string;
    createdAt: string;
    startedAt: string | null;
    completedAt: string | null;
}
export interface JobItem {
    id: string;
    studentId: string;
    studentName: string;
    studentEmail: string;
    status: JobItemStatus;
    attempts: number;
    error: string | null;
    errorCode: string | null;
    certificate: { id: string; certificateNumber: string; status: CertificateStatus; generationStatus: GenerationStatus } | null;
    existingCertificate: { id: string; certificateNumber: string; status: CertificateStatus } | null;
    finishedAt: string | null;
}

/** What a student sees of their own certificate. */
export interface MyCertificate {
    id: string;
    certificateNumber: string;
    status: 'active' | 'revoked';
    certificateType: string;
    title: string | null;
    courseName: string | null;
    batchName: string | null;
    organizationName: string | null;
    studentName: string;
    issueDate: string | null;
    completionDate: string | null;
    issuedAt: string | null;
    revokedAt: string | null;
    verificationPath: string;
    link: string;
}

export interface Verification {
    valid: boolean;
    status: 'active' | 'revoked' | 'superseded';
    certificateNumber: string;
    studentName: string | null;
    certificateType: string;
    title: string | null;
    organizationName: string;
    issueDate: string | null;
    completionDate: string | null;
    revokedAt: string | null;
    replacedBy: string | null;
}

/** Inputs shared by previews, checks and generation. */
export interface IssueInputs {
    issueDate: string;
    completionDate?: string;
    startDate?: string;
    duration?: string;
    internshipName?: string;
    studentName?: string;
    customValues?: Record<string, string>;
}
