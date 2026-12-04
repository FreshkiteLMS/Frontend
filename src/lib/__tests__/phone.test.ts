import { describe, expect, it } from 'vitest';
import { buildPhone } from '../phone';

describe('buildPhone', () => {
    it('builds E.164 for Indian numbers, ignoring separators and a trunk 0', () => {
        expect(buildPhone('91', '98765 43210')).toEqual({ phone: '+919876543210' });
        expect(buildPhone('91', '098765-43210')).toEqual({ phone: '+919876543210' });
    });

    it('rejects empty, non-digit and invalid Indian numbers', () => {
        expect(buildPhone('91', '  ')).toEqual({ error: 'Mobile number is required' });
        expect(buildPhone('91', '98765abcde')).toHaveProperty('error');
        expect(buildPhone('91', '5876543210')).toHaveProperty('error');
        expect(buildPhone('91', '987654321')).toHaveProperty('error');
    });

    it('checks other countries against E.164 length limits', () => {
        expect(buildPhone('1', '415 555 2671')).toEqual({ phone: '+14155552671' });
        expect(buildPhone('44', '123')).toHaveProperty('error');
        expect(buildPhone('971', '1234567890123')).toHaveProperty('error');
    });
});
