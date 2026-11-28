import { useCallback, useEffect, useState } from "react";
import { useFonts } from "expo-font";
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
  const [fontsLoaded, fontError] = useFonts({
    PlusJakartaSans_400Regular: require("./assets/fonts/PlusJakartaSans_400Regular.ttf"),
    PlusJakartaSans_600SemiBold: require("./assets/fonts/PlusJakartaSans_600SemiBold.ttf"),
    PlusJakartaSans_700Bold: require("./assets/fonts/PlusJakartaSans_700Bold.ttf"),
  });
  const typeReady = fontsLoaded || fontError != null;

  useEffect(() => {
    hydrateStore().finally(() => setReady(true));
  }, []);

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        {typeReady && ready ? <Scorer /> : null}
        {typeReady && splash ? <Splash ready={ready} onDone={finishSplash} /> : null}
      </View>
    </SafeAreaProvider>
  );
}
