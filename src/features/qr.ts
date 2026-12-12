import qrcode from 'qrcode-generator';

/** UTF-8 encoder (works in every JS engine, including Hermes, without TextEncoder). */
export function utf8Bytes(s: string): number[] {
  const out: number[] = [];
  for (const ch of s) {
    let cp = ch.codePointAt(0)!;
    if (cp >= 0xd800 && cp <= 0xdfff) cp = 0xfffd; // lone surrogate
    if (cp < 0x80) out.push(cp);
    else if (cp < 0x800) out.push(0xc0 | (cp >> 6), 0x80 | (cp & 63));
    else if (cp < 0x10000) out.push(0xe0 | (cp >> 12), 0x80 | ((cp >> 6) & 63), 0x80 | (cp & 63));
    else out.push(0xf0 | (cp >> 18), 0x80 | ((cp >> 12) & 63), 0x80 | ((cp >> 6) & 63), 0x80 | (cp & 63));
  }
  return out;
}

// Encode text as UTF-8 so Arabic, emoji and accented characters survive.
// (Both the CommonJS and ESM builds of qrcode-generator read this property when adding data.)
qrcode.stringToBytes = utf8Bytes;

export type QRType = 'text' | 'url' | 'phone' | 'email' | 'wifi' | 'contact' | 'sms' | 'location';

export const QR_TYPES: readonly { value: QRType; label: string; icon: string }[] = [
  { value: 'text', label: 'Text', icon: 'text' },
  { value: 'url', label: 'Website', icon: 'globe-outline' },
  { value: 'phone', label: 'Phone', icon: 'call-outline' },
  { value: 'email', label: 'Email', icon: 'mail-outline' },
  { value: 'wifi', label: 'Wi-Fi', icon: 'wifi' },
  { value: 'contact', label: 'Contact', icon: 'person-outline' },
  { value: 'sms', label: 'SMS', icon: 'chatbubble-outline' },
  { value: 'location', label: 'Location', icon: 'location-outline' },
];

export type Fields = Record<string, string>;
export type Errors = Record<string, string>;

/* ------------------------------------------------------------- Encoding */

export interface Matrix {
  size: number;
  isDark: (row: number, col: number) => boolean;
}

export type ECLevel = 'L' | 'M' | 'Q' | 'H';

/** Builds a QR matrix locally. Throws if the content is too long for any QR version. */
export function encode(content: string, ec: ECLevel = 'M'): Matrix {
  const qr = qrcode(0, ec);
  qr.addData(content, 'Byte');
  qr.make();
  const size = qr.getModuleCount();
  return { size, isDark: (r, c) => qr.isDark(r, c) };
}

/** Rough capacity check so we can show a friendly error instead of throwing. */
export function fitsInQR(content: string, ec: ECLevel = 'M'): boolean {
  try {
    encode(content, ec);
    return true;
  } catch {
    return false;
  }
}

/** Merges dark modules into horizontal runs → compact SVG path data. */
export function matrixToPath(m: Matrix): string {
  let d = '';
  for (let r = 0; r < m.size; r++) {
    let c = 0;
    while (c < m.size) {
      if (!m.isDark(r, c)) {
        c++;
        continue;
      }
      const start = c;
      while (c < m.size && m.isDark(r, c)) c++;
      d += `M${start} ${r}h${c - start}v1h-${c - start}z`;
    }
  }
  return d;
}

/* ---------------------------------------------------------- Payloads */

