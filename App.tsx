import React, { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import * as Updates from 'expo-updates';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Home } from './src/modules/pages/home';

// ServEasy Customer App - Lazy-Mounted Tabs with First-Open Skeleton & 0ms Cache
export default function App() {
  const isCheckingOtaRef = useRef(false);

  const checkAndApplyOtaUpdate = async () => {
    if (__DEV__ || isCheckingOtaRef.current) return;
    isCheckingOtaRef.current = true;
    try {
      const update = await Updates.checkForUpdateAsync();
      if (update.isAvailable) {
        await Updates.fetchUpdateAsync();
        await Updates.reloadAsync();
      }
    } catch (e) {
      console.log('[Updates] Customer OTA check skipped:', e);
    } finally {
      isCheckingOtaRef.current = false;
    }
  };

  useEffect(() => {
    checkAndApplyOtaUpdate();
    const sub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        checkAndApplyOtaUpdate();
      }
    });
    return () => sub.remove();
  }, []);

  return (
    <SafeAreaProvider>
      <Home />
    </SafeAreaProvider>
  );
}
