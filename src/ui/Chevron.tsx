import Svg, { Path } from 'react-native-svg';
import { isRtlLanguage } from '../lib/rtl';
import { useReadingLanguage } from './Text';
import { color } from './theme';

/** Points the way a row opens: on, or back. It turns round in Arabic. */
export function Chevron({ back = false }: { back?: boolean }) {
  const left = isRtlLanguage(useReadingLanguage()) !== back;
  return (
    <Svg width={12} height={20} viewBox="0 0 12 20">
      <Path d={left ? 'M9.5 3 3 10l6.5 7' : 'M2.5 3 9 10l-6.5 7'} stroke={color.mute} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </Svg>
  );
}
