import * as Clipboard from 'expo-clipboard';
import { Linking } from 'react-native';

import { isSafeToOpen } from '@/features/qr';
import { confirmDestructive, notify } from '@/lib/confirm';

/** Opens a link only after the user sees the exact destination and confirms. */
export async function confirmAndOpen(uri: string | null): Promise<void> {
  if (!uri || !isSafeToOpen(uri)) {
    notify('Can’t open this', 'Only web links, phone numbers, email, SMS and map locations can be opened.');
    return;
  }
  const label = uri.startsWith('http') ? 'Open link' : 'Open';
  const ok = await confirmDestructive(label + '?', `This will leave QRly and open:\n\n${uri}\n\nOnly continue if you trust where this code came from.`, 'Open');
  if (!ok) return;
  try {
    const can = await Linking.canOpenURL(uri);
    if (!can && !uri.startsWith('http')) {
      notify('No app can open this', uri);
      return;
    }
    await Linking.openURL(uri);
  } catch {
    notify('Couldn’t open', uri);
  }
}

export async function copyText(text: string): Promise<void> {
  await Clipboard.setStringAsync(text);
}
