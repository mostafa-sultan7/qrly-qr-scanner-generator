import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import type { RefObject } from 'react';
import type React from 'react';
import { Platform, type View } from 'react-native';
import { captureRef } from 'react-native-view-shot';

/**
 * Saved QR images are rendered on-device (no QR web APIs), captured to PNG and
 * kept in Documents/qr/. Only a relative path is stored in SQLite.
 */
const dir = () => new Directory(Paths.document, 'qr');

export function imageFile(relative: string | null): File | null {
  if (!relative) return null;
  try {
    const f = new File(Paths.document, relative);
    return f.exists ? f : null;
  } catch {
    return null;
  }
}

/** Captures the rendered QR view to a PNG in the app's document directory. */
export async function captureToFile(view: RefObject<React.ComponentRef<typeof View> | null>, id: string, sizePx = 1024): Promise<string | null> {
  if (Platform.OS === 'web' || !view.current) return null;
  try {
    const tmp = await captureRef(view, { format: 'png', quality: 1, result: 'tmpfile', width: sizePx, height: sizePx });
    const d = dir();
    if (!d.exists) d.create({ intermediates: true });
    const dest = new File(d, `${id}.png`);
    if (dest.exists) dest.delete();
    await new File(tmp).copy(dest);
    return `qr/${id}.png`;
  } catch {
    return null;
  }
}

export async function shareImage(relative: string, title: string): Promise<boolean> {
  const f = imageFile(relative);
  if (!f || !(await Sharing.isAvailableAsync())) return false;
  await Sharing.shareAsync(f.uri, { mimeType: 'image/png', dialogTitle: title, UTI: 'public.png' });
  return true;
}

export function deleteImage(relative: string | null): void {
  const f = imageFile(relative);
  try {
    f?.delete();
  } catch {
    // ignore
  }
}

export function deleteAllImages(): void {
  try {
    const d = dir();
    if (d.exists) d.delete();
  } catch {
    // ignore
  }
}
