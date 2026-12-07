"use client";

import { useRef } from 'react';
import { AlignCenter, AlignLeft, AlignRight, ArrowDown, ArrowUp, Bold, Copy, Italic, Trash2, Upload } from 'lucide-react';
import type { CertificateElement, CertificateMeta, CustomField, ImageElement, QrElement, StoredFileInfo, TextElement } from '@/types/certificates';
import { inputCls, labelCls, secondaryBtn } from '../shared';

const small = 'block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1';
const seg = (active: boolean) => `p-1.5 rounded-md border text-sm ${active ? 'bg-blue-50 border-blue-300 text-blue-700 dark:bg-blue-500/15 dark:border-blue-700 dark:text-blue-300' : 'border-gray-300 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800'}`;
const pct = (n: number) => Math.round(n * 1000) / 10;

/** Properties of the selected element. */
export function ElementInspector({
    element, meta, customFields, assets, warnings, onChange, onDelete, onDuplicate, onMove, onUploadAsset, uploading,
}: {
    element: CertificateElement;
    meta: CertificateMeta;
    customFields: CustomField[];
    assets: StoredFileInfo[];
    warnings: string[];
    onChange: (patch: Partial<CertificateElement>) => void;
    onDelete: () => void;
    onDuplicate: () => void;
    onMove: (dir: -1 | 1) => void;
    onUploadAsset: (file: File) => void;
    uploading: boolean;
}) {
    const contentRef = useRef<HTMLTextAreaElement>(null);
    const insertVariable = (key: string) => {
        if (element.type !== 'text') return;
        const ta = contentRef.current;
        const token = `{{${key}}}`;
        if (!ta) return onChange({ content: element.content + token } as Partial<TextElement>);
        const start = ta.selectionStart ?? element.content.length, end = ta.selectionEnd ?? start;
        onChange({ content: element.content.slice(0, start) + token + element.content.slice(end) } as Partial<TextElement>);
        requestAnimationFrame(() => { ta.focus(); ta.setSelectionRange(start + token.length, start + token.length); });
    };

    return (
        <div className="space-y-4">
            <div>
                <label htmlFor="el-name" className={small}>Element name</label>
                <input id="el-name" value={element.name} maxLength={60} onChange={e => onChange({ name: e.target.value })} className={inputCls} placeholder={element.type === 'text' ? 'e.g. Student name' : element.type === 'qr' ? 'QR code' : 'Signature'} />
            </div>

            {warnings.length > 0 && (
                <ul className="text-xs text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-500/10 rounded-lg p-2 space-y-0.5" role="status">{warnings.map(w => <li key={w}>{w}</li>)}</ul>
            )}

            {element.type === 'text' && <TextProps el={element} meta={meta} customFields={customFields} contentRef={contentRef} onChange={onChange} onInsert={insertVariable} />}
            {element.type === 'qr' && <QrProps el={element} meta={meta} onChange={onChange} />}
            {element.type === 'image' && <ImageProps el={element} assets={assets} onChange={onChange} onUpload={onUploadAsset} uploading={uploading} />}

            <fieldset className="grid grid-cols-2 gap-2">
                <legend className={small}>Position and size (% of the page)</legend>
                {(['x', 'y', 'width', 'height'] as const).map(k => (
                    <label key={k} className="text-xs text-gray-500">
                        {k === 'x' ? 'Left' : k === 'y' ? 'Top' : k === 'width' ? 'Width' : 'Height'}
                        <input type="number" step={0.1} min={0} max={100} value={pct(element[k])}
                            onChange={e => { const v = Number(e.target.value); if (Number.isFinite(v)) onChange({ [k]: Math.min(1, Math.max(k === 'width' || k === 'height' ? 0.001 : 0, v / 100)) } as Partial<CertificateElement>); }}
                            className={`${inputCls} mt-0.5`} />
                    </label>
                ))}
                <label className="text-xs text-gray-500">Rotation (°)
                    <input type="number" step={1} min={-180} max={180} value={element.rotation} onChange={e => onChange({ rotation: Math.max(-180, Math.min(180, Number(e.target.value) || 0)) })} className={`${inputCls} mt-0.5`} />
                </label>
                <label className="text-xs text-gray-500">Opacity
                    <input type="range" min={0.05} max={1} step={0.05} value={element.opacity} onChange={e => onChange({ opacity: Number(e.target.value) })} className="w-full mt-2" />
                </label>
            </fieldset>

            <div className="flex flex-wrap gap-1.5 pt-2 border-t border-gray-100 dark:border-gray-800">
                <button type="button" className={`${secondaryBtn} px-2.5 py-1.5`} onClick={() => onMove(1)} title="Bring forward"><ArrowUp className="w-3.5 h-3.5" aria-hidden="true" /><span className="sr-only">Bring forward</span></button>
                <button type="button" className={`${secondaryBtn} px-2.5 py-1.5`} onClick={() => onMove(-1)} title="Send backward"><ArrowDown className="w-3.5 h-3.5" aria-hidden="true" /><span className="sr-only">Send backward</span></button>
                <button type="button" className={`${secondaryBtn} px-2.5 py-1.5`} onClick={onDuplicate}><Copy className="w-3.5 h-3.5" aria-hidden="true" /> Duplicate</button>
                <button type="button" className={`${secondaryBtn} px-2.5 py-1.5 text-red-600 dark:text-red-400`} onClick={onDelete}><Trash2 className="w-3.5 h-3.5" aria-hidden="true" /> Delete</button>
            </div>
        </div>
    );
}

