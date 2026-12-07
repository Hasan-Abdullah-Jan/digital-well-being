import { View, type ViewStyle } from 'react-native';

import { useT } from '@/i18n';
import { useTheme } from '@/theme';

import { Icon } from './Icon';
import { Text } from './Text';

/** Signifier: a lock with "Only you can see this" wherever someone writes something private. */
export function PrivateNote({ style, text }: { style?: ViewStyle; text?: string }) {
  const { colors, radius } = useTheme();
  const { t } = useT();
  return (
    <View
      accessible
      accessibilityLabel={text ?? t('privacy.onlyYou')}
      style={[{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 10, borderRadius: radius.md, backgroundColor: colors.primarySoft }, style]}
    >
      <Icon name="lock-closed" size={18} color={colors.onPrimarySoft} />
      <Text variant="smallStrong" color="onPrimarySoft" style={{ flex: 1 }}>
        {text ?? t('privacy.onlyYou')}
      </Text>
    </View>
  );
}
