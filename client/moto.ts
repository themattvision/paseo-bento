import { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Animated } from "react-native";

export function useFermo(): boolean {
  const [fermo, setFermo] = useState(false);
  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then(setFermo);
    const ascolto = AccessibilityInfo.addEventListener("reduceMotionChanged", setFermo);
    return () => ascolto.remove();
  }, []);
  return fermo;
}

// Molla senza rimbalzo che riparte sempre dal punto in cui si trova. `sospesa` la lascia in mano a chi trascina.
export function useMolla(meta: number, subito: boolean, sospesa = false, partenza = meta): Animated.Value {
  const valore = useRef(new Animated.Value(subito ? meta : partenza)).current;
  useEffect(() => {
    if (sospesa) {
      valore.stopAnimation();
      return;
    }
    if (subito) {
      valore.setValue(meta);
      return;
    }
    Animated.spring(valore, { toValue: meta, stiffness: 320, damping: 36, mass: 1, useNativeDriver: false }).start();
  }, [meta, subito, sospesa, valore]);
  return valore;
}