function TextProps({ el, meta, customFields, contentRef, onChange, onInsert }: {
    el: TextElement; meta: CertificateMeta; customFields: CustomField[]; contentRef: React.RefObject<HTMLTextAreaElement | null>;
    onChange: (p: Partial<TextElement>) => void; onInsert: (key: string) => void;
}) {
    const family = meta.fonts.find(f => f.key === el.fontFamily);
    return (
        <>
            <div>
                <label htmlFor="el-content" className={small}>Text</label>
                <textarea id="el-content" ref={contentRef} rows={el.multiline ? 4 : 2} maxLength={1000} value={el.content} onChange={e => onChange({ content: el.multiline ? e.target.value : e.target.value.replace(/\n/g, ' ') })} className={`${inputCls} font-mono text-xs`} />
                <details className="mt-1.5">
                    <summary className="text-xs font-semibold text-blue-600 dark:text-blue-400 cursor-pointer">Insert a variable</summary>
                    <div className="mt-1.5 flex flex-wrap gap-1 max-h-40 overflow-y-auto">
                        {meta.variables.map(v => (
                            <button key={v.key} type="button" title={v.description} onClick={() => onInsert(v.key)} className="px-1.5 py-0.5 rounded bg-gray-100 dark:bg-gray-800 text-[11px] text-gray-700 dark:text-gray-300 hover:bg-blue-50 dark:hover:bg-blue-500/15">{v.label}</button>
                        ))}
                        {customFields.map(f => (
                            <button key={f.key} type="button" onClick={() => onInsert(f.key)} className="px-1.5 py-0.5 rounded bg-violet-50 dark:bg-violet-500/10 text-[11px] text-violet-700 dark:text-violet-300">{f.label}</button>
                        ))}
                    </div>
                </details>
            </div>
            <div className="grid grid-cols-3 gap-2">
                <div className="col-span-2">
                    <label htmlFor="el-font" className={small}>Font</label>
                    <select id="el-font" value={el.fontFamily} onChange={e => {
                        const f = meta.fonts.find(x => x.key === e.target.value);
                        onChange({ fontFamily: e.target.value, fontWeight: f?.hasBold ? el.fontWeight : 'normal', italic: f?.hasItalic ? el.italic : false });
                    }} className={inputCls}>
                        {(['sans', 'serif', 'display', 'script'] as const).map(cat => (
                            <optgroup key={cat} label={cat === 'sans' ? 'Sans serif' : cat === 'serif' ? 'Serif' : cat === 'display' ? 'Display' : 'Script'}>
                                {meta.fonts.filter(f => f.category === cat).map(f => <option key={f.key} value={f.key}>{f.label}</option>)}
                            </optgroup>
                        ))}
                    </select>
                </div>
                <div>
                    <label htmlFor="el-size" className={small}>Size (pt)</label>
                    <input id="el-size" type="number" min={4} max={300} step={0.5} value={el.fontSize} onChange={e => onChange({ fontSize: Math.max(4, Math.min(300, Number(e.target.value) || 4)) })} className={inputCls} />
                </div>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
                <button type="button" className={seg(el.fontWeight === 'bold')} disabled={!family?.hasBold} onClick={() => onChange({ fontWeight: el.fontWeight === 'bold' ? 'normal' : 'bold' })} aria-pressed={el.fontWeight === 'bold'} title={family?.hasBold ? 'Bold' : 'This font has no bold style'}><Bold className="w-4 h-4" aria-hidden="true" /><span className="sr-only">Bold</span></button>
                <button type="button" className={seg(el.italic)} disabled={!family?.hasItalic} onClick={() => onChange({ italic: !el.italic })} aria-pressed={el.italic} title={family?.hasItalic ? 'Italic' : 'This font has no italic style'}><Italic className="w-4 h-4" aria-hidden="true" /><span className="sr-only">Italic</span></button>
                <span className="w-px h-6 bg-gray-200 dark:bg-gray-700 mx-1" aria-hidden="true" />
                {(['left', 'center', 'right'] as const).map(a => {
                    const Icon = a === 'left' ? AlignLeft : a === 'center' ? AlignCenter : AlignRight;
                    return <button key={a} type="button" className={seg(el.align === a)} onClick={() => onChange({ align: a })} aria-pressed={el.align === a}><Icon className="w-4 h-4" aria-hidden="true" /><span className="sr-only">Align {a}</span></button>;
                })}
                <span className="w-px h-6 bg-gray-200 dark:bg-gray-700 mx-1" aria-hidden="true" />
                <label className="flex items-center gap-1 text-xs text-gray-500">Colour
                    <input type="color" value={el.color} onChange={e => onChange({ color: e.target.value })} className="w-8 h-8 rounded border border-gray-300 dark:border-gray-700 bg-transparent" />
                </label>
            </div>
            <div className="grid grid-cols-2 gap-2">
                <div>
                    <label htmlFor="el-valign" className={small}>Vertical align</label>
                    <select id="el-valign" value={el.verticalAlign} onChange={e => onChange({ verticalAlign: e.target.value as TextElement['verticalAlign'] })} className={inputCls}>
                        <option value="top">Top</option><option value="middle">Middle</option><option value="bottom">Bottom</option>
                    </select>
                </div>
                <div>
                    <label htmlFor="el-transform" className={small}>Letter case</label>
                    <select id="el-transform" value={el.textTransform} onChange={e => onChange({ textTransform: e.target.value as TextElement['textTransform'] })} className={inputCls}>
                        <option value="none">As typed</option><option value="uppercase">UPPERCASE</option><option value="lowercase">lowercase</option><option value="capitalize">Capitalise Words</option>
                    </select>
                </div>
            </div>
            <div className="space-y-1.5">
                <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                    <input type="checkbox" checked={el.multiline} onChange={e => onChange({ multiline: e.target.checked })} className="rounded" /> Wrap onto several lines
                </label>
                {el.multiline && (
                    <label className="flex items-center gap-2 text-xs text-gray-500 pl-6">Line spacing
                        <input type="number" min={0.8} max={3} step={0.05} value={el.lineHeight} onChange={e => onChange({ lineHeight: Math.max(0.8, Math.min(3, Number(e.target.value) || 1.2)) })} className={`${inputCls} w-20`} />
                    </label>
                )}
                <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                    <input type="checkbox" checked={el.autoShrink} onChange={e => onChange({ autoShrink: e.target.checked })} className="rounded" /> Shrink long text to fit the box
                </label>
            </div>
        </>
    );
}

