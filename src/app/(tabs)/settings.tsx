import { useSQLiteContext } from 'expo-sqlite';
import React from 'react';
import { View } from 'react-native';

import { AppText, Button, Card, Screen, SectionHeader, SwitchRow, ThemeModePicker } from '@/components/ui';
import { AboutSection } from '@/components/AboutSection';
import { APP_CONFIG } from '@/constants/app';
import { useScanPrefs } from '@/hooks/useSettings';
import { confirmDestructive, notify } from '@/lib/confirm';
import { deleteAllImages } from '@/services/qrImages';

export default function Settings() {
  const db = useSQLiteContext();
  const [prefs, setPrefs] = useScanPrefs();
  return (
    <Screen>
      <SectionHeader title="Scanning" />
      <Card>
        <View style={{ gap: 8 }}>
          <SwitchRow label="Save scan history" description="Keep a list of codes you scan on this device" value={prefs.saveHistory} onValueChange={(saveHistory) => setPrefs({ ...prefs, saveHistory })} />
          <SwitchRow label="Vibrate on scan" value={prefs.haptics} onValueChange={(haptics) => setPrefs({ ...prefs, haptics })} />
        </View>
      </Card>
      <SectionHeader title="Appearance" />
      <Card>
        <ThemeModePicker />
      </Card>
      <SectionHeader title="Data" />
      <Card>
        <Button
          title="Delete all codes and history"
          variant="danger"
          icon="trash-outline"
          onPress={async () => {
            if (await confirmDestructive('Delete everything?', 'All saved codes, their images and scan history will be removed.', 'Delete everything')) {
              deleteAllImages();
              await db.execAsync('DELETE FROM qr_codes; DELETE FROM scan_history;');
              notify('All data deleted');
            }
          }}
        />
      </Card>
      <SectionHeader title="Privacy & safety" />
      <Card>
        <AppText tone="muted">
          QR codes are generated and decoded on this device. No online QR service is used. Links never open automatically: you always see the full address first and must confirm. Only web, phone, email, SMS and map links can be opened.
        </AppText>
      </Card>
      <AppText variant="caption" tone="subtle" align="center">
        {APP_CONFIG.name} · works offline
      </AppText>
      <AboutSection />
    </Screen>
  );
}
