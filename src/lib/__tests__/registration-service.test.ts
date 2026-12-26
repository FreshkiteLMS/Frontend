import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { normalizePhone, validateRegistration } from '@/lib/marketing/registration';

const input = { fullName: '  Arjun  Kumar ', email: ' Arjun@Gmail.com', phoneNumber: '98765 43210', collegeName: 'GCE Cuddalore', branch: 'Civil Engineering' };

describe('validation', () => {
    test('normalizes good input', () => {
        expect(validateRegistration(input).data).toEqual({ fullName: 'Arjun Kumar', email: 'arjun@gmail.com', phoneNumber: '+919876543210', collegeName: 'GCE Cuddalore', branch: 'Civil Engineering' });
    });
    test('rejects bad input', () => {
        const { data, errors } = validateRegistration({ ...input, email: 'x', phoneNumber: '123' });
        expect(data).toBeNull();
        expect(Object.keys(errors).sort()).toEqual(['email', 'phoneNumber']);
        expect(normalizePhone('+91 12345')).toBeNull();
    });
});

describe('submitRegistration', () => {
    beforeEach(() => {
        vi.resetModules();
        vi.stubEnv('NEXT_PUBLIC_FIREBASE_PROJECT_ID', 'demo');
        vi.stubEnv('NEXT_PUBLIC_FIREBASE_API_KEY', 'key');
        vi.spyOn(console, 'error').mockImplementation(() => {});
    });
    afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });
    const load = () => import('@/lib/marketing/registration-service');
    const data = validateRegistration(input).data!;

    test('writes the registration and its email lock together', async () => {
        const fetchMock = vi.fn().mockResolvedValue(Response.json({}));
        vi.stubGlobal('fetch', fetchMock);
        await (await load()).submitRegistration(data);
        const { writes } = JSON.parse(fetchMock.mock.calls[0][1].body);
        expect(writes).toHaveLength(2);
        const id = writes[0].update.name.split('/').pop();
        expect(id).toMatch(/^[A-Za-z0-9]{20}$/);
        expect(writes[1].update.name).toMatch(/registrationEmails\/arjun@gmail\.com$/);
        expect(writes[1].update.fields.registrationId.stringValue).toBe(id);
    });

    test.each([[403, 'rejected'], [429, 'unavailable'], [503, 'unavailable'], [404, 'unknown']])('status %i is reported as %s', async (status, code) => {
        vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('', { status })));
        await expect((await load()).submitRegistration(data)).rejects.toMatchObject({ code });
    });

    test('a failed connection is a network error, and missing settings mean unavailable', async () => {
        vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('failed')));
        await expect((await load()).submitRegistration(data)).rejects.toMatchObject({ code: 'network' });
        vi.resetModules();
        vi.stubEnv('NEXT_PUBLIC_FIREBASE_API_KEY', '');
        const service = await load();
        expect(service.isRegistrationConfigured).toBe(false);
        await expect(service.submitRegistration(data)).rejects.toMatchObject({ code: 'unavailable' });
    });
});
