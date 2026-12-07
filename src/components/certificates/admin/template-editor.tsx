"use client";

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { ArrowLeft, Eye, Image as ImageIcon, Plus, Power, QrCode, Save, Trash2, Type, Upload, Variable } from 'lucide-react';
import { certificateAdminApi, apiErrorMessage, apiErrorCode } from '@/services/api/certificate.api';
import type { CertificateElement, CertificateMeta, CustomField, TemplateDetail, TextElement } from '@/types/certificates';
import { insidePage, loadCertificateFonts, sampleValuesFor, type DrawReport } from '@/lib/certificate-layout';
import { EditorStage } from './editor-stage';
import { ElementInspector } from './element-inspector';
import { PdfPreviewModal, TemplateStatusBadge, blobErrorMessage, cardCls, inputCls, labelCls, primaryBtn, secondaryBtn } from '../shared';

const newId = () => `el-${Math.random().toString(36).slice(2, 9)}`;

function textElement(content: string, name: string, meta: CertificateMeta, y = 0.45): TextElement {
    return {
        id: newId(), name, type: 'text', content, x: 0.2, y, width: 0.6, height: 0.08, rotation: 0, opacity: 1,
        fontFamily: meta.defaultFont, fontSize: 20, fontWeight: 'normal', italic: false, color: '#1f2937',
        align: 'center', verticalAlign: 'middle', multiline: false, lineHeight: 1.2, autoShrink: true, textTransform: 'none',
    };
}

/**
 * The visual template editor at /admin/certificates/templates/[id].
 * Layout edits stay local until Save; Preview PDF renders the unsaved layout
 * on the server with the real engine.
 */
