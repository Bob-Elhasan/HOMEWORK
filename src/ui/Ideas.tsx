import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { HOW, type How } from '../path/ideas';
import { Text } from './Text';
import { color, font } from './theme';

/** A lesson idea by idea: done alone, done with help, not yet. Never a count. */
export function Ideas({ ideas }: { ideas: Record<How, string[]> }) {
  const { t } = useTranslation();
  return HOW.filter((how) => ideas[how].length > 0).map((how) => (
    <View key={how} style={styles.list}>
      <Text style={styles.heading} accessibilityRole="header">{t(`recap.${how}`)}</Text>
      {ideas[how].map((idea) => (
        <Text key={idea} style={styles.item}>{idea}</Text>
      ))}
    </View>
  ));
}

const styles = StyleSheet.create({
  list: { gap: 4 },
  heading: { fontFamily: font.bold, fontSize: 16, lineHeight: 22, color: color.tealDeep },
  item: { fontFamily: font.body, fontSize: 17, lineHeight: 24, color: color.ink },
});
