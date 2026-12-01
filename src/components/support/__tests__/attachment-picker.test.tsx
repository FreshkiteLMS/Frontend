import { afterEach, beforeAll, describe, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { AttachmentPicker } from '../shared';

afterEach(cleanup);
beforeAll(() => {
    // jsdom has no object URLs.
    Object.assign(URL, { createObjectURL: vi.fn(() => 'blob:preview'), revokeObjectURL: vi.fn() });
});

function Harness() {
    const [files, setFiles] = useState<File[]>([]);
    return <AttachmentPicker files={files} onChange={setFiles} max={2} />;
}

const input = () => document.querySelector('input[type="file"]') as HTMLInputElement;
const pick = (...files: File[]) => fireEvent.change(input(), { target: { files } });

describe('AttachmentPicker', () => {
    test('previews images, lets the user remove them, and rejects unsupported files', () => {
        render(<Harness />);
        pick(new File(['x'], 'shot.png', { type: 'image/png' }), new File(['x'], 'notes.exe', { type: 'application/x-msdownload' }));
        expect(screen.getByAltText('Preview of shot.png')).toBeTruthy();
        expect(screen.getByRole('alert').textContent).toMatch(/only PNG, JPG, GIF, WebP or PDF/);
        fireEvent.click(screen.getByRole('button', { name: 'Remove shot.png' }));
        expect(screen.queryByAltText('Preview of shot.png')).toBeNull();
    });

    test('stops at the maximum number of files', () => {
        render(<Harness />);
        pick(new File(['a'], 'a.png', { type: 'image/png' }), new File(['b'], 'b.pdf', { type: 'application/pdf' }), new File(['c'], 'c.png', { type: 'image/png' }));
        expect(screen.getAllByRole('button', { name: /^Remove / })).toHaveLength(2);
        expect(screen.getByRole('alert').textContent).toMatch(/up to 2 files/);
    });
});
