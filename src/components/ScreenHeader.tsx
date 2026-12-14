import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import type { ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/Icon';
import { colors } from '@/theme/colors';

type ScreenHeaderProps = {
  title: string;
  subtitle?: string;
  /** Shows a back chevron. Defaults to true when there is a screen to go back to. */
  showBack?: boolean;
  onBack?: () => void;
  right?: ReactNode;
  /** Smaller subtitle kept on one line (shrinks further if it still doesn't fit). */
  compactSubtitle?: boolean;
  /**
   * Shorter header for modal screens. On iOS a modal is a sheet below the status bar, so the
   * top safe-area inset is skipped there.
   */
  compact?: boolean;
  /** Overrides the default header gradient (drawn left to right unless start/end are given). */
  gradient?: {
    colors: readonly [string, string, ...string[]];
    locations?: readonly [number, number, ...number[]];
    start?: { x: number; y: number };
    end?: { x: number; y: number };
  };
};

export function ScreenHeader({
  title,
  subtitle,
  showBack,
  onBack,
  right,
  compactSubtitle,
  gradient,
  compact,
}: ScreenHeaderProps) {
  const insets = useSafeAreaInsets();
  const paddingTop = compact ? (Platform.OS === 'ios' ? 0 : insets.top) + 12 : insets.top + 16;
  const canGoBack = showBack ?? router.canGoBack();

  return (
    <LinearGradient
      colors={gradient?.colors ?? colors.headerGradient}
      locations={gradient?.locations}
      start={gradient?.start ?? { x: 0, y: 0 }}
      end={gradient?.end ?? (gradient ? { x: 1, y: 0 } : { x: 1, y: 1 })}
      style={[styles.container, compact && styles.containerCompact, { paddingTop }]}>
      <StatusBar style="light" />
      <View style={styles.row}>
        {canGoBack && (
          <Pressable
            onPress={onBack ?? (() => router.back())}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel="Go back"
            style={styles.back}>
            <Icon
              name={{ ios: 'chevron.left', android: 'chevron_left' }}
              size={18}
              color="#FFFFFF"
            />
          </Pressable>
        )}
        <View style={styles.titles}>
          <Text
            style={[styles.title, compact && styles.titleCompact]}
            accessibilityRole="header"
            numberOfLines={1}>
            {title}
          </Text>
          {!!subtitle &&
            (compactSubtitle ? (
              <Text
                style={[styles.subtitle, styles.subtitleCompact]}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.8}>
                {subtitle}
              </Text>
            ) : (
              <Text style={styles.subtitle}>{subtitle}</Text>
            ))}
        </View>
        {right}
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 20, paddingBottom: 20 },
  containerCompact: { paddingBottom: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  back: { paddingVertical: 4, paddingRight: 4 },
  titles: { flex: 1, gap: 4 },
  title: { fontSize: 26, fontWeight: '700', color: '#FFFFFF' },
  titleCompact: { fontSize: 20 },
  subtitle: { fontSize: 15, color: 'rgba(255,255,255,0.85)' },
  subtitleCompact: { fontSize: 12 },
});
