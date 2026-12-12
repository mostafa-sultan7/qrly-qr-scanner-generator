import { router } from 'expo-router';
import React, { useState } from 'react';
import { View } from 'react-native';

import { AppText, Badge, Button, Card, Divider, Row } from '@/components/ui';
import { detectType, isSafeToOpen, QR_TYPES } from '@/features/qr';
import { confirmAndOpen, copyText } from '@/services/openContent';

/** Shows parsed content from a scan with Copy / Open / Save actions. */
export function DetectedCard({ content, onDone }: { content: string; onDone?: () => void }) {
  const d = detectType(content);
  const [copied, setCopied] = useState(false);
  const typeLabel = QR_TYPES.find((t) => t.value === d.type)?.label ?? 'Text';
  const canOpen = isSafeToOpen(d.actionUri);
  return (
    <Card>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
        <Badge label={typeLabel} />
        {d.type === 'url' && d.actionUri && !d.actionUri.startsWith('https://') ? <Badge label="Not secure (http)" tone="warning" /> : null}
      </View>
      {d.summary.map((s, i) => (
        <View key={s.label + i}>
          {i ? <Divider /> : null}
          <View style={{ paddingVertical: 8 }}>
            <AppText variant="caption" tone="muted">
              {s.label}
            </AppText>
            <AppText selectable>{s.value || '—'}</AppText>
          </View>
        </View>
      ))}
      <Row style={{ marginTop: 12 }} wrap>
        <Button
          title={copied ? 'Copied' : 'Copy'}
          size="sm"
          variant="secondary"
          icon={copied ? 'checkmark' : 'copy-outline'}
          onPress={async () => {
            await copyText(d.type === 'wifi' ? (d.summary.find((x) => x.label === 'Password')?.value ?? content) : content);
            setCopied(true);
          }}
        />
        {canOpen ? <Button title={d.type === 'url' ? 'Open link' : d.type === 'phone' ? 'Call' : d.type === 'email' ? 'Email' : d.type === 'sms' ? 'Message' : 'Open map'} size="sm" icon="open-outline" onPress={() => void confirmAndOpen(d.actionUri)} /> : null}
        <Button
          title="Save as QR"
          size="sm"
          variant="ghost"
          icon="bookmark-outline"
          onPress={() => {
            onDone?.();
            router.push({ pathname: '/(tabs)/create', params: { prefill: content } });
          }}
        />
      </Row>
      {d.type === 'wifi' ? (
        <AppText variant="caption" tone="muted" style={{ marginTop: 8 }}>
          Copy copies the password. Join the network from your device’s Wi-Fi settings.
        </AppText>
      ) : null}
    </Card>
  );
}