export function TemplateEditor({ templateId }: { templateId: string }) {
    const [meta, setMeta] = useState<CertificateMeta | null>(null);
    const [tpl, setTpl] = useState<TemplateDetail | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [elements, setElements] = useState<CertificateElement[]>([]);
    const [customFields, setCustomFields] = useState<CustomField[]>([]);
    const [settings, setSettings] = useState<{ date_format: string; organization_name: string | null }>({ date_format: 'D MMMM YYYY', organization_name: null });
    const [info, setInfo] = useState({ name: '', description: '', certificateType: '' });
    const [dirty, setDirty] = useState(false);
    const [saving, setSaving] = useState(false);
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [panel, setPanel] = useState<'element' | 'template'>('template');
    const [showSample, setShowSample] = useState(true);
    const [background, setBackground] = useState<{ type: 'image' | 'pdf'; blob: Blob } | null>(null);
    const [images, setImages] = useState<Map<string, HTMLImageElement>>(new Map());
    const [fontsReady, setFontsReady] = useState(false);
    const [report, setReport] = useState<DrawReport>({ shrunk: new Set(), truncated: new Set() });
    const [preview, setPreview] = useState<{ blob: Blob | null; error: string | null; warnings: string[] } | null>(null);
    const [uploading, setUploading] = useState(false);

    const applyTemplate = useCallback((t: TemplateDetail) => {
        setTpl(t);
        setElements(t.elements);
        setCustomFields(t.customFields);
        setSettings(t.settings);
        setInfo({ name: t.name, description: t.description, certificateType: t.certificateType });
        setDirty(false);
    }, []);

    useEffect(() => {
        Promise.all([certificateAdminApi.meta(), certificateAdminApi.template(templateId)])
            .then(([m, t]) => {
                setMeta(m);
                applyTemplate(t);
                loadCertificateFonts(m.fonts).then(() => setFontsReady(true));
            })
            .catch(e => setError(apiErrorMessage(e, 'Could not open this template')));
    }, [templateId, applyTemplate]);

    // The design file (refetched when it is replaced).
    const bgKey = tpl ? `${tpl.background.id}` : '';
    useEffect(() => {
        if (!tpl) return;
        certificateAdminApi.templateFile(tpl.id, 'background')
            .then(blob => setBackground({ type: tpl.backgroundType, blob }))
            .catch(() => toast.error('Could not load the design file'));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [bgKey]);

    // Signature / logo images used by the canvas.
    const assetKey = tpl?.assets.map(a => a.id).join(',') ?? '';
    useEffect(() => {
        if (!tpl) return;
        let alive = true;
        const urls: string[] = [];
        Promise.all(tpl.assets.map(async a => {
            const blob = await certificateAdminApi.templateFile(tpl.id, a.id);
            const url = URL.createObjectURL(blob);
            urls.push(url);
            const img = new Image();
            img.src = url;
            await img.decode().catch(() => undefined);
            return [a.id, img] as const;
        })).then(list => { if (alive) setImages(new Map(list)); }).catch(() => undefined);
        return () => { alive = false; urls.forEach(u => URL.revokeObjectURL(u)); };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [assetKey]);

    // Leaving with unsaved changes asks first.
    useEffect(() => {
        if (!dirty) return;
        const onBefore = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ''; };
        window.addEventListener('beforeunload', onBefore);
        return () => window.removeEventListener('beforeunload', onBefore);
    }, [dirty]);

    const values = useMemo(() => (meta && tpl && showSample ? sampleValuesFor({
        typeLabel: meta.types.find(t => t.key === info.certificateType)?.label ?? tpl.certificateTypeLabel,
        organizationName: settings.organization_name || 'Freshkite',
        dateFormat: settings.date_format,
        customFields,
    }) : null), [meta, tpl, showSample, info.certificateType, settings, customFields]);

    const selected = elements.find(e => e.id === selectedId) ?? null;

    const change = useCallback((id: string, patch: Partial<CertificateElement>) => {
        setElements(list => list.map(e => (e.id === id ? { ...e, ...patch } as CertificateElement : e)));
        setDirty(true);
    }, []);

    const add = (el: CertificateElement) => {
        setElements(list => [...list, el]);
        setSelectedId(el.id);
        setPanel('element');
        setDirty(true);
    };

    const remove = (id: string) => {
        setElements(list => list.filter(e => e.id !== id));
        setSelectedId(null);
        setDirty(true);
    };

    // Keyboard: arrows nudge (Shift = 1%), Delete removes.
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (!selected) return;
            const tag = (e.target as HTMLElement)?.tagName;
            if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
            const step = e.shiftKey ? 0.01 : 0.001;
            const moves: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
            if (moves[e.key]) {
                e.preventDefault();
                const [dx, dy] = moves[e.key];
                change(selected.id, { x: Math.min(Math.max(0, selected.x + dx), 1 - selected.width), y: Math.min(Math.max(0, selected.y + dy), 1 - selected.height) });
            } else if (e.key === 'Delete' || e.key === 'Backspace') {
                e.preventDefault();
                remove(selected.id);
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [selected, change]);

    const onReport = useCallback((r: DrawReport) => setReport(r), []);

    const save = async (): Promise<TemplateDetail | null> => {
        if (!tpl) return null;
        const outside = elements.filter(e => !insidePage(e, tpl.pageWidth, tpl.pageHeight));
        if (outside.length) { toast.error(`${outside.map(e => e.name || e.type).join(', ')} extends outside the certificate`); return null; }
        setSaving(true);
        try {
            const typeDef = meta?.types.find(t => t.key === info.certificateType);
            const updated = await certificateAdminApi.updateTemplate(tpl.id, {
                revision: tpl.revision,
                name: info.name,
                description: info.description,
                ...(info.certificateType !== tpl.certificateType ? { certificateType: info.certificateType, certificateTypeLabel: typeDef?.label } : {}),
                elements,
                customFields,
                settings,
            });
            applyTemplate(updated);
            toast.success('Template saved');
            return updated;
        } catch (e) {
            toast.error(apiErrorMessage(e, 'Could not save'), { duration: apiErrorCode(e) === 'TEMPLATE_CHANGED' ? 8000 : 4000 });
            return null;
        } finally {
            setSaving(false);
        }
    };

    const openPreview = async () => {
        if (!tpl) return;
        setPreview({ blob: null, error: null, warnings: [] });
        try {
            const out = await certificateAdminApi.preview({ templateId: tpl.id, elements, customFields, settings });
            setPreview({ blob: out.blob, error: null, warnings: out.warnings });
        } catch (e) {
            setPreview({ blob: null, error: await blobErrorMessage(e, 'The preview could not be rendered'), warnings: [] });
        }
    };

    const activate = async () => {
        if (!tpl) return;
        const saved = dirty ? await save() : tpl;
        if (!saved) return;
        try {
            applyTemplate(await certificateAdminApi.setTemplateStatus(saved.id, 'active'));
            toast.success('Template activated — it can now be used to issue certificates');
        } catch (e) { toast.error(apiErrorMessage(e, 'Could not activate')); }
    };

    const uploadAsset = async (file: File, forElement?: string) => {
        if (!tpl) return;
        setUploading(true);
        try {
            const asset = await certificateAdminApi.addAsset(tpl.id, file);
            setTpl(t => (t ? { ...t, assets: [...t.assets, asset] } : t));
            if (forElement) change(forElement, { assetId: asset.id } as Partial<CertificateElement>);
            return asset;
        } catch (e) {
            toast.error(apiErrorMessage(e, 'Could not upload the image'));
            return null;
        } finally { setUploading(false); }
    };

    const addImage = async (file: File) => {
        const asset = await uploadAsset(file);
        if (!asset || !tpl) return;
        const ratio = asset.height / asset.width;
        const width = 0.2;
        const height = Math.min(0.3, (width * tpl.pageWidth * ratio) / tpl.pageHeight);
        add({ id: newId(), name: 'Signature', type: 'image', assetId: asset.id, x: 0.4, y: 0.65, width, height, rotation: 0, opacity: 1 });
    };

    const replaceBackground = async (file: File) => {
        if (!tpl) return;
        if (dirty) { toast.error('Save your changes before replacing the design'); return; }
        try {
            const out = await certificateAdminApi.replaceBackground(tpl.id, tpl.revision, file);
            out.warnings.forEach(w => toast(w, { icon: '⚠️', duration: 7000 }));
            applyTemplate(out.template);
            toast.success('Design replaced. Certificates already issued keep the old design.');
        } catch (e) { toast.error(apiErrorMessage(e, 'Could not replace the design')); }
    };

    const removeAsset = async (assetId: string) => {
        if (!tpl) return;
        if (elements.some(e => e.type === 'image' && e.assetId === assetId)) { toast.error('Remove this image from the certificate first'); return; }
        try {
            await certificateAdminApi.removeAsset(tpl.id, assetId);
            setTpl(t => (t ? { ...t, assets: t.assets.filter(a => a.id !== assetId) } : t));
        } catch (e) { toast.error(apiErrorMessage(e, 'Could not remove the image')); }
    };

    if (error) return <div className="max-w-3xl mx-auto px-4 py-16 text-center text-gray-700 dark:text-gray-300" role="alert">{error}</div>;
    if (!meta || !tpl) return <div className="max-w-[1400px] mx-auto px-4 py-8"><div className="h-[60vh] bg-gray-100 dark:bg-gray-800/60 rounded-2xl animate-pulse" role="status" aria-label="Loading" /></div>;

    const elWarnings = selected ? [
        ...(report.truncated.has(selected.id) ? ['With the sample data this text does not fit and is shortened. Make the box larger or the text smaller.'] : []),
        ...(report.shrunk.has(selected.id) && !report.truncated.has(selected.id) ? ['The text is shrunk to fit the box.'] : []),
        ...(!insidePage(selected, tpl.pageWidth, tpl.pageHeight) ? ['This element extends outside the certificate.'] : []),
    ] : [];
    const archived = tpl.status === 'archived';

    return (
        <div className="max-w-[1500px] mx-auto px-4 sm:px-6 py-6">
            <div className="flex flex-wrap items-center gap-3 mb-4">
                <Link href="/admin/certificates" className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800" aria-label="Back to templates"><ArrowLeft className="w-5 h-5" /></Link>
                <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                        <h1 className="text-xl font-bold text-gray-900 dark:text-white truncate">{info.name || 'Untitled template'}</h1>
                        <TemplateStatusBadge status={tpl.status} />
                        {dirty && <span className="text-xs font-medium text-amber-600">Unsaved changes</span>}
                    </div>
                    <p className="text-xs text-gray-500">{tpl.backgroundType.toUpperCase()} design · {Math.round(tpl.pageWidth)} × {Math.round(tpl.pageHeight)} pt · {tpl.orientation} · revision {tpl.revision}</p>
                </div>
                <button type="button" className={secondaryBtn} onClick={openPreview}><Eye className="w-4 h-4" aria-hidden="true" /> Preview PDF</button>
                {(tpl.status === 'draft' || tpl.status === 'inactive') && <button type="button" className={secondaryBtn} onClick={activate}><Power className="w-4 h-4" aria-hidden="true" /> Activate</button>}
                <button type="button" className={primaryBtn} onClick={save} disabled={!dirty || saving || archived}><Save className="w-4 h-4" aria-hidden="true" /> {saving ? 'Saving…' : 'Save'}</button>
            </div>

            <div className="grid lg:grid-cols-[1fr_340px] gap-5">
                <div className="min-w-0 space-y-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                        <button type="button" className={`${secondaryBtn} px-3 py-1.5`} onClick={() => add(textElement('Your text', 'Text', meta))}><Type className="w-4 h-4" aria-hidden="true" /> Text</button>
                        <select aria-label="Add a variable" className={`${inputCls} w-auto py-1.5`} value="" onChange={e => {
                            const key = e.target.value;
                            if (!key) return;
                            const label = meta.variables.find(v => v.key === key)?.label ?? customFields.find(f => f.key === key)?.label ?? key;
                            add(textElement(`{{${key}}}`, label, meta, 0.3 + (elements.length % 6) * 0.08));
                        }}>
                            <option value="">+ Variable…</option>
                            {meta.variables.filter(v => v.key !== 'verification_url').map(v => <option key={v.key} value={v.key}>{v.label}</option>)}
                            {customFields.map(f => <option key={f.key} value={f.key}>{f.label} (custom)</option>)}
                        </select>
                        <button type="button" className={`${secondaryBtn} px-3 py-1.5`} onClick={() => {
                            const side = 90; // points
                            add({ id: newId(), name: 'QR code', type: 'qr', x: Math.max(0, 1 - (side + 30) / tpl.pageWidth), y: Math.max(0, 1 - (side + 30) / tpl.pageHeight), width: side / tpl.pageWidth, height: side / tpl.pageHeight, rotation: 0, opacity: 1, color: '#000000', background: 'white' });
                        }}><QrCode className="w-4 h-4" aria-hidden="true" /> QR code</button>
                        <label className={`${secondaryBtn} px-3 py-1.5 cursor-pointer`}>
                            <ImageIcon className="w-4 h-4" aria-hidden="true" /> Signature / logo
                            <input type="file" accept="image/png,image/jpeg" className="sr-only" onChange={e => { const f = e.target.files?.[0]; if (f) addImage(f); e.target.value = ''; }} />
                        </label>
                        <div className="flex-1" />
                        <label className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
                            <input type="checkbox" checked={showSample} onChange={e => setShowSample(e.target.checked)} className="rounded" /> Show sample student data
                        </label>
                    </div>
                    <div className="bg-gray-100 dark:bg-gray-950 rounded-2xl p-4 sm:p-6">
                        <EditorStage
                            pageWidth={tpl.pageWidth} pageHeight={tpl.pageHeight} background={background} elements={elements} values={values}
                            fonts={meta.fonts} fontsReady={fontsReady} images={images} selectedId={selectedId}
                            onSelect={id => { setSelectedId(id); if (id) setPanel('element'); }} onChange={change} onReport={onReport}
                        />
                    </div>
                    <p className="text-xs text-gray-500">Drag to move, drag the corner to resize, arrow keys to nudge (Shift for bigger steps), Delete to remove. The pink line appears when an element is centred.</p>
                </div>

                <aside className={`${cardCls} p-4 h-fit lg:sticky lg:top-20`}>
                    <div role="tablist" className="flex gap-1 mb-4 border-b border-gray-200 dark:border-gray-800">
                        {(['element', 'template'] as const).map(p => (
                            <button key={p} type="button" role="tab" aria-selected={panel === p} onClick={() => setPanel(p)}
                                className={`px-3 py-2 text-sm font-semibold border-b-2 -mb-px ${panel === p ? 'border-blue-600 text-blue-700 dark:text-blue-300' : 'border-transparent text-gray-500'}`}>
                                {p === 'element' ? 'Element' : 'Template'}
                            </button>
                        ))}
                    </div>
                    {panel === 'element' ? (
                        selected ? (
                            <ElementInspector
                                element={selected} meta={meta} customFields={customFields} assets={tpl.assets} warnings={elWarnings} uploading={uploading}
                                onChange={patch => change(selected.id, patch)}
                                onDelete={() => remove(selected.id)}
                                onDuplicate={() => add({ ...selected, id: newId(), name: `${selected.name || selected.type} copy`, x: Math.min(selected.x + 0.02, 1 - selected.width), y: Math.min(selected.y + 0.02, 1 - selected.height) })}
                                onMove={dir => setElements(list => {
                                    const i = list.findIndex(e => e.id === selected.id);
                                    const j = i + dir;
                                    if (i < 0 || j < 0 || j >= list.length) return list;
                                    const next = [...list];
                                    [next[i], next[j]] = [next[j], next[i]];
                                    setDirty(true);
                                    return next;
                                })}
                                onUploadAsset={f => uploadAsset(f, selected.id)}
                            />
                        ) : (
                            <div className="text-sm text-gray-500 space-y-3">
                                <p>Select an element on the certificate, or add one with the buttons above.</p>
                                {elements.length > 0 && (
                                    <ul className="space-y-1">
                                        {[...elements].reverse().map(e => (
                                            <li key={e.id}><button type="button" onClick={() => setSelectedId(e.id)} className="w-full text-left px-2 py-1.5 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-300 flex items-center gap-2">
                                                {e.type === 'text' ? <Type className="w-3.5 h-3.5" aria-hidden="true" /> : e.type === 'qr' ? <QrCode className="w-3.5 h-3.5" aria-hidden="true" /> : <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />}
                                                <span className="truncate">{e.name || (e.type === 'text' ? e.content : e.type)}</span>
                                            </button></li>
                                        ))}
                                    </ul>
                                )}
                            </div>
                        )
                    ) : (
                        <TemplateSettings
                            meta={meta} tpl={tpl} info={info} settings={settings} customFields={customFields} archived={archived}
                            onInfo={p => { setInfo(i => ({ ...i, ...p })); setDirty(true); }}
                            onSettings={p => { setSettings(s => ({ ...s, ...p })); setDirty(true); }}
                            onCustomFields={f => { setCustomFields(f); setDirty(true); }}
                            onReplaceBackground={replaceBackground}
                            onRemoveAsset={removeAsset}
                        />
                    )}
                </aside>
            </div>

            <PdfPreviewModal
                open={!!preview}
                onClose={() => setPreview(null)}
                title="Preview with sample data"
                description="Rendered by the certificate engine from the current (unsaved) layout. Nothing is issued."
                blob={preview?.blob}
                loading={!!preview && !preview.blob && !preview.error}
                error={preview?.error}
                warnings={preview?.warnings}
                fileName="certificate-preview.pdf"
            />
        </div>
    );
}

function TemplateSettings({ meta, tpl, info, settings, customFields, archived, onInfo, onSettings, onCustomFields, onReplaceBackground, onRemoveAsset }: {
    meta: CertificateMeta;
    tpl: TemplateDetail;
    info: { name: string; description: string; certificateType: string };
    settings: { date_format: string; organization_name: string | null };
    customFields: CustomField[];
    archived: boolean;
    onInfo: (p: Partial<{ name: string; description: string; certificateType: string }>) => void;
    onSettings: (p: Partial<{ date_format: string; organization_name: string | null }>) => void;
    onCustomFields: (f: CustomField[]) => void;
    onReplaceBackground: (f: File) => void;
    onRemoveAsset: (id: string) => void;
}) {
    const setField = (i: number, patch: Partial<CustomField>) => onCustomFields(customFields.map((f, j) => (j === i ? { ...f, ...patch } : f)));
    return (
        <div className="space-y-4 text-sm">
            <div>
                <label htmlFor="ts-name" className={labelCls}>Name</label>
                <input id="ts-name" value={info.name} maxLength={120} disabled={archived} onChange={e => onInfo({ name: e.target.value })} className={inputCls} />
            </div>
            <div>
                <label htmlFor="ts-desc" className={labelCls}>Description</label>
                <textarea id="ts-desc" rows={2} value={info.description} maxLength={1000} disabled={archived} onChange={e => onInfo({ description: e.target.value })} className={inputCls} />
            </div>
            <div>
                <label htmlFor="ts-type" className={labelCls}>Certificate type</label>
                <select id="ts-type" value={info.certificateType} disabled={archived} onChange={e => onInfo({ certificateType: e.target.value })} className={inputCls}>
                    {!meta.types.some(t => t.key === info.certificateType) && <option value={info.certificateType}>{tpl.certificateTypeLabel}</option>}
                    {meta.types.map(t => <option key={t.key} value={t.key}>{t.label}</option>)}
                </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
                <div>
                    <label htmlFor="ts-date" className={labelCls}>Date format</label>
                    <select id="ts-date" value={settings.date_format} onChange={e => onSettings({ date_format: e.target.value })} className={inputCls}>
                        {meta.dateFormats.map(f => <option key={f} value={f}>{f}</option>)}
                    </select>
                </div>
                <div>
                    <label htmlFor="ts-org" className={labelCls}>Organization</label>
                    <input id="ts-org" value={settings.organization_name ?? ''} maxLength={120} placeholder="Platform default" onChange={e => onSettings({ organization_name: e.target.value || null })} className={inputCls} />
                </div>
            </div>

            <div>
                <div className="flex items-center justify-between mb-1.5">
                    <span className={labelCls + ' mb-0'}>Custom fields</span>
                    <button type="button" disabled={customFields.length >= 20} className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600" onClick={() => onCustomFields([...customFields, { key: `field_${customFields.length + 1}`, label: 'New field', required: false, default_value: '', max_length: 120 }])}><Plus className="w-3.5 h-3.5" aria-hidden="true" /> Add</button>
                </div>
                <p className="text-xs text-gray-500 mb-2">Extra details entered when issuing, used as <code>{'{{key}}'}</code> (e.g. grade, project title).</p>
                <div className="space-y-2">
                    {customFields.map((f, i) => (
                        <div key={i} className="p-2 rounded-lg border border-gray-200 dark:border-gray-700 space-y-1.5">
                            <div className="flex gap-1.5">
                                <input aria-label="Label" value={f.label} maxLength={80} onChange={e => setField(i, { label: e.target.value })} className={`${inputCls} py-1.5`} placeholder="Label" />
                                <button type="button" onClick={() => onCustomFields(customFields.filter((_, j) => j !== i))} className="p-1.5 text-gray-400 hover:text-red-600" aria-label={`Remove ${f.label}`}><Trash2 className="w-4 h-4" /></button>
                            </div>
                            <div className="flex gap-1.5 items-center">
                                <Variable className="w-3.5 h-3.5 text-gray-400 shrink-0" aria-hidden="true" />
                                <input aria-label="Key" value={f.key} maxLength={40} onChange={e => setField(i, { key: e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '_') })} className={`${inputCls} py-1.5 font-mono text-xs`} />
                            </div>
                            <input aria-label="Default value" value={f.default_value} onChange={e => setField(i, { default_value: e.target.value })} className={`${inputCls} py-1.5`} placeholder="Default value (optional)" />
                            <label className="flex items-center gap-2 text-xs text-gray-600 dark:text-gray-400"><input type="checkbox" checked={f.required} onChange={e => setField(i, { required: e.target.checked })} className="rounded" /> Required when issuing</label>
                        </div>
                    ))}
                </div>
            </div>

            <div className="pt-3 border-t border-gray-100 dark:border-gray-800">
                <span className={labelCls}>Design</span>
                <p className="text-xs text-gray-500 truncate" title={tpl.background.fileName}>{tpl.background.fileName} · {tpl.background.width} × {tpl.background.height}{tpl.backgroundType === 'pdf' ? ' pt' : ' px'}</p>
                {!archived && (
                    <label className={`${secondaryBtn} mt-2 cursor-pointer w-full`}>
                        <Upload className="w-4 h-4" aria-hidden="true" /> Replace design
                        <input type="file" accept="application/pdf,image/png,image/jpeg" className="sr-only" onChange={e => { const f = e.target.files?.[0]; if (f) onReplaceBackground(f); e.target.value = ''; }} />
                    </label>
                )}
                <p className="mt-1 text-xs text-gray-500">Issued certificates keep the design they were made with.</p>
            </div>

            {tpl.assets.length > 0 && (
                <div className="pt-3 border-t border-gray-100 dark:border-gray-800">
                    <span className={labelCls}>Images</span>
                    <ul className="space-y-1">
                        {tpl.assets.map(a => (
                            <li key={a.id} className="flex items-center gap-2 text-xs text-gray-600 dark:text-gray-400">
                                <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" /><span className="truncate flex-1">{a.fileName}</span>
                                <button type="button" onClick={() => onRemoveAsset(a.id)} className="p-1 text-gray-400 hover:text-red-600" aria-label={`Remove ${a.fileName}`}><Trash2 className="w-3.5 h-3.5" /></button>
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </div>
    );
}
