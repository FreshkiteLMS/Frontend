import { describe, expect, test } from 'vitest';
import { checkFile, describeActivity, quickStatusOptions, safeInternalLink } from '../support';

describe('support helpers', () => {
    test('notification deep links are followed only for same-site paths', () => {
        expect(safeInternalLink('/support/tickets/LMS-10001')).toBe('/support/tickets/LMS-10001');
        expect(safeInternalLink('//evil.example/x')).toBeNull();
        expect(safeInternalLink('https://evil.example')).toBeNull();
        expect(safeInternalLink('javascript:alert(1)')).toBeNull();
        expect(safeInternalLink('/a/../../b')).toBeNull();
        expect(safeInternalLink(42)).toBeNull();
    });

    test('client-side file checks mirror the server limits', () => {
        expect(checkFile({ name: 'a.png', type: 'image/png', size: 1000 })).toBeNull();
        expect(checkFile({ name: 'a.pdf', type: 'application/pdf', size: 1000 })).toBeNull();
        expect(checkFile({ name: 'a.svg', type: 'image/svg+xml', size: 1000 })).toMatch(/only PNG/);
        expect(checkFile({ name: 'big.png', type: 'image/png', size: 6 * 1024 * 1024 })).toMatch(/larger than 5 MB/);
    });

    test('quick status options never offer ASSIGNED/OPEN, and agents cannot close', () => {
        expect(quickStatusOptions('IN_PROGRESS', 'manager')).toContain('CLOSED');
        expect(quickStatusOptions('IN_PROGRESS', 'agent')).not.toContain('CLOSED');
        expect(quickStatusOptions('CLOSED', 'agent')).toEqual([]);
        for (const s of ['OPEN', 'ASSIGNED', 'REOPENED'] as const) {
            expect(quickStatusOptions(s, 'manager')).not.toContain('ASSIGNED');
            expect(quickStatusOptions(s, 'manager')).not.toContain('OPEN');
        }
    });

    test('history lines speak to the reader', () => {
        const a = { id: '1', action: 'status_changed' as const, from: 'IN_PROGRESS', to: 'WAITING_FOR_USER', actor: 'Support team', comment: null, createdAt: '' };
        expect(describeActivity(a, 'user')).toBe('Support team changed the status to Needs your reply');
        expect(describeActivity(a, 'staff')).toBe('Support team changed the status to Waiting for user');
        expect(describeActivity({ ...a, action: 'assigned', from: null, to: 'Rahul' }, 'user')).toBe('Assigned to Rahul');
    });
});
