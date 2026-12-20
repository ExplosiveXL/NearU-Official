import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import { COLORS } from '../constants/theme';

interface NearULogoProps {
  size?: number;
  showWordmark?: boolean;
  lightText?: boolean;
}

export function NearULogo({ size = 34, showWordmark = true, lightText = false }: NearULogoProps) {
  return (
    <View style={styles.row}>
      <View
        style={[
          styles.badge,
          {
            width: size,
            height: size,
            borderRadius: size * 0.24,
          },
        ]}
      >
        <Svg width={size * 0.78} height={size * 0.78} viewBox="0 0 64 64">
          <Rect x="4" y="4" width="56" height="56" rx="14" fill="#0F172A" />
          <Path
            d="M12 16 L26 16 L26 32 C26 36 38 36 38 32 L38 16 L52 16 L52 48 L12 48 Z"
            fill={COLORS.primaryGreen}
          />
          <Path
            d="M12 16 L32 34 L52 16"
            stroke={COLORS.accentGold}
            strokeWidth="4.5"
            strokeLinecap="round"
            fill="none"
          />
          <Path
            d="M12 48 L26 34 M52 48 L38 34"
            stroke={COLORS.accentGold}
            strokeWidth="4.5"
            strokeLinecap="round"
            fill="none"
          />
        </Svg>
      </View>
      {showWordmark ? (
        <Text style={[styles.wordmark, { color: lightText ? '#FFFFFF' : COLORS.ink }]}>NearU</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  badge: {
    backgroundColor: COLORS.accentGold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wordmark: {
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: -0.4,
  },
});
