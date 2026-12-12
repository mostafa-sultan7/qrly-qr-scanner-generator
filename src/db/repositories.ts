import type { SQLiteDatabase } from 'expo-sqlite';

import type { QRType } from '@/features/qr';
import { createId, nowISO } from '@/lib/id';
import type { QRStyle, SavedQRCode, ScanHistoryItem } from '@/types/models';

interface CodeRow {
  id: string;
  title: string;
  type: QRType;
  content: string;
  fields: string;
  style: string;
  created_at: string;
  local_image_uri: string | null;
}

interface ScanRow {
  id: string;
  content: string;
  detected_type: QRType;
  scanned_at: string;
}

const DEFAULT_STYLE: QRStyle = { fg: '#000000', bg: '#FFFFFF', size: 1024, logo: '' };

function parse<T>(s: string, fallback: T): T {
  try {
    return { ...fallback, ...(JSON.parse(s) as T) };
  } catch {
    return fallback;
  }
}

const toCode = (r: CodeRow): SavedQRCode => ({
  id: r.id,
  title: r.title,
  type: r.type,
  content: r.content,
  fields: parse<Record<string, string>>(r.fields, {}),
  style: parse<QRStyle>(r.style, DEFAULT_STYLE),
  createdAt: r.created_at,
  localImageUri: r.local_image_uri,
});

const toScan = (r: ScanRow): ScanHistoryItem => ({ id: r.id, content: r.content, detectedType: r.detected_type, scannedAt: r.scanned_at });

export async function listCodes(db: SQLiteDatabase, query = ''): Promise<SavedQRCode[]> {
  const q = query.trim();
  const rows = q
    ? await db.getAllAsync<CodeRow>("SELECT * FROM qr_codes WHERE title LIKE ? ESCAPE '\\' OR content LIKE ? ESCAPE '\\' ORDER BY created_at DESC", `%${q.replace(/[%_\\]/g, (m) => `\\${m}`)}%`, `%${q.replace(/[%_\\]/g, (m) => `\\${m}`)}%`)
    : await db.getAllAsync<CodeRow>('SELECT * FROM qr_codes ORDER BY created_at DESC');
  return rows.map(toCode);
}

export async function getCode(db: SQLiteDatabase, id: string): Promise<SavedQRCode | null> {
  const r = await db.getFirstAsync<CodeRow>('SELECT * FROM qr_codes WHERE id = ?', id);
  return r ? toCode(r) : null;
}

export async function saveCode(db: SQLiteDatabase, c: Omit<SavedQRCode, 'id' | 'createdAt' | 'localImageUri'> & { id?: string }): Promise<string> {
  if (c.id) {
    await db.runAsync('UPDATE qr_codes SET title = ?, type = ?, content = ?, fields = ?, style = ? WHERE id = ?', c.title.trim(), c.type, c.content, JSON.stringify(c.fields), JSON.stringify(c.style), c.id);
    return c.id;
  }
  const id = createId();
  await db.runAsync(
    'INSERT INTO qr_codes (id, title, type, content, fields, style, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    id, c.title.trim(), c.type, c.content, JSON.stringify(c.fields), JSON.stringify(c.style), nowISO(),
  );
  return id;
}

export async function renameCode(db: SQLiteDatabase, id: string, title: string): Promise<void> {
  await db.runAsync('UPDATE qr_codes SET title = ? WHERE id = ?', title.trim(), id);
}

export async function setImageUri(db: SQLiteDatabase, id: string, uri: string | null): Promise<void> {
  await db.runAsync('UPDATE qr_codes SET local_image_uri = ? WHERE id = ?', uri, id);
}

export async function deleteCode(db: SQLiteDatabase, id: string): Promise<void> {
  await db.runAsync('DELETE FROM qr_codes WHERE id = ?', id);
}

export async function listScans(db: SQLiteDatabase, limit = 200): Promise<ScanHistoryItem[]> {
  return (await db.getAllAsync<ScanRow>('SELECT * FROM scan_history ORDER BY scanned_at DESC LIMIT ?', limit)).map(toScan);
}

export async function getScan(db: SQLiteDatabase, id: string): Promise<ScanHistoryItem | null> {
  const r = await db.getFirstAsync<ScanRow>('SELECT * FROM scan_history WHERE id = ?', id);
  return r ? toScan(r) : null;
}

/** Adds a scan; scanning the same content twice within 5 seconds is ignored. Returns the id. */
export async function addScan(db: SQLiteDatabase, content: string, type: QRType): Promise<string> {
  const recent = await db.getFirstAsync<ScanRow>('SELECT * FROM scan_history ORDER BY scanned_at DESC LIMIT 1');
  if (recent && recent.content === content && Date.now() - new Date(recent.scanned_at).getTime() < 5000) return recent.id;
  const id = createId();
  await db.runAsync('INSERT INTO scan_history (id, content, detected_type, scanned_at) VALUES (?, ?, ?, ?)', id, content, type, nowISO());
  return id;
}

export async function deleteScan(db: SQLiteDatabase, id: string): Promise<void> {
  await db.runAsync('DELETE FROM scan_history WHERE id = ?', id);
}

export async function clearScans(db: SQLiteDatabase): Promise<void> {
  await db.runAsync('DELETE FROM scan_history');
}
