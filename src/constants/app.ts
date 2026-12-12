/** Per-app identity. Every storage key and the database name derive from this. */
export const APP_CONFIG = {
  name: 'QRly',
  storagePrefix: 'qr-tools',
  databaseName: 'qr-tools.db',
  accent: {
    light: '#0F172A',
    lightSoft: '#E2E8F0',
    dark: '#38BDF8',
    darkSoft: '#0C2533',
  },
} as const;
