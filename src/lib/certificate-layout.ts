import type { CertificateElement, FontFamily, FontMetrics, TextElement } from '@/types/certificates';
import { publicCertificatesApi } from '@/services/api/certificate.api';

/**
 * Certificate layout for the admin editor.
 *
 * `layoutText`, `applyTextTransform`, `substitute` and `elementCorners` mirror
 * Backend/src/services/certificates/certificateLayout.ts line for line. The
 * editor measures with the very same TTF files the PDF engine embeds
 * (advance widths, kerning off) and places baselines with the same hhea
 * metrics, so line breaks, shrinking and positions match the generated PDF.
 * Change both together.
 *
 * Coordinates: x / y / width / height are fractions of the page from the
 * top-left; font sizes are PDF points; rotation is clockwise degrees about the
 * element's centre.
 */

export const MIN_FONT_SIZE = 4;
const EPS = 0.01;

export type Measure = (text: string, fontSize: number) => number;

export interface TextStyle {
    fontSize: number;
    lineHeight: number;
    multiline: boolean;
    autoShrink: boolean;
    align: 'left' | 'center' | 'right';
    verticalAlign: 'top' | 'middle' | 'bottom';
}
export interface LaidOutLine { text: string; width: number; x: number; baseline: number }
export interface TextLayout { fontSize: number; lines: LaidOutLine[]; shrunk: boolean; truncated: boolean }

const PLACEHOLDER_RE = /\{\{\s*([a-zA-Z][a-zA-Z0-9_]*)\s*\}\}/g;

export function placeholdersIn(text: string): string[] {
    const out: string[] = [];
    for (const m of text.matchAll(PLACEHOLDER_RE)) if (!out.includes(m[1])) out.push(m[1]);
    return out;
}

export function substitute(text: string, values: Record<string, string>): string {
    return text.replace(PLACEHOLDER_RE, (_, key: string) => values[key] ?? '');
}

export function applyTextTransform(text: string, t: TextElement['textTransform']): string {
    if (t === 'uppercase') return text.toUpperCase();
    if (t === 'lowercase') return text.toLowerCase();
    if (t === 'capitalize') return text.replace(/(^|\s)(\S)/g, (_m, a: string, b: string) => a + b.toUpperCase());
    return text;
}

function wrapParagraph(par: string, width: number, size: number, measure: Measure): string[] {
    const words = par.split(' ').filter(w => w.length > 0);
    if (!words.length) return [''];
    const lines: string[] = [];
    let cur = '';
    for (const word of words) {
        const candidate = cur ? `${cur} ${word}` : word;
        if (measure(candidate, size) <= width + EPS) { cur = candidate; continue; }
        if (cur) { lines.push(cur); cur = ''; }
        if (measure(word, size) <= width + EPS) { cur = word; continue; }
        let piece = '';
        for (const ch of Array.from(word)) {
            if (piece && measure(piece + ch, size) > width + EPS) { lines.push(piece); piece = ch; } else piece += ch;
        }
        cur = piece;
    }
    lines.push(cur);
    return lines;
}

function ellipsize(line: string, width: number, size: number, measure: Measure): string {
    const chars = Array.from(line.replace(/…$/, ''));
    while (chars.length && measure(`${chars.join('').trimEnd()}…`, size) > width + EPS) chars.pop();
    return chars.length ? `${chars.join('').trimEnd()}…` : '';
}

