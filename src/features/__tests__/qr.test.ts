import { utf8Bytes, buildPayload, contrastRatio, detectType, encode, fitsInQR, isSafeToOpen, isValidUrl, matrixToPath, normalizeUrl, validate } from '../qr';

describe('encoding', () => {
  it('produces a square matrix with finder patterns', () => {
    const m = encode('https://example.com');
    expect(m.size).toBeGreaterThanOrEqual(21);
    // top-left finder pattern corner and its white separator
    expect(m.isDark(0, 0)).toBe(true);
    expect(m.isDark(0, 6)).toBe(true);
    expect(m.isDark(7, 7)).toBe(false);
  });
  it('encodes UTF-8 bytes correctly', () => {
    expect(utf8Bytes('A')).toEqual([0x41]);
    expect(utf8Bytes('é')).toEqual([0xc3, 0xa9]);
    expect(utf8Bytes('م')).toEqual([0xd9, 0x85]);
    expect(utf8Bytes('👋')).toEqual([0xf0, 0x9f, 0x91, 0x8b]);
  });
  it('encodes UTF-8 content', () => {
    expect(() => encode('مرحبا 👋')).not.toThrow();
  });
  it('rejects content that is too long', () => {
    expect(fitsInQR('x'.repeat(5000), 'H')).toBe(false);
    expect(fitsInQR('hello')).toBe(true);
  });
  it('builds compact SVG paths', () => {
    const d = matrixToPath({ size: 3, isDark: (r, c) => r === 1 && c < 2 });
    expect(d).toBe('M0 1h2v1h-2z');
  });
});

describe('payloads', () => {
  it('builds standard formats', () => {
    expect(buildPayload('url', { url: 'example.com/a' })).toBe('https://example.com/a');
    expect(buildPayload('phone', { phone: '+1 (555) 010-9999' })).toBe('tel:+15550109999');
    expect(buildPayload('email', { email: 'a@b.co', subject: 'Hi there', body: 'x&y' })).toBe('mailto:a@b.co?subject=Hi%20there&body=x%26y');
    expect(buildPayload('wifi', { ssid: 'My;Net', password: 'p:ss', security: 'WPA', hidden: 'false' })).toBe('WIFI:T:WPA;S:My\\;Net;P:p\\:ss;;');
    expect(buildPayload('wifi', { ssid: 'Open', security: 'nopass' })).toBe('WIFI:T:nopass;S:Open;;');
    expect(buildPayload('sms', { phone: '555 1234', message: 'On my way' })).toBe('SMSTO:5551234:On my way');
    expect(buildPayload('location', { lat: '30.0444', lng: '31.2357' })).toBe('geo:30.0444,31.2357');
    expect(buildPayload('contact', { name: 'Sara Ali', phone: '+20 100', email: 's@x.io', org: 'A, B' })).toBe(
      'BEGIN:VCARD\nVERSION:3.0\nFN:Sara Ali\nN:Ali;Sara;;;\nORG:A\\, B\nTEL;TYPE=CELL:+20100\nEMAIL:s@x.io\nEND:VCARD',
    );
  });
});

describe('validation', () => {
  it('validates each type', () => {
    expect(validate('url', { url: 'not a url' }).url).toBeDefined();
    expect(validate('url', { url: 'example.com' })).toEqual({});
    expect(validate('email', { email: 'bad@' }).email).toBeDefined();
    expect(validate('wifi', { ssid: 'x', security: 'WPA' }).password).toBeDefined();
    expect(validate('wifi', { ssid: 'x', security: 'nopass' })).toEqual({});
    expect(Object.keys(validate('location', { lat: '91', lng: '-200' }))).toEqual(['lat', 'lng']);
    expect(validate('contact', { name: '' }).name).toBeDefined();
  });
  it('checks URLs strictly', () => {
    expect(isValidUrl('https://sub.example.co.uk/path?q=1')).toBe(true);
    expect(isValidUrl('https://nodot')).toBe(false);
    expect(isValidUrl('javascript:alert(1)')).toBe(false);
    expect(normalizeUrl('ftp://x.com')).toBe('ftp://x.com');
  });
});

describe('detection', () => {
  it('round-trips generated payloads', () => {
    expect(detectType(buildPayload('wifi', { ssid: 'Home;5G', password: 'a,b', security: 'WPA' })).summary).toEqual([
      { label: 'Network', value: 'Home;5G' },
      { label: 'Security', value: 'WPA' },
      { label: 'Password', value: 'a,b' },
    ]);
    expect(detectType('SMSTO:555:hello:world').summary).toEqual([{ label: 'To', value: '555' }, { label: 'Message', value: 'hello:world' }]);
    expect(detectType('mailto:a@b.co?subject=Hi%20there').summary[1]).toEqual({ label: 'Subject', value: 'Hi there' });
    expect(detectType('geo:30.1,-31.2').type).toBe('location');
    expect(detectType('BEGIN:VCARD\nFN:Sara\nTEL;TYPE=CELL:+1\nEND:VCARD').summary).toEqual([{ label: 'Name', value: 'Sara' }, { label: 'Phone', value: '+1' }]);
    expect(detectType('www.example.com').actionUri).toBe('https://www.example.com');
    expect(detectType('just text').type).toBe('text');
  });
  it('only allows safe schemes to open', () => {
    expect(isSafeToOpen('https://example.com')).toBe(true);
    expect(isSafeToOpen('tel:+1555')).toBe(true);
    expect(isSafeToOpen('javascript:alert(1)')).toBe(false);
    expect(isSafeToOpen('file:///etc/passwd')).toBe(false);
    expect(isSafeToOpen('intent://x#Intent;end')).toBe(false);
    expect(isSafeToOpen(detectType('https://evil.example.com/a b').actionUri)).toBe(false);
  });
});

describe('contrast', () => {
  it('computes WCAG contrast', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21);
    expect(contrastRatio('#777777', '#888888')).toBeLessThan(1.5);
  });
});
