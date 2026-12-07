"use client";

import { use } from 'react';
import { Header } from '@/components/layout/header';
import { TemplateEditor } from '@/components/certificates/admin/template-editor';

export default function CertificateTemplateEditorPage({ params }: { params: Promise<{ templateId: string }> }) {
    const { templateId } = use(params);
    return (
        <>
            <Header />
            <TemplateEditor templateId={decodeURIComponent(templateId)} />
        </>
    );
}