function QrProps({ el, meta, onChange }: { el: QrElement; meta: CertificateMeta; onChange: (p: Partial<QrElement>) => void }) {
    return (
        <div className="space-y-2">
            <p className="text-xs text-gray-500">Links to this certificate&apos;s public verification page. The editor shows a stand-in; Preview PDF shows the real code.</p>
            {!meta.verificationConfigured && <p className="text-xs text-amber-700 dark:text-amber-300">The verification address is not configured on the server, so certificates with a QR code cannot be issued yet.</p>}
            <div className="flex items-center gap-3">
                <label className="flex items-center gap-1 text-xs text-gray-500">Colour <input type="color" value={el.color} onChange={e => onChange({ color: e.target.value })} className="w-8 h-8 rounded border border-gray-300 dark:border-gray-700" /></label>
                <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                    <input type="checkbox" checked={el.background === 'white'} onChange={e => onChange({ background: e.target.checked ? 'white' : 'transparent' })} className="rounded" /> White background
                </label>
            </div>
        </div>
    );
}

function ImageProps({ el, assets, onChange, onUpload, uploading }: { el: ImageElement; assets: StoredFileInfo[]; onChange: (p: Partial<ImageElement>) => void; onUpload: (f: File) => void; uploading: boolean }) {
    return (
        <div className="space-y-2">
            <label htmlFor="el-asset" className={labelCls}>Image</label>
            <select id="el-asset" value={el.assetId} onChange={e => onChange({ assetId: e.target.value })} className={inputCls}>
                {!assets.some(a => a.id === el.assetId) && <option value={el.assetId}>Choose an image</option>}
                {assets.map(a => <option key={a.id} value={a.id}>{a.fileName}</option>)}
            </select>
            <label className={`${secondaryBtn} cursor-pointer w-full`}>
                <Upload className="w-4 h-4" aria-hidden="true" /> {uploading ? 'Uploading…' : 'Upload signature or logo'}
                <input type="file" accept="image/png,image/jpeg" className="sr-only" disabled={uploading} onChange={e => { const f = e.target.files?.[0]; if (f) onUpload(f); e.target.value = ''; }} />
            </label>
            <p className="text-xs text-gray-500">PNG with a transparent background works best for signatures. The image keeps its proportions inside the box.</p>
        </div>
    );
}
