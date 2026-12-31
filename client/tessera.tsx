import type { PluginScreenProps } from "@getpaseo/plugin/client";
import { Icon } from "@getpaseo/plugin/client/ui";
import { useEffect, useRef, useState, type ComponentType, type ReactNode } from "react";
import { Animated, Platform, Pressable, Text, View } from "react-native";
import type { Grandezza, Riquadro } from "./disposizione";
import { useMolla } from "./moto";
import type { Vivo, Voce } from "./posto";
import { Squircle } from "./squircle";
import { lato } from "./testi";
import { nascondiSpiegazione, spiega } from "./web";

export type Tema = PluginScreenProps["theme"];

// Trasparenza su un colore del tema, scritto in esadecimale o rgb.
export function velo(colore: string, alfa: number): string {
  const esa = /^#([0-9a-f]{6})/i.exec(colore)?.[1];
  const rgb = esa
    ? [0, 2, 4].map((i) => parseInt(esa.slice(i, i + 2), 16))
    : /^rgba?\((\d+)[\s,]+(\d+)[\s,]+(\d+)/i.exec(colore)?.slice(1, 4);
  return rgb ? `rgba(${rgb.join(", ")}, ${alfa})` : colore;
}

// Col dito, tenere premuto solleva la cosa o ne apre il menu: quando si lascia non deve anche premerla.
export const TENUTO = 320;
export const tenuta = Platform.OS === "web" ? {} : { delayLongPress: TENUTO, onLongPress: () => {} };

type Disegno = ComponentType<{ size: number; color: string }>;

function Glifo({ icona, riserva, size, color }: { icona: unknown; riserva: string; size: number; color: string }) {
  if (typeof icona === "function") {
    const Fatto = icona as Disegno;
    return <Fatto size={size} color={color} />;
  }
  if (typeof icona === "object" && icona) return <Icon icon={icona as { svg: string }} size={size} color={color} />;
  return <Icon name={typeof icona === "string" ? icona : riserva} size={size} color={color} />;
}

// Il contenuto nuovo entra in dissolvenza quando la tessera cambia misura.
export function Comparsa({ fermo, alto, children }: { fermo: boolean; alto?: number; children: ReactNode }) {
  const opacita = useRef(new Animated.Value(fermo ? 1 : 0)).current;
  useEffect(() => {
    Animated.timing(opacita, { toValue: 1, duration: fermo ? 0 : 200, useNativeDriver: true }).start();
  }, [fermo, opacita]);
  return <Animated.View style={{ ...(alto ? { height: alto } : { flex: 1 }), opacity: opacita }}>{children}</Animated.View>;
}

// Ciò che compare solo ogni tanto: entra e poi esce in dissolvenza, tenendo l'ultimo contenuto finché non è sparito.
export function Svanisce({ aperta, fermo, children }: { aperta: boolean; fermo: boolean; children: ReactNode }) {
  const [montata, setMontata] = useState(aperta);
  const ultimi = useRef(children);
  if (aperta) ultimi.current = children;
  const opacita = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (aperta) setMontata(true);
    const moto = Animated.timing(opacita, { toValue: aperta ? 1 : 0, duration: fermo ? 0 : 180, useNativeDriver: true });
    moto.start(({ finished }) => finished && !aperta && setMontata(false));
    return () => moto.stop();
  }, [aperta, fermo, opacita]);
  if (!montata && !aperta) return null;
  return (
    <Animated.View
      pointerEvents={aperta ? "box-none" : "none"}
      style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0, zIndex: 1, opacity: opacita }}
    >
      {ultimi.current}
    </Animated.View>
  );
}

interface PropsContenuto {
  voce: Voce;
  vivo: Vivo | undefined;
  tema: Tema;
}

