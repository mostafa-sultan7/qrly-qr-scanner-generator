import { Ionicons } from '@expo/vector-icons';
import { CameraView, useCameraPermissions, type BarcodeScanningResult } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useCallback, useRef, useState } from 'react';
import { Linking, Platform, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DetectedCard } from '@/components/DetectedCard';
import { AppText, Button, EmptyState, IconButton, LoadingView } from '@/components/ui';
import { addScan } from '@/db/repositories';
import { detectType } from '@/features/qr';
import { useScanPrefs } from '@/hooks/useSettings';
import { useTheme } from '@/theme/ThemeProvider';

/**
 * Camera permission is requested only when this screen opens (i.e. when the
 * user chooses to scan). Decoding happens on-device in expo-camera.
 */
export default function Scanner() {
  const db = useSQLiteContext();
  const { colors, radius, spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const [permission, requestPermission] = useCameraPermissions();
  const [prefs] = useScanPrefs();
  const [result, setResult] = useState<string | null>(null);
  const [torch, setTorch] = useState(false);
  const lock = useRef(false);

  const onScanned = useCallback(
    async ({ data }: BarcodeScanningResult) => {
      if (lock.current || !data) return;
      lock.current = true;
      if (prefs.haptics && Platform.OS !== 'web') void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
      if (prefs.saveHistory) await addScan(db, data, detectType(data).type).catch(() => undefined);
      setResult(data);
    },
    [db, prefs],
  );

  const close = (
    <View style={{ position: 'absolute', top: insets.top + 8, left: 12, flexDirection: 'row', gap: 8 }}>
      <IconButton icon="close" accessibilityLabel="Close scanner" onPress={() => router.back()} filled />
    </View>
  );

  if (!permission) return <LoadingView />;

  if (!permission.granted) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background, paddingTop: insets.top + 56, padding: spacing.lg }}>
        {close}
        <EmptyState
          icon="camera-outline"
          title="Camera access needed"
          message={permission.canAskAgain ? 'QRly needs the camera to scan codes. Images are processed on your device and never stored or uploaded.' : 'Camera access was denied. Turn it on in your device settings to scan codes.'}
          actionLabel={permission.canAskAgain ? 'Allow camera' : undefined}
          onAction={permission.canAskAgain ? () => void requestPermission() : undefined}
        />
        {!permission.canAskAgain ? <Button title="Open settings" variant="secondary" icon="settings-outline" onPress={() => void Linking.openSettings()} /> : null}
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: '#000' }}>
      {!result ? (
        <CameraView style={{ flex: 1 }} facing="back" enableTorch={torch} barcodeScannerSettings={{ barcodeTypes: ['qr'] }} onBarcodeScanned={(r) => void onScanned(r)} />
      ) : null}
      {!result ? (
        <View pointerEvents="none" style={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center' }}>
          <View style={{ width: 250, height: 250, borderRadius: radius.xl, borderWidth: 3, borderColor: '#ffffffcc' }} />
          <AppText color="#fff" style={{ marginTop: 20 }} weight="600">
            Point the camera at a QR code
          </AppText>
        </View>
      ) : null}
      {close}
      {!result ? (
        <View style={{ position: 'absolute', top: insets.top + 8, right: 12 }}>
          <IconButton icon={torch ? 'flash' : 'flash-off'} accessibilityLabel={torch ? 'Turn off flashlight' : 'Turn on flashlight'} onPress={() => setTorch(!torch)} filled />
        </View>
      ) : null}
      {result ? (
        <View style={{ flex: 1, backgroundColor: colors.background, paddingTop: insets.top + 60 }}>
          <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.md, paddingBottom: insets.bottom + 24 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Ionicons name="checkmark-circle" size={26} color={colors.success} />
              <AppText variant="title">Code scanned</AppText>
            </View>
            <DetectedCard content={result} onDone={() => setResult(null)} />
            <Button
              title="Scan another"
              icon="scan"
              onPress={() => {
                lock.current = false;
                setResult(null);
              }}
            />
          </ScrollView>
        </View>
      ) : null}
    </View>
  );
}
