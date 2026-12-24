import { createContext, useContext, type ReactNode } from 'react';
import { StyleSheet, Text as PlainText, TextInput, View, type TextInputProps, type TextProps, type TextStyle } from 'react-native';
import { useAppLanguage, type AppLanguage } from '../lib/i18n';
import { directionProps, isRtlLanguage, startAlign } from '../lib/rtl';
import { font, fontFor } from './theme';

const PageLanguage = createContext<AppLanguage | null>(null);

/** The language this part of the screen reads in: a lesson's own, or else the app's. */
export function useReadingLanguage(): AppLanguage {
  const app = useAppLanguage();
  return useContext(PageLanguage) ?? app;
}

/** A screen, or a part of one, that reads in one language: its direction and its letters. */
export function Reading({ lang, fill = true, children }: { lang?: AppLanguage; /** Takes the whole screen. */ fill?: boolean; children: ReactNode }) {
  const app = useAppLanguage();
  const { style, ...props } = directionProps(lang ?? app);
  return (
    <PageLanguage.Provider value={lang ?? app}>
      <View {...props} style={[style, fill && styles.fill]}>{children}</View>
    </PageLanguage.Provider>
  );
}

const ARABIC = /[\u0600-\u06FF]/;
const WEIGHTS = ['body', 'bold', 'title'] as const;

/** Nunito has no Arabic letters, and Arabic marks need more room above and below the line. */
function lettersFor(style: TextProps['style'], arabic: boolean): TextStyle {
  if (!arabic) return {};
  const { fontFamily, lineHeight } = StyleSheet.flatten(style) ?? {};
  const weight = WEIGHTS.find((w) => font[w] === fontFamily) ?? 'body';
  return { fontFamily: fontFor('ar')[weight], ...(lineHeight && { lineHeight: Math.round(lineHeight * 1.15) }) };
}

const lettersIn = (v: ReactNode): boolean => (typeof v === 'string' ? ARABIC.test(v) : Array.isArray(v) && v.some(lettersIn));

/** French puts a space inside its quotes and before ? ! : and ;. A line must never break there. */
const unbroken = (v: ReactNode): ReactNode =>
  typeof v === 'string' ? v.replace(/« /g, '«\u00a0').replace(/ ([?!:;»])/g, '\u00a0$1') : Array.isArray(v) ? v.map(unbroken) : v;

/**
 * Every word on every screen goes through this. It starts from the side the
 * screen reads from, and picks letters that exist: an Arabic lesson title is
 * just as readable in an English list.
 */
export function Text({ style, children, ...props }: TextProps) {
  const lang = useReadingLanguage();
  const arabic = isRtlLanguage(lang) || lettersIn(children);
  return <PlainText {...props} style={[{ textAlign: startAlign(lang) }, style, lettersFor(style, arabic)]}>{unbroken(children)}</PlainText>;
}

/** A box to type in, reading the same way as the screen around it. */
export function Field({ style, ...props }: TextInputProps) {
  const lang = useReadingLanguage();
  const rtl = isRtlLanguage(lang);
  const { style: _, ...dir } = directionProps(lang);
  return <TextInput {...dir} {...props} style={[{ textAlign: startAlign(lang) }, style, lettersFor(style, rtl || lettersIn(props.value))]} />;
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
