import type { PropsWithChildren } from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import { getSvgPath } from "./figma-squircle";
import { Platform, StyleSheet, View, type LayoutChangeEvent, type StyleProp, type ViewStyle } from "react-native";

type SquircleProps = PropsWithChildren<{
  // Stile del contenuto clippato (colore, padding, flex). Con un bordo, le dimensioni valgono per il contenuto.
  style?: StyleProp<ViewStyle>;
  // Stile del contenitore esterno (flex, posizione assoluta), fuori dal clip.
  esterno?: StyleProp<ViewStyle>;
  radius?: number;
  fill?: boolean;
}>;

// Il percorso di figma-squircle parte da (0,0). Le uniche coordinate assolute sono M e L, quindi basta
// spostare quelle per traslare il percorso. I comandi relativi (c, a) restano validi così come sono.
function spostaPercorso(percorso: string, delta: number): string {
  return percorso.replace(
    /([ML])\s*(-?\d+(?:\.\d+)?(?:e-?\d+)?)\s+(-?\d+(?:\.\d+)?(?:e-?\d+)?)/g,
    (_, comando: string, x: string, y: string) => `${comando} ${Number(x) + delta} ${Number(y) + delta}`,
  );
}

type Misura = { width: number; height: number };

/**
 * Angoli con smoothing 1 (stile Figma). Su web un percorso misurato applica il clip, su nativo il
 * borderRadius con borderCurve continuous.
 *
 * Il clip taglia anche bordo e ombra, quindi il bordo (borderWidth/borderColor in style) non viene mai
 * disegnato sull'elemento clippato. Su web il bordo diventa un livello fratello assoluto, fuori dal clip:
 * un riempimento del colore del bordo con un foro a forma di squircle ridotto di `spessore` su ogni lato.
 * Il contenuto sta dentro, inset di `spessore`.
 *
 * Durante un'animazione di altezza il layout cambia a ogni frame: la misura arriva al massimo una volta per
 * frame (requestAnimationFrame), arrotondata al pixel, e i percorsi si ricalcolano solo quando cambia davvero.
 */
export function Squircle({ children, style, esterno, radius = 20, fill = true }: SquircleProps) {
  const [misura, setMisura] = useState<Misura>({ width: 0, height: 0 });
  const attuale = useRef<Misura>({ width: 0, height: 0 });
  const prossima = useRef<Misura | null>(null);
  const frame = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (frame.current !== null && typeof cancelAnimationFrame === "function") cancelAnimationFrame(frame.current);
    },
    [],
  );

  const applica = () => {
    frame.current = null;
    const nuova = prossima.current;
    prossima.current = null;
    if (!nuova || (nuova.width === attuale.current.width && nuova.height === attuale.current.height)) return;
    attuale.current = nuova;
    setMisura(nuova);
  };

  const onLayout = (event: LayoutChangeEvent) => {
    const width = Math.round(event.nativeEvent.layout.width);
    const height = Math.round(event.nativeEvent.layout.height);
    const riferimento = prossima.current ?? attuale.current;
    if (riferimento.width === width && riferimento.height === height) return;
    prossima.current = { width, height };
    if (frame.current !== null) return;
    if (typeof requestAnimationFrame !== "function") {
      applica();
      return;
    }
    frame.current = requestAnimationFrame(applica);
  };

  const resolved = StyleSheet.flatten(style) ?? {};
  const { borderWidth, borderColor, ...resto } = resolved;
  const spessore = typeof borderWidth === "number" && borderWidth > 0 ? borderWidth : 0;
  const { width, height } = misura;
  const misurato = Platform.OS === "web" && width > 0 && height > 0;
  const anelloVisibile = misurato && spessore > 0 && width > 2 * spessore && height > 2 * spessore;

  // Percorsi calcolati una volta per dimensione: i re-render della tessera non rifanno il calcolo.
  const forme = useMemo(() => {
    if (!misurato) return null;
    const esternoPercorso = getSvgPath({ width, height, cornerRadius: radius, cornerSmoothing: 1 });
    if (!anelloVisibile) return { esterno: esternoPercorso, interno: null, anello: null };
    const interno = getSvgPath({
      width: width - 2 * spessore,
      height: height - 2 * spessore,
      cornerRadius: Math.max(radius - spessore, 0),
      cornerSmoothing: 1,
    });
    // Anello = area fra il percorso esterno e quello interno traslato di s (regola evenodd, senza buchi di colore).
    return {
      esterno: esternoPercorso,
      interno,
      anello: `path(evenodd, '${esternoPercorso} ${spostaPercorso(interno, spessore)}')`,
    };
  }, [misurato, anelloVisibile, width, height, radius, spessore]);

  const contenitore: ViewStyle = fill ? { width: "100%", alignSelf: "stretch" } : { alignSelf: "flex-start" };
  const base: ViewStyle = {
    width: fill ? "100%" : undefined,
    alignSelf: fill ? "stretch" : "flex-start",
    overflow: "hidden",
    borderRadius: radius,
    borderCurve: "continuous",
  };

  let anello: ViewStyle | undefined;
  let stileContenuto: StyleProp<ViewStyle>;
  if (anelloVisibile && forme?.anello && forme.interno) {
    // Il contenuto è inset di `spessore`: raggio ridotto di `spessore`, percorso ridotto, margine uguale allo spessore.
    const s = spessore;
    anello = { clipPath: forme.anello } as ViewStyle;
    stileContenuto = [
      {
        alignSelf: fill ? "stretch" : "flex-start",
        margin: s,
        overflow: "hidden",
        borderRadius: Math.max(radius - s, 0),
        borderCurve: "continuous",
      },
      resto,
      { clipPath: `path('${forme.interno}')` } as ViewStyle,
    ];
  } else if (misurato && forme) {
    // Senza bordo: il clip pieno è il solo effetto. Il bordo, se c'è, è già escluso da `resto`.
    stileContenuto = [base, resto, { clipPath: `path('${forme.esterno}')` } as ViewStyle];
  } else {
    // Nativo, o web non ancora misurato: borderRadius e borderCurve fanno da clip, il bordo resta sul contenuto.
    stileContenuto = [base, resolved];
  }

  return (
    <View onLayout={onLayout} style={[contenitore, esterno]}>
      {anello ? (
        <View
          pointerEvents="none"
          style={[{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: borderColor }, anello]}
        />
      ) : null}
      <View style={stileContenuto}>{children}</View>
    </View>
  );
}