export function layoutText(text: string, box: { width: number; height: number }, style: TextStyle, measure: Measure, metrics: FontMetrics): TextLayout {
    const paragraphs = style.multiline
        ? text.split('\n').map(p => p.replace(/\s+/g, ' ').trim())
        : [text.replace(/\s+/g, ' ').trim()];
    const linesAt = (s: number) => (style.multiline ? paragraphs.flatMap(p => wrapParagraph(p, box.width, s, measure)) : paragraphs);
    const fits = (ls: string[], s: number) => ls.length * s * style.lineHeight <= box.height + EPS && ls.every(l => measure(l, s) <= box.width + EPS);

    let fontSize = style.fontSize;
    let lines = linesAt(fontSize);
    if (style.autoShrink) {
        let guard = 0;
        while (!fits(lines, fontSize) && fontSize > MIN_FONT_SIZE && guard++ < 300) {
            fontSize = Math.max(MIN_FONT_SIZE, Math.round((fontSize - Math.max(0.25, fontSize * 0.04)) * 100) / 100);
            lines = linesAt(fontSize);
        }
    }
    let truncated = false;
    if (!fits(lines, fontSize)) {
        const maxLines = Math.max(1, Math.floor((box.height + EPS) / (fontSize * style.lineHeight)));
        if (lines.length > maxLines) {
            lines = lines.slice(0, maxLines);
            lines[maxLines - 1] = ellipsize(`${lines[maxLines - 1]}…`, box.width, fontSize, measure);
            truncated = true;
        }
        lines = lines.map(l => {
            if (measure(l, fontSize) <= box.width + EPS) return l;
            truncated = true;
            return ellipsize(l, box.width, fontSize, measure);
        });
    }

    const lineBox = fontSize * style.lineHeight;
    const ascent = (metrics.ascent / metrics.unitsPerEm) * fontSize;
    const descent = (-metrics.descent / metrics.unitsPerEm) * fontSize;
    const halfLeading = (lineBox - (ascent + descent)) / 2;
    const blockHeight = lines.length * lineBox;
    const top = style.verticalAlign === 'top' ? 0 : style.verticalAlign === 'bottom' ? box.height - blockHeight : (box.height - blockHeight) / 2;

    return {
        fontSize,
        shrunk: fontSize < style.fontSize,
        truncated,
        lines: lines.map((t, i) => {
            const width = measure(t, fontSize);
            const x = style.align === 'left' ? 0 : style.align === 'right' ? box.width - width : (box.width - width) / 2;
            return { text: t, width, x, baseline: top + i * lineBox + halfLeading + ascent };
        }),
    };
}

/** Page-space corners (points, y down) of an element's rotated box. */
export function elementCorners(e: Pick<CertificateElement, 'x' | 'y' | 'width' | 'height' | 'rotation'>, pageW: number, pageH: number) {
    const w = e.width * pageW, h = e.height * pageH;
    const cx = e.x * pageW + w / 2, cy = e.y * pageH + h / 2;
    const t = (e.rotation * Math.PI) / 180;
    const cos = Math.cos(t), sin = Math.sin(t);
    return [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]].map(([dx, dy]) => ({ x: cx + dx * cos - dy * sin, y: cy + dx * sin + dy * cos }));
}

/** True when the element (rotation included) stays on the page — what the server checks on save. */
export function insidePage(e: CertificateElement, pageW: number, pageH: number): boolean {
    return elementCorners(e, pageW, pageH).every(p => p.x >= -0.5 && p.y >= -0.5 && p.x <= pageW + 0.5 && p.y <= pageH + 0.5);
}

/* ───────────────────────── Fonts ───────────────────────── */

export function fontStyleOf(family: FontFamily | undefined, bold: boolean, italic: boolean) {
    if (!family) return null;
    return family.styles[bold && italic ? 'boldItalic' : bold ? 'bold' : italic ? 'italic' : 'regular'];
}

/** CSS family name under which a bundled font file is registered. */
export const cssFamily = (file: string) => `cert-${file.replace(/[^A-Za-z0-9]/g, '')}`;

const loadedFonts = new Map<string, Promise<void>>();

/** Register (once) and load every style file of the given families from the API. */
export function loadCertificateFonts(families: FontFamily[]): Promise<void> {
    if (typeof window === 'undefined' || typeof FontFace === 'undefined') return Promise.resolve();
    const files = new Set(families.flatMap(f => Object.values(f.styles).map(s => s.file)));
    return Promise.all(Array.from(files).map(file => {
        let p = loadedFonts.get(file);
        if (!p) {
            const face = new FontFace(cssFamily(file), `url(${publicCertificatesApi.fontUrl(file)})`);
            p = face.load().then(f => { document.fonts.add(f); }).catch(() => { loadedFonts.delete(file); });
            loadedFonts.set(file, p);
        }
        return p;
    })).then(() => undefined);
}

