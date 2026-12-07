"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';
import type { CertificateElement, FontFamily } from '@/types/certificates';
import { drawElements, insidePage, type DrawReport } from '@/lib/certificate-layout';

/**
 * The editor canvas: the certificate at its real proportions, the uploaded
 * design underneath (an image, or page 1 of the PDF drawn with pdf.js), the
 * elements drawn on a canvas with the same layout rules as the PDF engine,
 * and transparent boxes on top for selecting, moving and resizing.
 */
export function EditorStage({
    pageWidth, pageHeight, background, elements, values, fonts, fontsReady, images, selectedId, onSelect, onChange, onReport,
}: {
    pageWidth: number;
    pageHeight: number;
    background: { type: 'image' | 'pdf'; blob: Blob } | null;
    elements: CertificateElement[];
    values: Record<string, string> | null;
    fonts: FontFamily[];
    fontsReady: boolean;
    images: Map<string, HTMLImageElement>;
    selectedId: string | null;
    onSelect: (id: string | null) => void;
    onChange: (id: string, patch: Partial<CertificateElement>) => void;
    onReport: (r: DrawReport) => void;
}) {
    const wrapRef = useRef<HTMLDivElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const bgCanvasRef = useRef<HTMLCanvasElement>(null);
    const [stageW, setStageW] = useState(0);
    const stageH = stageW * (pageHeight / pageWidth);
    const [bgUrl, setBgUrl] = useState<string | null>(null);
    const [bgError, setBgError] = useState<string | null>(null);
    const [bgLoading, setBgLoading] = useState(true);
    const [guide, setGuide] = useState<{ v: boolean; h: boolean }>({ v: false, h: false });

    // Fit the page to the available width.
    useLayoutEffect(() => {
        const el = wrapRef.current;
        if (!el) return;
        const ro = new ResizeObserver(() => setStageW(Math.max(200, Math.floor(el.clientWidth))));
        ro.observe(el);
        setStageW(Math.max(200, Math.floor(el.clientWidth)));
        return () => ro.disconnect();
    }, []);

    // Image backgrounds: an object URL.
    useEffect(() => {
        if (!background || background.type !== 'image') { setBgUrl(null); return; }
        const u = URL.createObjectURL(background.blob);
        setBgUrl(u);
        setBgLoading(false);
        return () => URL.revokeObjectURL(u);
    }, [background]);

    // PDF backgrounds: render page 1 with pdf.js at the stage's pixel size.
    useEffect(() => {
        if (!background || background.type !== 'pdf' || !stageW) return;
        let cancelled = false;
        let task: { cancel: () => void } | null = null;
        setBgLoading(true);
        (async () => {
            try {
                const pdfjs = await import('pdfjs-dist');
                pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString();
                const doc = await pdfjs.getDocument({ data: new Uint8Array(await background.blob.arrayBuffer()) }).promise;
                const page = await doc.getPage(1);
                const dpr = Math.min(window.devicePixelRatio || 1, 2);
                const base = page.getViewport({ scale: 1 });
                const viewport = page.getViewport({ scale: (stageW / base.width) * dpr });
                const canvas = bgCanvasRef.current;
                if (!canvas || cancelled) return;
                canvas.width = Math.floor(viewport.width);
                canvas.height = Math.floor(viewport.height);
                const render = page.render({ canvas, canvasContext: canvas.getContext('2d')!, viewport });
                task = render;
                await render.promise;
                if (!cancelled) { setBgLoading(false); setBgError(null); }
            } catch (e) {
                if (!cancelled && (e as Error)?.name !== 'RenderingCancelledException') { setBgError('The PDF design could not be displayed in the editor. The generated certificate still uses it — check with Preview PDF.'); setBgLoading(false); }
            }
        })();
        return () => { cancelled = true; task?.cancel(); };
    }, [background, stageW]);

    // Elements.
    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas || !stageW) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.floor(stageW * dpr);
        canvas.height = Math.floor(stageH * dpr);
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        const report = drawElements(ctx, { pageWidth, pageHeight, scale: (stageW / pageWidth) * dpr, elements, values, fonts, images });
        onReport(report);
    }, [stageW, stageH, pageWidth, pageHeight, elements, values, fonts, fontsReady, images, onReport]);

    /* ── Dragging and resizing ── */
    const drag = useRef<{ id: string; mode: 'move' | 'resize'; startX: number; startY: number; orig: CertificateElement } | null>(null);

    const onPointerDown = (e: React.PointerEvent, el: CertificateElement, mode: 'move' | 'resize') => {
        e.stopPropagation();
        e.preventDefault();
        onSelect(el.id);
        (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
        drag.current = { id: el.id, mode, startX: e.clientX, startY: e.clientY, orig: el };
    };

    const onPointerMove = useCallback((e: React.PointerEvent) => {
        const d = drag.current;
        if (!d || !stageW) return;
        const dx = (e.clientX - d.startX) / stageW;
        const dy = (e.clientY - d.startY) / stageH;
        const o = d.orig;
        if (d.mode === 'move') {
            let x = Math.min(Math.max(0, o.x + dx), 1 - o.width);
            let y = Math.min(Math.max(0, o.y + dy), 1 - o.height);
            // Snap the centre to the page's centre lines.
            const snapV = Math.abs(x + o.width / 2 - 0.5) < 0.006;
            const snapH = Math.abs(y + o.height / 2 - 0.5) < 0.006;
            if (snapV) x = 0.5 - o.width / 2;
            if (snapH) y = 0.5 - o.height / 2;
            setGuide({ v: snapV, h: snapH });
            onChange(d.id, { x: round(x), y: round(y) });
        } else {
            const width = Math.min(Math.max(0.01, o.width + dx), 1 - o.x);
            const height = Math.min(Math.max(0.01, o.height + dy), 1 - o.y);
            if (o.type === 'qr') {
                // Keep QR boxes square on the page.
                const side = Math.min(width * pageWidth, height * pageHeight);
                onChange(d.id, { width: round(side / pageWidth), height: round(side / pageHeight) });
            } else onChange(d.id, { width: round(width), height: round(height) });
        }
    }, [stageW, stageH, onChange, pageWidth, pageHeight]);

    const onPointerUp = () => { drag.current = null; setGuide({ v: false, h: false }); };

    return (
        <div ref={wrapRef} className="w-full">
            <div
                className="relative mx-auto shadow-lg ring-1 ring-gray-200 dark:ring-gray-700 bg-white select-none touch-none"
                style={{ width: stageW, height: stageH }}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerDown={() => onSelect(null)}
            >
                {background?.type === 'image' && bgUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={bgUrl} alt="" className="absolute inset-0 w-full h-full pointer-events-none" style={{ objectFit: 'fill' }} draggable={false} />
                )}
                {background?.type === 'pdf' && <canvas ref={bgCanvasRef} className="absolute inset-0 w-full h-full pointer-events-none" aria-hidden="true" />}
                <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none" aria-hidden="true" />
                {guide.v && <div className="absolute top-0 bottom-0 left-1/2 w-px bg-pink-500 pointer-events-none" aria-hidden="true" />}
                {guide.h && <div className="absolute left-0 right-0 top-1/2 h-px bg-pink-500 pointer-events-none" aria-hidden="true" />}
                {(bgLoading && background) && (
                    <div className="absolute inset-0 flex items-center justify-center text-sm text-gray-500 pointer-events-none"><Loader2 className="w-5 h-5 animate-spin mr-2" aria-hidden="true" />Loading design…</div>
                )}
                {bgError && <p className="absolute bottom-2 left-2 right-2 text-xs bg-amber-50 text-amber-800 p-2 rounded" role="status">{bgError}</p>}

                {elements.map(el => {
                    const selected = el.id === selectedId;
                    const outside = !insidePage(el, pageWidth, pageHeight);
                    return (
                        <div
                            key={el.id}
                            role="button"
                            tabIndex={-1}
                            aria-label={el.name || el.type}
                            onPointerDown={e => onPointerDown(e, el, 'move')}
                            className={`absolute cursor-move ${selected ? 'ring-2 ring-blue-500' : 'hover:ring-1 hover:ring-blue-400/70 ring-dashed'} ${outside ? 'ring-2 ring-red-500' : ''}`}
                            style={{
                                left: el.x * stageW, top: el.y * stageH, width: el.width * stageW, height: el.height * stageH,
                                transform: el.rotation ? `rotate(${el.rotation}deg)` : undefined,
                                outline: selected ? undefined : '1px dashed rgba(59,130,246,0.25)',
                            }}
                        >
                            {selected && (
                                <span
                                    onPointerDown={e => onPointerDown(e, el, 'resize')}
                                    className="absolute -right-1.5 -bottom-1.5 w-3 h-3 bg-white border-2 border-blue-500 rounded-sm cursor-nwse-resize"
                                    aria-hidden="true"
                                />
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

const round = (n: number) => Math.round(n * 10000) / 10000;
