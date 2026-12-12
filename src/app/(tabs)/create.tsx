import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { QRCodeView } from '@/components/QRCodeView';
import { AppText, Button, Card, ColorPicker, IconPicker, Row, Screen, SectionHeader, SegmentedControl, Sheet, SwitchRow, TextField, type IconName } from '@/components/ui';
import { saveCode, setImageUri } from '@/db/repositories';
import { buildPayload, contrastRatio, detectType, fitsInQR, QR_TYPES, titleFor, validate, type Fields, type QRType } from '@/features/qr';
import { notify } from '@/lib/confirm';
import { captureToFile } from '@/services/qrImages';
import { useTheme } from '@/theme/ThemeProvider';

const LOGOS: readonly IconName[] = ['logo-instagram', 'globe', 'wifi', 'call', 'mail', 'person', 'heart', 'star', 'cafe', 'restaurant', 'cart', 'musical-notes'];
const SIZES = [{ value: '512', label: 'Small' }, { value: '1024', label: 'Medium' }, { value: '2048', label: 'Large' }] as const;

function TypeTabs({ value, onChange }: { value: QRType; onChange: (t: QRType) => void }) {
  const { colors, radius, spacing } = useTheme();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm }}>
      {QR_TYPES.map((t) => {
        const on = t.value === value;
        return (
          <Pressable
            key={t.value}
            onPress={() => onChange(t.value)}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            accessibilityLabel={t.label}
            style={{ alignItems: 'center', gap: 4, width: 76, paddingVertical: 10, borderRadius: radius.md, backgroundColor: on ? colors.primary : colors.surface, borderWidth: 1, borderColor: on ? colors.primary : colors.border }}
          >
            <Ionicons name={t.icon as IconName} size={22} color={on ? colors.onPrimary : colors.textMuted} />
            <AppText variant="caption" color={on ? colors.onPrimary : colors.textMuted} weight="600">
              {t.label}
            </AppText>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

export default function Generator() {
  const db = useSQLiteContext();
  const { spacing } = useTheme();
  const { prefill } = useLocalSearchParams<{ prefill?: string }>();
  const [type, setType] = useState<QRType>('url');
  const [fields, setFields] = useState<Fields>({ security: 'WPA', hidden: 'false' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [fg, setFg] = useState('#000000');
  const [bg, setBg] = useState('#FFFFFF');
  const [size, setSize] = useState<string>('1024');
  const [logo, setLogo] = useState<string>('');
  const [preview, setPreview] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [saving, setSaving] = useState(false);
  const qrRef = useRef<React.ComponentRef<typeof View>>(null);

  useEffect(() => {
    if (!prefill) return;
    const d = detectType(prefill);
    if (d.type === 'url' && d.actionUri) {
      setType('url');
      setFields((f) => ({ ...f, url: d.actionUri! }));
    } else {
      setType('text');
      setFields((f) => ({ ...f, text: prefill }));
    }
    router.setParams({ prefill: undefined });
  }, [prefill]);

  const set = (k: string, v: string) => {
    setFields((f) => ({ ...f, [k]: v }));
    setErrors((e) => ({ ...e, [k]: '' }));
  };
  const field = (k: string, label: string, props: Partial<React.ComponentProps<typeof TextField>> = {}) => (
    <TextField key={k} label={label} value={fields[k] ?? ''} onChangeText={(v) => set(k, v)} error={errors[k] || undefined} {...props} />
  );

  const lowContrast = contrastRatio(fg, bg) < 3;

  const onPreview = () => {
    const e = validate(type, fields);
    setErrors(e);
    if (Object.keys(e).length) return;
    const payload = buildPayload(type, fields);
    if (!fitsInQR(payload, logo ? 'H' : 'M')) {
      notify('Too long for a QR code', 'Shorten the content' + (logo ? ' or remove the centre logo.' : '.'));
      return;
    }
    setTitle(titleFor(type, fields));
    setPreview(payload);
  };

  const onSave = async () => {
    if (!preview) return;
    setSaving(true);
    try {
      const id = await saveCode(db, { title: title.trim() || titleFor(type, fields), type, content: preview, fields, style: { fg, bg, size: Number(size), logo } });
      const uri = await captureToFile(qrRef, id, Number(size));
      await setImageUri(db, id, uri);
      setPreview(null);
      router.push({ pathname: '/code/[id]', params: { id } });
    } catch (e) {
      notify('Could not save', e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen footer={<Button title="Preview QR code" icon="eye-outline" size="lg" onPress={onPreview} />}>
      <TypeTabs value={type} onChange={(t) => { setType(t); setErrors({}); }} />
      <Card>
        <View style={{ gap: spacing.md }}>
          {type === 'text' ? field('text', 'Text', { multiline: true, maxLength: 1200, placeholder: 'Anything you like' }) : null}
          {type === 'url' ? field('url', 'Website address', { keyboardType: 'url', autoCapitalize: 'none', autoCorrect: false, placeholder: 'example.com' }) : null}
          {type === 'phone' ? field('phone', 'Phone number', { keyboardType: 'phone-pad', placeholder: '+1 555 010 9999' }) : null}
          {type === 'email' ? (
            <>
              {field('email', 'Email address', { keyboardType: 'email-address', autoCapitalize: 'none', autoCorrect: false })}
              {field('subject', 'Subject (optional)')}
              {field('body', 'Message (optional)', { multiline: true })}
            </>
          ) : null}
          {type === 'wifi' ? (
            <>
              {field('ssid', 'Network name (SSID)', { autoCapitalize: 'none', autoCorrect: false })}
              <SegmentedControl label="Security" value={fields.security ?? 'WPA'} onChange={(v) => set('security', v)} options={[{ value: 'WPA', label: 'WPA/WPA2' }, { value: 'WEP', label: 'WEP' }, { value: 'nopass', label: 'None' }]} />
              {fields.security !== 'nopass' ? field('password', 'Password', { autoCapitalize: 'none', autoCorrect: false, secureTextEntry: false }) : null}
              <SwitchRow label="Hidden network" value={fields.hidden === 'true'} onValueChange={(v) => set('hidden', String(v))} />
            </>
          ) : null}
          {type === 'contact' ? (
            <>
              {field('name', 'Full name')}
              {field('phone', 'Phone (optional)', { keyboardType: 'phone-pad' })}
              {field('email', 'Email (optional)', { keyboardType: 'email-address', autoCapitalize: 'none' })}
              {field('org', 'Company (optional)')}
              {field('website', 'Website (optional)', { keyboardType: 'url', autoCapitalize: 'none' })}
            </>
          ) : null}
          {type === 'sms' ? (
            <>
              {field('phone', 'Phone number', { keyboardType: 'phone-pad' })}
              {field('message', 'Message (optional)', { multiline: true, maxLength: 300 })}
            </>
          ) : null}
          {type === 'location' ? (
            <Row>
              {field('lat', 'Latitude', { keyboardType: 'numbers-and-punctuation', placeholder: '30.0444', containerStyle: { flex: 1 } })}
              {field('lng', 'Longitude', { keyboardType: 'numbers-and-punctuation', placeholder: '31.2357', containerStyle: { flex: 1 } })}
            </Row>
          ) : null}
        </View>
      </Card>

      <SectionHeader title="Style" />
      <Card>
        <View style={{ gap: spacing.md }}>
          <ColorPicker label="Foreground" value={fg} onChange={setFg} />
          <SegmentedControl label="Background" value={bg} onChange={setBg} options={[{ value: '#FFFFFF', label: 'White' }, { value: '#FFF7E6', label: 'Cream' }, { value: '#F1F5F9', label: 'Grey' }, { value: '#000000', label: 'Black' }]} />
          {lowContrast ? (
            <AppText variant="caption" tone="warning">
              Low contrast. Some scanners may struggle. Use a dark foreground on a light background.
            </AppText>
          ) : null}
          <SegmentedControl label="Image size" value={size} onChange={setSize} options={SIZES} />
          <SwitchRow label="Centre logo" description="Uses maximum error correction so the code stays readable" value={!!logo} onValueChange={(v) => setLogo(v ? 'heart' : '')} />
          {logo ? <IconPicker label="Logo" value={logo} onChange={setLogo} icons={LOGOS} /> : null}
        </View>
      </Card>

      <Sheet visible={!!preview} onClose={() => setPreview(null)} title="Preview">
        {preview ? (
          <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.md, alignItems: 'center' }}>
            <View style={{ borderRadius: 16, overflow: 'hidden' }}>
              <QRCodeView viewRef={qrRef} content={preview} size={240} fg={fg} bg={bg} logo={logo} />
            </View>
            <AppText variant="caption" tone="muted" numberOfLines={3} align="center">
              {preview}
            </AppText>
            <TextField label="Title" value={title} onChangeText={setTitle} maxLength={50} containerStyle={{ alignSelf: 'stretch' }} />
            <Button title="Save to my codes" icon="bookmark" onPress={onSave} loading={saving} fullWidth />
          </ScrollView>
        ) : null}
      </Sheet>
    </Screen>
  );
}