let measureCtx: CanvasRenderingContext2D | null = null;
/** Width in points of `text` at `size` points in a font file (kerning off, like the PDF). */
export function measureWith(file: string): Measure {
    if (!measureCtx && typeof document !== 'undefined') measureCtx = document.createElement('canvas').getContext('2d');
    return (text, size) => {
        if (!measureCtx) return text.length * size * 0.5;
        measureCtx.font = `${size}px "${cssFamily(file)}"`;
        (measureCtx as CanvasRenderingContext2D & { fontKerning?: string }).fontKerning = 'none';
        return measureCtx.measureText(text).width;
    };
}

/* ───────────────────────── Canvas rendering ───────────────────────── */

export interface DrawOptions {
    pageWidth: number;
    pageHeight: number;
    /** Canvas pixels per PDF point. */
    scale: number;
    elements: CertificateElement[];
    values: Record<string, string> | null; // null = show {{placeholders}} as typed
    fonts: FontFamily[];
    images: Map<string, HTMLImageElement>;
}

export interface DrawReport { shrunk: Set<string>; truncated: Set<string> }

/** Draw every element onto a transparent canvas laid over the background. */
export function drawElements(ctx: CanvasRenderingContext2D, o: DrawOptions): DrawReport {
    const report: DrawReport = { shrunk: new Set(), truncated: new Set() };
    ctx.save();
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.scale(o.scale, o.scale);
    for (const e of o.elements) {
        const bw = e.width * o.pageWidth, bh = e.height * o.pageHeight;
        ctx.save();
        ctx.translate(e.x * o.pageWidth + bw / 2, e.y * o.pageHeight + bh / 2);
        ctx.rotate((e.rotation * Math.PI) / 180);
        ctx.translate(-bw / 2, -bh / 2);
        ctx.globalAlpha = e.opacity ?? 1;
        if (e.type === 'text') {
            const family = o.fonts.find(f => f.key === e.fontFamily) ?? o.fonts[0];
            const style = fontStyleOf(family, e.fontWeight === 'bold', e.italic);
            if (style) {
                const raw = o.values ? substitute(e.content, o.values) : e.content;
                const text = applyTextTransform(raw, e.textTransform);
                const layout = layoutText(text, { width: bw, height: bh }, e, measureWith(style.file), style.metrics);
                if (layout.shrunk) report.shrunk.add(e.id);
                if (layout.truncated) report.truncated.add(e.id);
                ctx.fillStyle = e.color;
                ctx.textBaseline = 'alphabetic';
                ctx.font = `${layout.fontSize}px "${cssFamily(style.file)}"`;
                (ctx as CanvasRenderingContext2D & { fontKerning?: string }).fontKerning = 'none';
                for (const line of layout.lines) if (line.text) ctx.fillText(line.text, line.x, line.baseline);
            }
        } else if (e.type === 'qr') {
            drawQrPlaceholder(ctx, bw, bh, e.color, e.background);
        } else if (e.type === 'image') {
            const img = o.images.get(e.assetId);
            if (img && img.naturalWidth) {
                const s = Math.min(bw / img.naturalWidth, bh / img.naturalHeight);
                const dw = img.naturalWidth * s, dh = img.naturalHeight * s;
                ctx.drawImage(img, (bw - dw) / 2, (bh - dh) / 2, dw, dh);
            } else {
                ctx.strokeStyle = '#9ca3af';
                ctx.setLineDash([4, 3]);
                ctx.strokeRect(0, 0, bw, bh);
            }
        }
        ctx.restore();
    }
    ctx.restore();
    return report;
}

