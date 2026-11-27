import { useCallback, useEffect, useState } from "react";
import { StatusBar } from "expo-status-bar";
import { View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { Scorer } from "./src/Scorer";
import { Splash } from "./src/screens/Splash";
import { hydrateStore } from "./src/store";
import { colors } from "./src/theme";

export default function App() {
  const [ready, setReady] = useState(false);
  const [splash, setSplash] = useState(true);
  const finishSplash = useCallback(() => setSplash(false), []);

  useEffect(() => {
    hydrateStore().finally(() => setReady(true));
  }, []);

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        {ready ? <Scorer /> : null}
        {splash ? <Splash ready={ready} onDone={finishSplash} /> : null}
      </View>
    </SafeAreaProvider>
  );
}
