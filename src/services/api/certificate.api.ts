import api from './axios';
import { env } from '@/config/env';
import type {
    CertificateDetail, CertificateElement, CertificateMeta, CustomField, ExistingSummary, FontFamily, GenerationJob, IssueInputs,
    IssuedCertificate, IssuedList, JobItem, MyCertificate, Paged, Roster, StoredFileInfo, StudentOption, TemplateDetail, TemplateSummary, Verification,
} from '@/types/certificates';

export { apiErrorMessage, apiErrorCode, apiErrorDetails } from './structured-course.api';

type Params = Record<string, string | number | undefined | null>;
const clean = (p: Params) => Object.fromEntries(Object.entries(p).filter(([, v]) => v !== undefined && v !== null && v !== ''));
const data = <T>(p: Promise<{ data: { data: T } }>) => p.then(r => r.data.data);
const enc = encodeURIComponent;
const multipart = { headers: { 'Content-Type': undefined as unknown as string } };
const BASE = '/admin/certificates';

/** Absolute URL of an API path (signed download links, fonts). */
export const apiUrl = (path: string) => `${env.API_URL.replace(/\/+$/, '')}${path}`;

/** The browser-side id of one submit, so a double click or a retried request is processed once. */
export const newRequestId = () => (typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`);

export interface PreviewBody extends Partial<IssueInputs> {
    templateId: string;
    studentId?: string;
    courseId?: string;
    batchId?: string;
    elements?: CertificateElement[];
    customFields?: CustomField[];
    settings?: { date_format?: string; organization_name?: string | null };
}

export interface PdfPreview { blob: Blob; warnings: string[] }

/** Certificate administration (the API checks every request). */
export const certificateAdminApi = {
    meta: () => data<CertificateMeta>(api.get(`${BASE}/meta`)),

    templates: (q: Params) => data<Paged<TemplateSummary>>(api.get(`${BASE}/templates`, { params: clean(q) })),
    template: (id: string) => data<TemplateDetail>(api.get(`${BASE}/templates/${enc(id)}`)),
    createTemplate: (fields: Record<string, string>, file: File) => {
        const fd = new FormData();
        for (const [k, v] of Object.entries(fields)) if (v) fd.append(k, v);
        fd.append('file', file, file.name);
        return data<{ template: TemplateDetail; warnings: string[]; duplicateRequest: boolean }>(api.post(`${BASE}/templates`, fd, multipart));
    },
    updateTemplate: (id: string, body: Record<string, unknown>) => data<TemplateDetail>(api.patch(`${BASE}/templates/${enc(id)}`, body)),
    replaceBackground: (id: string, revision: number, file: File) => {
        const fd = new FormData();
        fd.append('revision', String(revision));
        fd.append('file', file, file.name);
        return data<{ template: TemplateDetail; warnings: string[] }>(api.put(`${BASE}/templates/${enc(id)}/background`, fd, multipart));
    },
    setTemplateStatus: (id: string, status: string) => data<TemplateDetail>(api.post(`${BASE}/templates/${enc(id)}/status`, { status })),
    addAsset: (id: string, file: File) => {
        const fd = new FormData();
        fd.append('file', file, file.name);
        return data<StoredFileInfo>(api.post(`${BASE}/templates/${enc(id)}/assets`, fd, multipart));
    },
    removeAsset: (id: string, assetId: string) => data<{ removed: boolean }>(api.delete(`${BASE}/templates/${enc(id)}/assets/${enc(assetId)}`)),
    /** The design or a signature/logo, as a blob (admin-only endpoint). */
    templateFile: (id: string, which: 'background' | string) =>
        api.get(`${BASE}/templates/${enc(id)}/files/${enc(which)}`, { responseType: 'blob' }).then(r => r.data as Blob),

    /** A rendered PDF; nothing is stored or issued. */
    preview: async (body: PreviewBody): Promise<PdfPreview> => {
        const res = await api.post(`${BASE}/preview`, body, { responseType: 'blob' });
        const raw = res.headers?.['x-certificate-warnings'];
        let warnings: string[] = [];
        try { warnings = raw ? JSON.parse(decodeURIComponent(String(raw))) : []; } catch { /* ignore */ }
        return { blob: res.data as Blob, warnings };
    },

    check: (body: Record<string, unknown>) => data<{ ready: boolean; problems: string[]; existing: ExistingSummary | null; pending: ExistingSummary | null }>(api.post(`${BASE}/check`, body)),
    generate: (body: Record<string, unknown>) => data<{ certificate: IssuedCertificate; duplicateRequest: boolean }>(api.post(`${BASE}/generate`, body)),

    searchStudents: (q: string) => data<{ students: StudentOption[] }>(api.get(`${BASE}/students`, { params: { q } })),
    roster: (batchId: string, q: Params) => data<Roster>(api.get(`${BASE}/batches/${enc(batchId)}/students`, { params: clean(q) })),

    jobs: (q: Params) => data<Paged<GenerationJob>>(api.get(`${BASE}/jobs`, { params: clean(q) })),
    startJob: (body: Record<string, unknown>) => data<{ job: GenerationJob; duplicateRequest: boolean }>(api.post(`${BASE}/jobs`, body)),
    job: (id: string, q: Params = {}) => data<{ job: GenerationJob; items: JobItem[] }>(api.get(`${BASE}/jobs/${enc(id)}`, { params: clean(q) })),
    retryJob: (id: string) => data<{ job: GenerationJob; items: JobItem[] }>(api.post(`${BASE}/jobs/${enc(id)}/retry`)),
    cancelJob: (id: string) => data<{ job: GenerationJob; items: JobItem[] }>(api.post(`${BASE}/jobs/${enc(id)}/cancel`)),

    issued: (q: Params) => data<IssuedList>(api.get(`${BASE}/issued`, { params: clean(q) })),
    certificate: (id: string) => data<CertificateDetail>(api.get(`${BASE}/issued/${enc(id)}`)),
    downloadLink: (id: string, disposition: 'inline' | 'attachment') => data<{ path: string; expiresAt: string }>(api.post(`${BASE}/issued/${enc(id)}/download-link`, { disposition })),
    revoke: (id: string, reason: string) => data<IssuedCertificate>(api.post(`${BASE}/issued/${enc(id)}/revoke`, { reason })),
    resend: (id: string) => data<{ status: string; reason: string | null; certificate: IssuedCertificate }>(api.post(`${BASE}/issued/${enc(id)}/resend-notification`)),
    retry: (id: string) => data<IssuedCertificate>(api.post(`${BASE}/issued/${enc(id)}/retry`)),
};

/** The signed-in student's own certificates. */
export const myCertificatesApi = {
    list: () => data<{ certificates: MyCertificate[] }>(api.get('/certificates')),
    get: (idOrNumber: string) => data<MyCertificate>(api.get(`/certificates/${enc(idOrNumber)}`)),
    downloadLink: (id: string, disposition: 'inline' | 'attachment') => data<{ path: string; expiresAt: string }>(api.post(`/certificates/${enc(id)}/download-link`, { disposition })),
};

/** Public, no sign-in. */
export const publicCertificatesApi = {
    verify: (number: string) => data<Verification>(api.get(`/public/certificates/verify/${enc(number)}`)),
    fonts: () => data<FontFamily[]>(api.get('/public/certificates/fonts')),
    fontUrl: (file: string) => apiUrl(`/public/certificates/fonts/${enc(file)}`),
};
