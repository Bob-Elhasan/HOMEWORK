import { useEffect, useState } from 'react';
import { Stack } from 'expo-router';
import { useFonts } from 'expo-font';
import { Nunito_600SemiBold } from '@expo-google-fonts/nunito/600SemiBold';
import { Nunito_800ExtraBold } from '@expo-google-fonts/nunito/800ExtraBold';
import { BalooBhaijaan2_500Medium } from '@expo-google-fonts/baloo-bhaijaan-2/500Medium';
import { BalooBhaijaan2_700Bold } from '@expo-google-fonts/baloo-bhaijaan-2/700Bold';
import { BalooBhaijaan2_800ExtraBold } from '@expo-google-fonts/baloo-bhaijaan-2/800ExtraBold';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { initI18n } from '../src/lib/i18n';
import { loadChild } from '../src/child/child-store';
import { loadWelcomed } from '../src/child/welcome-store';
import { loadProgress } from '../src/lesson/progress-store';
import { mic } from '../src/voice/mic';
import { Reading } from '../src/ui/Text';
import { color } from '../src/ui/theme';

// Initialise before any screen renders so t() never returns raw keys.
initI18n('en');

export default function RootLayout() {
  const [loaded, failed] = useFonts({ Nunito_600SemiBold, Nunito_800ExtraBold, BalooBhaijaan2_500Medium, BalooBhaijaan2_700Bold, BalooBhaijaan2_800ExtraBold });
  const [ready, setReady] = useState(false);
  useEffect(() => {
    void mic.checkSupport();
    Promise.all([loadProgress(), loadChild(), loadWelcomed()]).then(() => setReady(true));
  }, []);
  // If a font fails, the system font takes its place.
  if (!ready || (!loaded && !failed)) return null;
  return (
    <SafeAreaProvider>
      <Reading>
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.bg } }} />
      </Reading>
    </SafeAreaProvider>
  );
}
