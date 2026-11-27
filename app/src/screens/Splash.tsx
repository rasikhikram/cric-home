import { useEffect, useRef, useState } from "react";
import {
  AccessibilityInfo,
  Animated,
  Dimensions,
  Easing,
  Image,
  Platform,
  StyleSheet,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors } from "../theme";

const GOLD = "#F5C518";
const MIN_MS = 2800;
const nativeDriver = Platform.OS !== "web";

export function Splash({ ready, onDone }: { ready: boolean; onDone: () => void }) {
  const insets = useSafeAreaInsets();
  const travel = useRef(new Animated.Value(0)).current;
  const hit = useRef(new Animated.Value(0)).current;
  const load = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0.45)).current;
  const opacity = useRef(new Animated.Value(1)).current;
  const startedAt = useRef(Date.now());
  const [trackWidth, setTrackWidth] = useState(0);
  const [percent, setPercent] = useState(0);

  useEffect(() => {
    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 650, useNativeDriver: nativeDriver }),
        Animated.timing(pulse, { toValue: 0.4, duration: 650, useNativeDriver: nativeDriver }),
      ]),
    );
    pulseLoop.start();

    let cancelled = false;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((reduce) => {
        if (cancelled) return;
        if (reduce) {
          load.setValue(1);
          return;
        }
        Animated.parallel([
          Animated.timing(load, {
            toValue: 1,
            duration: 2300,
            easing: Easing.inOut(Easing.cubic),
            useNativeDriver: false,
          }),
          Animated.sequence([
            Animated.timing(travel, {
              toValue: 1,
              duration: 1250,
              easing: Easing.out(Easing.cubic),
              useNativeDriver: nativeDriver,
            }),
            Animated.timing(hit, {
              toValue: 1,
              duration: 460,
              easing: Easing.out(Easing.quad),
              useNativeDriver: nativeDriver,
            }),
          ]),
        ]).start();
      })
      .catch(() => {
        load.setValue(1);
      });

    return () => {
      cancelled = true;
      pulseLoop.stop();
    };
  }, [hit, load, pulse, travel]);

  useEffect(() => {
    const id = load.addListener(({ value }) => setPercent(Math.round(value * 100)));
    return () => load.removeListener(id);
  }, [load]);

  useEffect(() => {
    if (!ready) return;
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      onDone();
    };
    const wait = Math.max(0, MIN_MS - (Date.now() - startedAt.current));
    let safety: ReturnType<typeof setTimeout> | undefined;
    const timer = setTimeout(() => {
      Animated.timing(opacity, {
        toValue: 0,
        duration: 420,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: nativeDriver,
      }).start(finish);
      safety = setTimeout(finish, 520);
    }, wait);
    return () => {
      clearTimeout(timer);
      if (safety) clearTimeout(safety);
    };
  }, [onDone, opacity, ready]);

  const stage = Math.min(Dimensions.get("window").width, 400);
  const play = Math.min(stage, 280);
  const ballX = travel.interpolate({
    inputRange: [0, 1],
    outputRange: [-(play / 2 - 28), 0],
  });
  const ballY = travel.interpolate({
    inputRange: [0, 0.28, 0.62, 1],
    outputRange: [12, -64, -18, 2],
  });
  const ballSpin = travel.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "520deg"],
  });
  const bailX = hit.interpolate({ inputRange: [0, 1], outputRange: [0, 34] });
  const bailY = hit.interpolate({ inputRange: [0, 1], outputRange: [0, -52] });
  const bailSpin = hit.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "50deg"] });
  const bailFade = hit.interpolate({ inputRange: [0, 0.7, 1], outputRange: [1, 1, 0] });
  const stumpTilt = hit.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "14deg"] });
  const fill = load.interpolate({
    inputRange: [0, 1],
    outputRange: [0, Math.max(trackWidth, 1)],
  });

  return (
    <Animated.View style={[styles.screen, { opacity }]} accessibilityRole="progressbar">
      <View style={[styles.scene, { width: play }]}>
        <View style={styles.pitch}>
          <View style={styles.crease} />
        </View>
        <View style={styles.wicket}>
          <Animated.View
            style={[
              styles.bail,
              styles.bailLeft,
              { opacity: bailFade, transform: [{ translateX: bailX }, { translateY: bailY }, { rotate: bailSpin }] },
            ]}
          />
          <View style={styles.bailRight} />
          <View style={styles.stumps}>
            <View style={styles.stump} />
            <View style={styles.stump} />
            <Animated.View style={[styles.stump, { transform: [{ rotate: stumpTilt }] }]} />
          </View>
        </View>
        <Animated.View
          style={[
            styles.ballWrap,
            { transform: [{ translateX: ballX }, { translateY: ballY }, { rotate: ballSpin }] },
          ]}
        >
          <View style={styles.ball}>
            <View style={[styles.seam, { transform: [{ rotate: "22deg" }] }]} />
            <View style={[styles.seam, { transform: [{ rotate: "-22deg" }] }]} />
          </View>
        </Animated.View>
      </View>

      <View style={[styles.brand, { top: insets.top + 72 }]} pointerEvents="none">
        <Image source={require("../../assets/logo-mark.png")} style={styles.logo} resizeMode="contain" />
      </View>

      <View style={[styles.bottom, { width: stage, paddingBottom: insets.bottom + 72 }]}>
        <Animated.Text style={[styles.loading, { opacity: pulse }]}>Loading {percent}%</Animated.Text>
        <View style={styles.track} onLayout={(event) => setTrackWidth(event.nativeEvent.layout.width)}>
          <Animated.View style={[styles.fill, { width: fill }]} />
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  screen: {
    ...StyleSheet.absoluteFill,
    backgroundColor: colors.bg,
    alignItems: "center",
    justifyContent: "center",
  },
  scene: {
    height: 190,
    alignItems: "center",
    justifyContent: "flex-end",
  },
  pitch: {
    position: "absolute",
    bottom: 18,
    width: "78%",
    height: 34,
    borderTopLeftRadius: 80,
    borderTopRightRadius: 80,
    backgroundColor: colors.ink,
    alignItems: "center",
  },
  crease: {
    marginTop: 8,
    width: "46%",
    height: 2,
    backgroundColor: GOLD,
    opacity: 1,
  },
  wicket: {
    alignItems: "center",
    marginBottom: 38,
    zIndex: 2,
  },
  stumps: {
    flexDirection: "row",
    gap: 9,
    alignItems: "flex-end",
  },
  stump: {
    width: 6,
    height: 62,
    borderRadius: 2,
    backgroundColor: GOLD,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 1,
    elevation: 2,
  },
  bail: {
    position: "absolute",
    top: -4,
    width: 15,
    height: 4,
    borderRadius: 3,
    backgroundColor: GOLD,
  },
  bailLeft: { left: 6 },
  bailRight: {
    position: "absolute",
    top: -4,
    right: 6,
    width: 15,
    height: 4,
    borderRadius: 3,
    backgroundColor: GOLD,
  },
  ballWrap: {
    position: "absolute",
    bottom: 96,
    zIndex: 3,
  },
  ball: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: GOLD,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  seam: {
    position: "absolute",
    width: 2,
    height: 16,
    borderRadius: 1,
    backgroundColor: "#C49610",
  },
  brand: {
    position: "absolute",
    left: 0,
    right: 0,
    alignItems: "center",
  },
  logo: {
    width: 148,
    height: 104,
  },
  bottom: {
    position: "absolute",
    bottom: 0,
    paddingHorizontal: 28,
  },
  loading: {
    color: colors.muted,
    fontSize: 12,
    letterSpacing: 2.4,
    textTransform: "uppercase",
    textAlign: "center",
    marginBottom: 12,
  },
  track: {
    height: 3,
    borderRadius: 2,
    backgroundColor: colors.line,
    overflow: "hidden",
  },
  fill: {
    height: 3,
    borderRadius: 2,
    backgroundColor: colors.ink,
  },
});
