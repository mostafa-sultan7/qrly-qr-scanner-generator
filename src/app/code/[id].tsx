import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useRef, useState } from 'react';
import { useWindowDimensions, View } from 'react-native';

import { QRCodeView } from '@/components/QRCodeView';
import { AppText, Badge, Button, Card, EmptyState, IconButton, LoadingView, Row, Screen, Sheet, TextField } from '@/components/ui';
import { deleteCode, getCode, renameCode, setImageUri } from '@/db/repositories';
import { detectType, isSafeToOpen, QR_TYPES } from '@/features/qr';
import { useFocusData } from '@/hooks/useAsync';
import { confirmDestructive, notify } from '@/lib/confirm';
import { formatDateTime } from '@/lib/date';
import { confirmAndOpen, copyText } from '@/services/openContent';
import { captureToFile, deleteImage, imageFile, shareImage } from '@/services/qrImages';

export default function CodeDetails() {
  const db = useSQLiteContext();
  const { width } = useWindowDimensions();
  const { id } = useLocalSearchParams<{ id: string }>();
  const qrRef = useRef<React.ComponentRef<typeof View>>(null);
  const [renaming, setRenaming] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [sharing, setSharing] = useState(false);
  const { data: c, loading, reload } = useFocusData(() => getCode(db, id), [db, id]);
  if (loading) return <LoadingView />;
  if (!c) return <Screen><EmptyState icon="alert-circle-outline" title="Code not found" actionLabel="Back" onAction={() => router.back()} /></Screen>;
  const size = Math.min(width - 64, 320);
  const d = detectType(c.content);

  const share = async () => {
    setSharing(true);
    try {
      let rel = imageFile(c.localImageUri) ? c.localImageUri : null;
      if (!rel) {
        // Image missing (or never captured): re-render from the stored content.
        rel = await captureToFile(qrRef, c.id, c.style.size);
        await setImageUri(db, c.id, rel);
      }
      if (!rel || !(await shareImage(rel, c.title))) notify('Sharing isn’t available', 'Your device doesn’t support sharing images from here.');
    } finally {
      setSharing(false);
    }
  };

  return (
    <>
      <Stack.Screen options={{ title: c.title, headerRight: () => <IconButton icon="pencil" accessibilityLabel="Rename" onPress={() => setRenaming(c.title)} /> }} />
      <Screen>
        <Card>
          <View style={{ alignItems: 'center', gap: 12 }}>
            <View style={{ borderRadius: 16, overflow: 'hidden' }}>
              <QRCodeView viewRef={qrRef} content={c.content} size={size} fg={c.style.fg} bg={c.style.bg} logo={c.style.logo} />
            </View>
            <AppText variant="heading" align="center">
              {c.title}
            </AppText>
            <Row style={{ justifyContent: 'center' }}>
              <Badge label={QR_TYPES.find((t) => t.value === c.type)?.label ?? 'Text'} />
              <Badge label={`${c.style.size}px`} tone="muted" />
            </Row>
          </View>
        </Card>
        <Row>
          <Button title="Share image" icon="share-outline" style={{ flex: 1 }} loading={sharing} onPress={share} />
          <Button title={copied ? 'Copied' : 'Copy content'} icon={copied ? 'checkmark' : 'copy-outline'} variant="secondary" style={{ flex: 1 }} onPress={async () => { await copyText(c.content); setCopied(true); }} />
        </Row>
        {isSafeToOpen(d.actionUri) ? <Button title="Test: open content" variant="ghost" icon="open-outline" onPress={() => void confirmAndOpen(d.actionUri)} /> : null}
        <Card>
          {d.summary.map((s) => (
            <View key={s.label} style={{ paddingVertical: 6 }}>
              <AppText variant="caption" tone="muted">
                {s.label}
              </AppText>
              <AppText selectable>{s.value}</AppText>
            </View>
          ))}
        </Card>
        <AppText variant="caption" tone="subtle">
          Created {formatDateTime(c.createdAt)}
        </AppText>
        <Button
          title="Delete code"
          variant="danger"
          icon="trash-outline"
          onPress={async () => {
            if (await confirmDestructive('Delete code?', `“${c.title}” and its saved image will be removed.`)) {
              deleteImage(c.localImageUri);
              await deleteCode(db, c.id);
              router.back();
            }
          }}
        />
      </Screen>
      <Sheet visible={renaming !== null} onClose={() => setRenaming(null)} title="Rename">
        <View style={{ padding: 16, gap: 12 }}>
          <TextField label="Title" value={renaming ?? ''} onChangeText={setRenaming} maxLength={50} autoFocus />
          <Button title="Save" disabled={!renaming?.trim()} onPress={async () => { await renameCode(db, c.id, renaming!); setRenaming(null); await reload(); }} />
        </View>
      </Sheet>
    </>
  );
}