const escWifi = (s: string) => s.replace(/([\\;,:"])/g, '\\$1');
const escVCard = (s: string) => s.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1');

export function normalizeUrl(input: string): string {
  const s = input.trim();
  if (!s) return s;
  return /^[a-z][a-z0-9+.-]*:\/\//i.test(s) ? s : `https://${s}`;
}

export function isValidUrl(input: string): boolean {
  const m = /^(https?):\/\/([^/\s?#:]+)(:\d{1,5})?([/?#][^\s]*)?$/i.exec(input.trim());
  if (!m) return false;
  const host = m[2]!.toLowerCase();
  return host === 'localhost' || /^(\d{1,3}\.){3}\d{1,3}$/.test(host) || /^[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/i.test(host);
}

export const isValidEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s.trim());
export const isValidPhone = (s: string) => /^\+?[0-9 ()\-.]{4,20}$/.test(s.trim()) && s.replace(/\D/g, '').length >= 4;
const cleanPhone = (s: string) => s.trim().replace(/[\s()\-.]/g, '');

/** Validates the form for a type. */
export function validate(type: QRType, f: Fields): Errors {
  const e: Errors = {};
  const v = (k: string) => (f[k] ?? '').trim();
  switch (type) {
    case 'text':
      if (!v('text')) e.text = 'Enter some text.';
      break;
    case 'url':
      if (!v('url')) e.url = 'Enter a website address.';
      else if (!isValidUrl(normalizeUrl(v('url')))) e.url = 'That doesn’t look like a valid web address.';
      break;
    case 'phone':
      if (!isValidPhone(v('phone'))) e.phone = 'Enter a valid phone number.';
      break;
    case 'email':
      if (!isValidEmail(v('email'))) e.email = 'Enter a valid email address.';
      break;
    case 'wifi':
      if (!v('ssid')) e.ssid = 'Enter the network name.';
      if (f.security !== 'nopass' && !v('password')) e.password = 'Enter the password (or choose “None”).';
      break;
    case 'contact':
      if (!v('name')) e.name = 'Enter a name.';
      if (v('phone') && !isValidPhone(v('phone'))) e.phone = 'Enter a valid phone number.';
      if (v('email') && !isValidEmail(v('email'))) e.email = 'Enter a valid email address.';
      break;
    case 'sms':
      if (!isValidPhone(v('phone'))) e.phone = 'Enter a valid phone number.';
      break;
    case 'location': {
      const lat = Number(v('lat'));
      const lng = Number(v('lng'));
      if (!v('lat') || !Number.isFinite(lat) || lat < -90 || lat > 90) e.lat = 'Latitude must be between -90 and 90.';
      if (!v('lng') || !Number.isFinite(lng) || lng < -180 || lng > 180) e.lng = 'Longitude must be between -180 and 180.';
      break;
    }
  }
  return e;
}

/** Builds the standard payload string for a QR type (assumes valid fields). */
export function buildPayload(type: QRType, f: Fields): string {
  const v = (k: string) => (f[k] ?? '').trim();
  switch (type) {
    case 'text':
      return f.text ?? '';
    case 'url':
      return normalizeUrl(v('url'));
    case 'phone':
      return `tel:${cleanPhone(v('phone'))}`;
    case 'email': {
      const q = [v('subject') && `subject=${encodeURIComponent(v('subject'))}`, v('body') && `body=${encodeURIComponent(f.body ?? '')}`].filter(Boolean).join('&');
      return `mailto:${v('email')}${q ? `?${q}` : ''}`;
    }
    case 'wifi': {
      const sec = f.security === 'nopass' ? 'nopass' : f.security === 'WEP' ? 'WEP' : 'WPA';
      return `WIFI:T:${sec};S:${escWifi(v('ssid'))};${sec === 'nopass' ? '' : `P:${escWifi(f.password ?? '')};`}${f.hidden === 'true' ? 'H:true;' : ''};`;
    }
    case 'contact': {
      const lines = ['BEGIN:VCARD', 'VERSION:3.0', `FN:${escVCard(v('name'))}`];
      const [first, ...rest] = v('name').split(/\s+/);
      lines.push(`N:${escVCard(rest.join(' '))};${escVCard(first ?? '')};;;`);
      if (v('org')) lines.push(`ORG:${escVCard(v('org'))}`);
      if (v('phone')) lines.push(`TEL;TYPE=CELL:${cleanPhone(v('phone'))}`);
      if (v('email')) lines.push(`EMAIL:${v('email')}`);
      if (v('website')) lines.push(`URL:${normalizeUrl(v('website'))}`);
      lines.push('END:VCARD');
      return lines.join('\n');
    }
    case 'sms':
      return `SMSTO:${cleanPhone(v('phone'))}:${f.message ?? ''}`;
    case 'location':
      return `geo:${Number(v('lat'))},${Number(v('lng'))}`;
  }
}

/* --------------------------------------------------------- Detection */

export interface Detected {
  type: QRType;
  /** Human-readable summary lines. */
  summary: { label: string; value: string }[];
  /** A URI that can be opened (after confirmation), if any. */
  actionUri: string | null;
}

function unescapeWifi(s: string): string {
  return s.replace(/\\([\\;,:"])/g, '$1');
}

function wifiField(payload: string, key: string): string {
  const m = new RegExp(`(?:^|;)${key}:((?:\\\\.|[^;])*)`).exec(payload.replace(/^WIFI:/i, ''));
  return m ? unescapeWifi(m[1]!) : '';
}

export function detectType(raw: string): Detected {
  const s = raw.trim();
  const lower = s.toLowerCase();
  if (/^https?:\/\//i.test(s)) return { type: 'url', summary: [{ label: 'Website', value: s }], actionUri: isValidUrl(s) ? s : null };
  if (lower.startsWith('tel:')) return { type: 'phone', summary: [{ label: 'Phone', value: s.slice(4) }], actionUri: s };
  if (lower.startsWith('mailto:')) {
    const [addr, query = ''] = s.slice(7).split('?');
    const params = new Map(query.split('&').filter(Boolean).map((p) => { const [k, ...v] = p.split('='); return [k!.toLowerCase(), safeDecode(v.join('='))] as const; }));
    return {
      type: 'email',
      summary: [{ label: 'To', value: addr ?? '' }, ...(params.get('subject') ? [{ label: 'Subject', value: params.get('subject')! }] : []), ...(params.get('body') ? [{ label: 'Message', value: params.get('body')! }] : [])],
      actionUri: isValidEmail(addr ?? '') ? s : null,
    };
  }
  if (lower.startsWith('wifi:')) {
    const t = wifiField(s, 'T') || 'nopass';
    return {
      type: 'wifi',
      summary: [{ label: 'Network', value: wifiField(s, 'S') }, { label: 'Security', value: t === 'nopass' ? 'None' : t }, ...(wifiField(s, 'P') ? [{ label: 'Password', value: wifiField(s, 'P') }] : []), ...(wifiField(s, 'H') === 'true' ? [{ label: 'Hidden', value: 'Yes' }] : [])],
      actionUri: null,
    };
  }
  if (lower.startsWith('smsto:') || lower.startsWith('sms:')) {
    const body = s.replace(/^smsto:|^sms:/i, '');
    const idx = body.indexOf(':');
    const phone = idx === -1 ? body : body.slice(0, idx);
    const message = idx === -1 ? '' : body.slice(idx + 1);
    return { type: 'sms', summary: [{ label: 'To', value: phone }, ...(message ? [{ label: 'Message', value: message }] : [])], actionUri: `sms:${phone}${message ? `?body=${encodeURIComponent(message)}` : ''}` };
  }
  if (lower.startsWith('geo:')) {
    const m = /^geo:(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/i.exec(s);
    if (m) return { type: 'location', summary: [{ label: 'Latitude', value: m[1]! }, { label: 'Longitude', value: m[2]! }], actionUri: `geo:${m[1]},${m[2]}` };
  }
  if (lower.startsWith('begin:vcard')) {
    const get = (k: string) => new RegExp(`^${k}(?:;[^:]*)?:(.*)$`, 'im').exec(s)?.[1]?.replace(/\\([,;\\])/g, '$1').replace(/\\n/g, '\n').trim() ?? '';
    return {
      type: 'contact',
      summary: [{ label: 'Name', value: get('FN') }, ...(get('ORG') ? [{ label: 'Company', value: get('ORG') }] : []), ...(get('TEL') ? [{ label: 'Phone', value: get('TEL') }] : []), ...(get('EMAIL') ? [{ label: 'Email', value: get('EMAIL') }] : []), ...(get('URL') ? [{ label: 'Website', value: get('URL') }] : [])],
      actionUri: null,
    };
  }
  if (/^(www\.)[^\s]+\.[a-z]{2,}/i.test(s)) {
    const url = normalizeUrl(s);
    return { type: 'url', summary: [{ label: 'Website', value: url }], actionUri: isValidUrl(url) ? url : null };
  }
  return { type: 'text', summary: [{ label: 'Text', value: s }], actionUri: null };
}

function safeDecode(s: string): string {
  try {
    return decodeURIComponent(s.replace(/\+/g, ' '));
  } catch {
    return s;
  }
}

/** Only these schemes may be opened, and only after the user confirms. */
export function isSafeToOpen(uri: string | null): boolean {
  if (!uri) return false;
  return /^(https?:|tel:|mailto:|sms:|geo:)/i.test(uri) && !/[\s<>"]/.test(uri.replace(/\?body=.*$/, ''));
}

export function titleFor(type: QRType, f: Fields): string {
  const v = (k: string) => (f[k] ?? '').trim();
  switch (type) {
    case 'text':
      return v('text').slice(0, 40) || 'Text';
    case 'url':
      return normalizeUrl(v('url')).replace(/^https?:\/\//, '').slice(0, 40);
    case 'phone':
      return v('phone');
    case 'email':
      return v('email');
    case 'wifi':
      return `Wi-Fi: ${v('ssid')}`;
    case 'contact':
      return v('name');
    case 'sms':
      return `SMS to ${v('phone')}`;
    case 'location':
      return `${v('lat')}, ${v('lng')}`;
  }
}

/** WCAG relative-luminance contrast ratio between two hex colors. */
export function contrastRatio(a: string, b: string): number {
  const lum = (hex: string) => {
    const h = hex.replace('#', '');
    const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
    const [r, g, bl] = [0, 2, 4].map((i) => {
      const c = parseInt(full.slice(i, i + 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * bl!;
  };
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x! + 0.05) / (y! + 0.05);
}