function pezzi({ voce, vivo, tema }: PropsContenuto) {
  const { foreground, foregroundMuted } = tema.colors;
  const { valore, nota, colore } = vivo ?? {};
  const tinta = colore ?? (vivo?.active ? foreground : foregroundMuted);
  const glifo = (size: number) => <Glifo icona={vivo?.icon} riserva={voce.icona} size={size} color={tinta} />;
  const nome = (
    <Text
      numberOfLines={1}
      style={{ flexShrink: 1, textAlign: lato(), color: foreground, fontSize: 13, lineHeight: 16, fontWeight: "500" }}
    >
      {voce.nome}
    </Text>
  );
  const dati =
    valore || nota ? (
      <Text
        numberOfLines={1}
        style={{ textAlign: lato(), color: foregroundMuted, fontSize: 12, lineHeight: 16, fontVariant: ["tabular-nums"] }}
      >
        {valore ? <Text style={{ color: foreground, fontWeight: "600" }}>{valore}</Text> : null}
        {valore && nota ? " " : ""}
        {nota}
      </Text>
    ) : null;
  return { glifo, nome, dati };
}

// Icona piccola. Tutto segue la larghezza: quando la tessera si apre, l'icona scivola a sinistra e il testo affiora.
function Icona({ larghezza, mini, ...props }: PropsContenuto & { larghezza: Animated.Value; mini: boolean }) {
  const { glifo, nome, dati } = pezzi(props);
  const { foreground, surface0 } = props.tema.colors;
  const { valore: testo, livello } = props.vivo ?? {};
  // Nel pallino ci sta solo un numero: «18°» o «live» si leggono aprendo la tessera.
  const valore = testo && /^\d{1,3}\+?$/.test(testo) ? testo : undefined;
  const segue = (da: number[], a: number[]) =>
    larghezza.interpolate({ inputRange: da, outputRange: a, extrapolate: "clamp" });
  return (
    <View style={{ flex: 1, flexDirection: "row", alignItems: "center", overflow: "hidden" }}>
      <Animated.View
        style={{ width: mini ? segue([0, 34, 56], [0, 34, 32]) : segue([0, 48, 72], [0, 48, 36]), alignItems: "center" }}
      >
        {glifo(mini ? 14 : 18)}
      </Animated.View>
      <Animated.View style={{ width: mini ? 84 : 98, opacity: segue([72, mini ? 112 : 124], [0, 1]) }}>
        {nome}
        {mini ? null : dati}
      </Animated.View>
      {valore && livello === undefined && mini ? (
        // Nella mini il numero non ci sta: un punto dice che c'è qualcosa da vedere.
        <Animated.View
          pointerEvents="none"
          style={{
            position: "absolute",
            top: 4,
            left: segue([0, 34], [-8, 24]),
            width: 6,
            height: 6,
            borderRadius: 3,
            backgroundColor: foreground,
          }}
        />
      ) : valore && livello === undefined ? (
        <Animated.View
          pointerEvents="none"
          style={{
            position: "absolute",
            top: 4,
            left: segue([0, 48], [-22, 26]),
            minWidth: 16,
            paddingHorizontal: 4,
            borderRadius: 8,
            alignItems: "center",
            backgroundColor: foreground,
            opacity: segue([26, 40, 52, 72], [0, 1, 1, 0]),
          }}
        >
          <Text style={{ color: surface0, fontSize: 10, lineHeight: 16, fontWeight: "700" }}>{valore}</Text>
        </Animated.View>
      ) : null}
    </View>
  );
}

function Contenuto({ misura, ...props }: PropsContenuto & { misura: Exclude<Grandezza, "piccola" | "mini"> }) {
  const { glifo, nome, dati } = pezzi(props);
  const { trailing, scheda } = props.vivo ?? {};
  if (misura === "media") {
    return (
      <View style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 12 }}>
        {glifo(16)}
        <View style={{ flex: 1 }}>
          {nome}
          {dati}
        </View>
      </View>
    );
  }
  const riga = (
    <View style={{ height: 32, flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 12 }}>
      {glifo(16)}
      <View style={{ flex: 1 }}>{nome}</View>
      {misura === "larga" && trailing ? trailing : dati}
    </View>
  );
  if (misura === "larga") return riga;
  return (
    <View style={{ flex: 1 }}>
      {riga}
      <View style={{ flex: 1, justifyContent: "center", paddingHorizontal: 12, paddingBottom: 8 }}>{scheda}</View>
    </View>
  );
}

