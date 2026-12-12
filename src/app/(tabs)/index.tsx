import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React from 'react';
import { Pressable, View } from 'react-native';

import { AppText, Card, Divider, ListRow, LoadingView, Screen, SectionHeader, type IconName } from '@/components/ui';
import { listCodes, listScans } from '@/db/repositories';
import { detectType, QR_TYPES } from '@/features/qr';
import { useFocusData } from '@/hooks/useAsync';
import { formatDateTime } from '@/lib/date';
import { useTheme } from '@/theme/ThemeProvider';

function BigAction({ icon, title, subtitle, onPress, primary }: { icon: IconName; title: string; subtitle: string; onPress: () => void; primary?: boolean }) {
  const { colors, radius, spacing } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={title}
      style={({ pressed }) => ({ flex: 1, padding: spacing.lg, borderRadius: radius.xl, backgroundColor: primary ? colors.primary : colors.surface, borderWidth: 1, borderColor: primary ? colors.primary : colors.border, gap: spacing.sm, opacity: pressed ? 0.85 : 1, minHeight: 150, justifyContent: 'space-between' })}
    >
      <Ionicons name={icon} size={36} color={primary ? colors.onPrimary : colors.primary} />
      <View>
        <AppText variant="heading" color={primary ? colors.onPrimary : colors.text}>
          {title}
        </AppText>
        <AppText variant="caption" color={primary ? colors.onPrimary : colors.textMuted} style={{ opacity: 0.9 }}>
          {subtitle}
        </AppText>
      </View>
    </Pressable>
  );
}

const iconFor = (t: string) => (QR_TYPES.find((x) => x.value === t)?.icon ?? 'qr-code') as IconName;

export default function Home() {
  const db = useSQLiteContext();
  const { data, loading } = useFocusData(async () => ({ codes: await listCodes(db), scans: await listScans(db, 5) }), [db]);
  if (loading || !data) return <LoadingView />;

  return (
    <Screen>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <BigAction icon="scan" title="Scan" subtitle="Use the camera" primary onPress={() => router.push('/scan')} />
        <BigAction icon="qr-code" title="Create" subtitle="Text, link, Wi-Fi…" onPress={() => router.push('/(tabs)/create')} />
      </View>
      <SectionHeader title="Recent scans" actionLabel={data.scans.length ? 'All' : undefined} onAction={() => router.push({ pathname: '/(tabs)/library', params: { tab: 'history' } })} />
      <Card>
        {data.scans.length === 0 ? (
          <AppText tone="muted">Codes you scan will appear here.</AppText>
        ) : (
          data.scans.map((s, i) => (
            <View key={s.id}>
              {i ? <Divider /> : null}
              <ListRow title={detectType(s.content).summary[0]?.value ?? s.content} subtitle={formatDateTime(s.scannedAt)} icon={iconFor(s.detectedType)} chevron onPress={() => router.push({ pathname: '/scan/[id]', params: { id: s.id } })} />
            </View>
          ))
        )}
      </Card>
      <SectionHeader title="Saved codes" actionLabel={data.codes.length ? 'All' : undefined} onAction={() => router.push('/(tabs)/library')} />
      <Card>
        {data.codes.length === 0 ? (
          <AppText tone="muted">Create a code and save it to reuse and share it any time.</AppText>
        ) : (
          data.codes.slice(0, 5).map((c, i) => (
            <View key={c.id}>
              {i ? <Divider /> : null}
              <ListRow title={c.title} subtitle={QR_TYPES.find((t) => t.value === c.type)?.label} icon={iconFor(c.type)} chevron onPress={() => router.push({ pathname: '/code/[id]', params: { id: c.id } })} />
            </View>
          ))
        )}
      </Card>
    </Screen>
  );
}
