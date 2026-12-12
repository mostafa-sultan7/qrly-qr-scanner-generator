import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React from 'react';

import { DetectedCard } from '@/components/DetectedCard';
import { AppText, Button, EmptyState, LoadingView, Screen } from '@/components/ui';
import { deleteScan, getScan } from '@/db/repositories';
import { useFocusData } from '@/hooks/useAsync';
import { formatDateTime } from '@/lib/date';

export default function ScanDetails() {
  const db = useSQLiteContext();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, loading } = useFocusData(() => getScan(db, id), [db, id]);
  if (loading) return <LoadingView />;
  if (!data) return <Screen><EmptyState icon="alert-circle-outline" title="Scan not found" actionLabel="Back" onAction={() => router.back()} /></Screen>;
  return (
    <Screen>
      <AppText tone="muted">Scanned {formatDateTime(data.scannedAt)}</AppText>
      <DetectedCard content={data.content} />
      <AppText variant="caption" tone="muted">
        Raw content
      </AppText>
      <AppText variant="mono" selectable>
        {data.content}
      </AppText>
      <Button
        title="Delete from history"
        variant="danger"
        icon="trash-outline"
        onPress={async () => {
          await deleteScan(db, id);
          router.back();
        }}
      />
    </Screen>
  );
}
