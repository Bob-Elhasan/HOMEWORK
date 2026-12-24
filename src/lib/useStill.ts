import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

/** True if the phone is set to show less movement. */
export function useStill(): boolean {
  const [still, setStill] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setStill);
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setStill);
    return () => sub.remove();
  }, []);
  return still;
}
