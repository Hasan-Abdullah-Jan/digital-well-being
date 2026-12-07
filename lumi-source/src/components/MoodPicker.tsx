import { Pressable, StyleSheet, View } from 'react-native';

import { useContent, useT } from '@/i18n';
import type { MoodScore } from '@/store/types';
import { useTheme } from '@/theme';

import { tapFeedback } from './Button';
import { MoodIcon } from './Icon';
import { Text } from './Text';

/**
 * "Mood weather": stormy on the left to sunny on the right, the same order and
 * colours on every screen (conceptual model + mapping). Each option is a big,
 * raised, labelled tile (affordance) at least 48 dp wide.
 */
export function MoodPicker({ value, onChange }: { value: MoodScore | null; onChange: (score: MoodScore) => void }) {
  const { colors, radius, neu } = useTheme();
  const content = useContent();
  const { t } = useT();
  return (
    <View style={{ gap: 6 }}>
      <View style={styles.row} accessibilityRole="radiogroup" accessibilityLabel={t('mood.weatherScale')}>
        {content.moodLevels.map((level) => {
          const selected = value === level.score;
          const fill = colors.mood[level.score - 1];
          return (
            <Pressable
              key={level.score}
              testID={`mood-${level.score}`}
              onPress={() => {
                tapFeedback('toggle');
                onChange(level.score as MoodScore);
              }}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              accessibilityLabel={level.label}
              style={({ pressed }) => [
                styles.option,
                {
                  borderRadius: radius.md,
                  backgroundColor: selected ? fill : colors.surface,
                  borderColor: fill,
                  boxShadow: selected || pressed ? neu.insetSm : neu.raisedSm,
                  transform: [{ scale: pressed ? 0.96 : selected ? 1.04 : 1 }],
                },
              ]}
            >
              <MoodIcon name={level.icon} size={30} color={selected ? '#1D2330' : colors.text} />
              <Text variant="caption" style={{ color: selected ? '#1D2330' : colors.text }} numberOfLines={1}>
                {level.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <View style={styles.ends} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        <Text variant="caption" color="textMuted">
          {t('mood.scaleLow')}
        </Text>
        <Text variant="caption" color="textMuted">
          {t('mood.scaleHigh')}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8 },
  option: { flex: 1, alignItems: 'center', paddingVertical: 12, gap: 4, minHeight: 80, borderBottomWidth: 4 },
  ends: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 4 },
});