/** The real QR code is drawn by the server; the editor shows a stand-in of the same size. */
function drawQrPlaceholder(ctx: CanvasRenderingContext2D, bw: number, bh: number, color: string, background: 'white' | 'transparent') {
    const side = Math.min(bw, bh);
    const ox = (bw - side) / 2, oy = (bh - side) / 2;
    const n = 25, quiet = 2, m = side / (n + quiet * 2);
    if (background === 'white') { ctx.fillStyle = '#ffffff'; ctx.fillRect(ox, oy, side, side); }
    ctx.fillStyle = color;
    const finder = (r: number, c: number) => {
        ctx.fillRect(ox + (quiet + c) * m, oy + (quiet + r) * m, 7 * m, 7 * m);
        ctx.clearRect(ox + (quiet + c + 1) * m, oy + (quiet + r + 1) * m, 5 * m, 5 * m);
        if (background === 'white') { ctx.fillStyle = '#ffffff'; ctx.fillRect(ox + (quiet + c + 1) * m, oy + (quiet + r + 1) * m, 5 * m, 5 * m); ctx.fillStyle = color; }
        ctx.fillRect(ox + (quiet + c + 2) * m, oy + (quiet + r + 2) * m, 3 * m, 3 * m);
    };
    finder(0, 0); finder(0, n - 7); finder(n - 7, 0);
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
        const inFinder = (r < 8 && c < 8) || (r < 8 && c > n - 9) || (r > n - 9 && c < 8);
        if (!inFinder && ((r * 7 + c * 13 + r * c) % 5 === 0)) ctx.fillRect(ox + (quiet + c) * m, oy + (quiet + r) * m, m, m);
    }
}

/** Sample values for the editor — same samples the server uses for "Preview with sample data". */
export function sampleValuesFor(opts: { typeLabel: string; organizationName: string; dateFormat: string; customFields: { key: string; label: string; default_value: string }[] }): Record<string, string> {
    const today = new Date();
    const start = new Date(today.getTime() - 91 * 86_400_000);
    const iso = (d: Date) => d.toISOString().slice(0, 10);
    const v: Record<string, string> = {
        student_name: 'Aarav Sharma',
        student_first_name: 'Aarav',
        student_email: 'aarav.sharma@example.com',
        student_id: 'FK-2026-00042',
        course_name: 'MERN Stack Development',
        batch_name: 'Summer Internship 2026',
        internship_name: 'Full Stack Web Development Internship',
        organization_name: opts.organizationName,
        issue_date: formatDate(iso(today), opts.dateFormat),
        completion_date: formatDate(iso(today), opts.dateFormat),
        start_date: formatDate(iso(start), opts.dateFormat),
        duration: '3 months',
        certificate_id: 'CERT-2026-PREVIEW',
        certificate_type: opts.typeLabel,
        verification_url: 'https://lms.example.com/verify/CERT-2026-PREVIEW',
    };
    for (const f of opts.customFields) v[f.key] = f.default_value || f.label;
    return v;
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const ordinal = (n: number) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' } as Record<number, string>)[n % 10] ?? 'th'}`;

/** Mirrors the server's date formats. */
export function formatDate(iso: string, format: string): string {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return '';
    const [y, m, d] = iso.split('-').map(Number);
    const month = MONTHS[m - 1];
    const dd = String(d).padStart(2, '0'), mm = String(m).padStart(2, '0');
    switch (format) {
        case 'Do MMMM YYYY': return `${ordinal(d)} ${month} ${y}`;
        case 'MMMM D, YYYY': return `${month} ${d}, ${y}`;
        case 'DD MMM YYYY': return `${dd} ${month.slice(0, 3)} ${y}`;
        case 'DD/MM/YYYY': return `${dd}/${mm}/${y}`;
        case 'DD-MM-YYYY': return `${dd}-${mm}-${y}`;
        case 'MM/DD/YYYY': return `${mm}/${dd}/${y}`;
        case 'YYYY-MM-DD': return iso;
        default: return `${d} ${month} ${y}`;
    }
}

/** Today's calendar date in India (the platform timezone), YYYY-MM-DD. */
export function todayIso(): string {
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}
