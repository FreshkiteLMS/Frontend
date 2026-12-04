/**
 * Sign-up mobile number helpers. Mirrors Backend/src/utils/phone.ts, which is
 * the authority: the server re-validates and stores the number in E.164.
 */

export interface CountryDialCode {
    code: string;   // digits only, e.g. "91"
    label: string;  // shown in the picker
}

export const COUNTRY_DIAL_CODES: CountryDialCode[] = [
    { code: '91', label: 'IN +91' },
    { code: '1', label: 'US/CA +1' },
    { code: '44', label: 'UK +44' },
    { code: '971', label: 'AE +971' },
    { code: '966', label: 'SA +966' },
    { code: '974', label: 'QA +974' },
    { code: '65', label: 'SG +65' },
    { code: '61', label: 'AU +61' },
    { code: '49', label: 'DE +49' },
    { code: '977', label: 'NP +977' },
    { code: '94', label: 'LK +94' },
    { code: '880', label: 'BD +880' },
];

export const DEFAULT_DIAL_CODE = '91';

/**
 * Builds the E.164 number from a dial code and the typed national number.
 * Returns an error message instead when it is not a plausible mobile number.
 */
export function buildPhone(dialCode: string, national: string): { phone: string } | { error: string } {
    let digits = national.replace(/[\s\-.()]/g, '');
    if (!digits) return { error: 'Mobile number is required' };
    if (!/^\d+$/.test(digits)) return { error: 'Mobile number can contain digits only' };
    digits = digits.replace(/^0+/, '');
    if (dialCode === '91') {
        if (!/^[6-9]\d{9}$/.test(digits)) return { error: 'Enter a valid 10-digit Indian mobile number' };
    } else {
        const total = dialCode.length + digits.length;
        if (total < 8 || total > 15) return { error: 'Enter a valid mobile number' };
    }
    return { phone: `+${dialCode}${digits}` };
}
