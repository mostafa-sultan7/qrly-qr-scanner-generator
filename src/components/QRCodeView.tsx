import { Ionicons } from '@expo/vector-icons';
import React, { useMemo } from 'react';
import { View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';

import { AppText, type IconName } from '@/components/ui';
import { encode, matrixToPath, type ECLevel } from '@/features/qr';

const QUIET_ZONE = 4;

interface Props {
  content: string;
  size: number;
  fg?: string;
  bg?: string;
  logo?: string;
  viewRef?: React.Ref<React.ComponentRef<typeof View>>;
}

/**
 * Renders a QR code entirely on-device with react-native-svg. With a centre
 * logo the highest error-correction level (H, ~30%) is used and the logo is
 * kept under ~20% of the width so the code stays scannable.
 */
export function QRCodeView({ content, size, fg = '#000000', bg = '#FFFFFF', logo, viewRef }: Props) {
  const ec: ECLevel = logo ? 'H' : 'M';
  const result = useMemo(() => {
    try {
      const m = encode(content, ec);
      return { size: m.size, path: matrixToPath(m) };
    } catch {
      return null;
    }
  }, [content, ec]);

  if (!result) {
    return (
      <View ref={viewRef} style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center', backgroundColor: bg, padding: 16 }}>
        <AppText align="center" color={fg}>
          Too much content for one QR code. Shorten it and try again.
        </AppText>
      </View>
    );
  }
  const total = result.size + QUIET_ZONE * 2;
  const logoSize = size * 0.2;
  return (
    <View ref={viewRef} collapsable={false} style={{ width: size, height: size, backgroundColor: bg }} accessible accessibilityRole="image" accessibilityLabel="QR code">
      <Svg width={size} height={size} viewBox={`0 0 ${total} ${total}`}>
        <Rect x={0} y={0} width={total} height={total} fill={bg} />
        <Path d={result.path} fill={fg} transform={`translate(${QUIET_ZONE} ${QUIET_ZONE})`} />
      </Svg>
      {logo ? (
        <View style={{ position: 'absolute', left: (size - logoSize) / 2, top: (size - logoSize) / 2, width: logoSize, height: logoSize, borderRadius: logoSize * 0.22, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name={logo as IconName} size={logoSize * 0.68} color={fg} />
        </View>
      ) : null}
    </View>
  );
}
