import type { QRType } from '@/features/qr';

export interface QRStyle {
  fg: string;
  bg: string;
  /** Rendered size in points for the saved image. */
  size: number;
  /** Ionicons name drawn in the centre, or '' for none. */
  logo: string;
}

export interface SavedQRCode {
  id: string;
  title: string;
  type: QRType;
  content: string;
  /** Form values used to build the content (so it can be edited later). */
  fields: Record<string, string>;
  style: QRStyle;
  createdAt: string;
  /** Path relative to the document directory, or null if not rendered yet. */
  localImageUri: string | null;
}

export interface ScanHistoryItem {
  id: string;
  content: string;
  detectedType: QRType;
  scannedAt: string;
}