// Una tessera del pannello: sta dove dice il riquadro e ci arriva scivolando.
export function Tessera(props: {
  voce: Voce;
  vivo: Vivo | undefined;
  misura: Grandezza;
  riquadro: Riquadro;
  tema: Tema;
  fermo: boolean;
  subito: boolean; // la larghezza della barra sta cambiando: niente inseguimento
  scelta?: boolean;
  fantasma?: boolean;
  via?: boolean; // è già altrove, ma il dito che la trascina è partito da qui
  onPress?: ((evento: never) => void) | undefined;
}) {
  const { voce, vivo, misura, riquadro, tema, fermo, scelta = false, fantasma = false, via = false } = props;
  const subito = props.subito || fermo;
  const [sopra, setSopra] = useState(false);
  const left = useMolla(riquadro.x, subito);
  const top = useMolla(riquadro.y, subito);
  const width = useMolla(riquadro.w, subito);
  const height = useMolla(riquadro.h, subito);
  const pieno = useMolla(Math.min(Math.max(vivo?.livello ?? 0, 0), 1), fermo);
  const etichetta = vivo?.label ?? voce.nome;
  const { foreground } = tema.colors;
  const nodo = useRef<View>(null);
  useEffect(() => nascondiSpiegazione, []);
  // «Sessioni accese. Memoria usata 81%…»: il nome c'è già nel titolo, resta la parte che cambia.
  const adesso = etichetta.includes(". ") ? etichetta.slice(etichetta.indexOf(". ") + 2) : undefined;
  const barra = misura !== "grande" && vivo?.livello !== undefined;

  return (
    <Animated.View style={{ position: "absolute", left, top, width, height, opacity: via ? 0 : fantasma ? 0.25 : 1 }}>
      <Pressable
        ref={nodo}
        testID={`tessera-${voce.chiave}`}
        accessibilityRole="button"
        accessibilityLabel={etichetta}
        accessibilityState={{ selected: scelta || vivo?.active === true }}
        onHoverIn={() => {
          setSopra(true);
          spiega(nodo.current, {
            nome: voce.nome,
            cosa: voce.cosa,
            adesso,
            fondo: tema.colors.surface2,
            testo: foreground,
            tenue: tema.colors.foregroundMuted,
          });
        }}
        onHoverOut={() => {
          setSopra(false);
          nascondiSpiegazione();
        }}
        onPressIn={nascondiSpiegazione}
        onPress={props.onPress as never}
        {...tenuta}
        style={{ flex: 1 }}
      >
        {({ pressed }) => (
          <Squircle
            radius={misura === "mini" ? 10 : 12}
            esterno={{ flex: 1, transform: [{ scale: pressed && !fermo ? 0.97 : 1 }] }}
            style={{
              flex: 1,
              backgroundColor: velo(foreground, scelta ? 0.2 : pressed ? 0.16 : sopra || vivo?.active ? 0.12 : 0.06),
            }}
          >
            {barra ? (
              <Animated.View
                pointerEvents="none"
                style={{
                  position: "absolute",
                  left: 0,
                  top: 0,
                  bottom: 0,
                  width: pieno.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"] }),
                  backgroundColor: velo(vivo?.colore ?? foreground, 0.16),
                }}
              />
            ) : null}
            <Comparsa key={misura} fermo={fermo}>
              {misura === "piccola" || misura === "mini" ? (
                <Icona mini={misura === "mini"} voce={voce} vivo={vivo} tema={tema} larghezza={width} />
              ) : (
                <Contenuto voce={voce} vivo={vivo} misura={misura} tema={tema} />
              )}
            </Comparsa>
          </Squircle>
        )}
      </Pressable>
    </Animated.View>
  );
}
