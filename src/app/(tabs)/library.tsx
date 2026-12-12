import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useEffect, useState } from 'react';
import { Image, View } from 'react-native';

import { AppText, Button, Card, Divider, EmptyState, Fab, IconCircle, ListRow, LoadingView, Screen, SegmentedControl, TextField, type IconName } from '@/components/ui';
import { clearScans, listCodes, listScans } from '@/db/repositories';
import { detectType, QR_TYPES } from '@/features/qr';
import { useFocusData } from '@/hooks/useAsync';
import { confirmDestructive } from '@/lib/confirm';
import { formatDateTime } from '@/lib/date';
import { imageFile } from '@/services/qrImages';
import { useTheme } from '@/theme/ThemeProvider';

type Tab = 'saved' | 'history';
const iconFor = (t: string) => (QR_TYPES.find((x) => x.value === t)?.icon ?? 'qr-code') as IconName;

export default function Library() {
  const db = useSQLiteContext();
  const { colors, radius } = useTheme();
  const params = useLocalSearchParams<{ tab?: Tab }>();
  const [tab, setTab] = useState<Tab>(params.tab === 'history' ? 'history' : 'saved');
  const [query, setQuery] = useState('');
  useEffect(() => {
    if (params.tab) setTab(params.tab);
  }, [params.tab]);
  const { data, loading, reload } = useFocusData(async () => ({ codes: await listCodes(db, query), scans: await listScans(db) }), [db, query]);
  if (loading && !data) return <LoadingView />;

  return (
    <View style={{ flex: 1 }}>
      <Screen contentStyle={{ paddingBottom: 110 }}>
        <SegmentedControl value={tab} onChange={setTab} options={[{ value: 'saved', label: `Saved (${data?.codes.length ?? 0})` }, { value: 'history', label: `Scan history (${data?.scans.length ?? 0})` }]} />
        {tab === 'saved' ? (
          <>
            <TextField placeholder="Search saved codes" value={query} onChangeText={setQuery} accessibilityLabel="Search saved codes" autoCorrect={false} />
            {!data?.codes.length ? (
              <EmptyState icon="qr-code-outline" title={query ? 'No matches' : 'No saved codes'} message={query ? undefined : 'Codes you create and save appear here.'} actionLabel={query ? undefined : 'Create a code'} onAction={query ? undefined : () => router.push('/(tabs)/create')} />
            ) : (
              <Card>
                {data.codes.map((c, i) => {
                  const img = imageFile(c.localImageUri);
                  return (
                    <View key={c.id}>
                      {i ? <Divider /> : null}
                      <ListRow
                        title={c.title}
                        subtitle={`${QR_TYPES.find((t) => t.value === c.type)?.label} · ${formatDateTime(c.createdAt)}`}
                        leading={img ? <Image source={{ uri: img.uri }} style={{ width: 44, height: 44, borderRadius: radius.sm, backgroundColor: '#fff' }} /> : <IconCircle icon={iconFor(c.type)} color={colors.primary} size={44} />}
                        chevron
                        onPress={() => router.push({ pathname: '/code/[id]', params: { id: c.id } })}
                      />
                    </View>
                  );
                })}
              </Card>
            )}
          </>
        ) : !data?.scans.length ? (
          <EmptyState icon="scan-outline" title="No scans yet" message="Scanned codes are saved here so you can find them again. You can turn this off in Settings." actionLabel="Scan a code" onAction={() => router.push('/scan')} />
        ) : (
          <>
            <Card>
              {data.scans.map((s, i) => (
                <View key={s.id}>
                  {i ? <Divider /> : null}
                  <ListRow title={detectType(s.content).summary[0]?.value ?? s.content} subtitle={formatDateTime(s.scannedAt)} icon={iconFor(s.detectedType)} chevron onPress={() => router.push({ pathname: '/scan/[id]', params: { id: s.id } })} />
                </View>
              ))}
            </Card>
            <Button
              title="Clear scan history"
              variant="ghost"
              icon="trash-outline"
              onPress={async () => {
                if (await confirmDestructive('Clear scan history?', 'All scanned items will be removed.', 'Clear')) {
                  await clearScans(db);
                  await reload();
                }
              }}
            />
            <AppText variant="caption" tone="subtle" align="center">
              History keeps the latest 200 scans.
            </AppText>
          </>
        )}
      </Screen>
      <Fab icon="scan" accessibilityLabel="Scan a code" onPress={() => router.push('/scan')} />
    </View>
  );
}
