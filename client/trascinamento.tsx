import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { Animated, Platform, View, type GestureResponderEvent } from "react-native";
import {
  adesso,
  COMANDI,
  ePosto,
  aggiungi,
  disponi,
  indiceIn,
  leggi,
  nelPunto,
  NUOVO,
  prova,
  riordina,
  salva,
  sposta,
  type Campo,
  type Disposizione,
  type Grandezza,
  type Scatola,
} from "./disposizione";
import { nuovoId, type Punto } from "./menu";
import { useMolla } from "./moto";
import { blocca } from "./nativo";
import { avvisa, registro, type Voce } from "./posto";
import { TENUTO, Tessera, type Tema } from "./tessera";
import { t } from "./testi";
import { riquadroDi, scorrevole, trascina } from "./web";

// Trascinare tessere e contenitori. Ogni passo si vede subito, si salva solo quando si lascia.

const VICINO = 32;

export interface Presa {
  chiave: string;
  misura: Grandezza;
  w: number;
  h: number;
  dx: number; // dove è stata afferrata
  dy: number;
}
interface Posizione {
  left: Animated.Value;
  top: Animated.Value;
}

export interface Trascinamento {
  presa: Presa | null;
  sulNuovo: boolean;
  dito: Animated.ValueXY;
  posizioni: Map<string, Posizione>;
  posti: RefObject<View | null>; // la fila dei posti in fondo, che resta visibile anche quando il pannello scorre
  tessera: Gesto;
  contenitore: Gesto;
}
export interface Gesto {
  cosa: "chiave" | "contenitore"; // di chi è il menu che si apre tenendo premuto
  prendi(chi: string, x: number, y: number): void;
  muovi(x: number, y: number): void;
  lascia(): void;
}

// `radice` è il nodo che contiene il campo, `campo` la geometria di adesso, `completa` la disposizione da cui partire.
export function useTrascinamento(radice: RefObject<View | null>, campo: Campo, completa: Disposizione): Trascinamento {
  const [presa, setPresa] = useState<Presa | null>(null);
  const [sulNuovo, setSulNuovo] = useState(false);
  const dito = useRef(new Animated.ValueXY()).current;
  const posizioni = useRef(new Map<string, Posizione>()).current;
  const posti = useRef<View>(null);
  const ora = useRef({ campo, completa });
  ora.current = { campo, completa };

  const gesti = useRef<Pick<Trascinamento, "tessera" | "contenitore"> | null>(null);
  if (!gesti.current) {
    const locale = (x: number, y: number) => {
      const base = riquadroDi(radice.current);
      return base ? { x: x - base.left, y: y - base.top } : null;
    };
    let mano: Presa | null = null;
    let nuovo = false;
    let scatola: { id: string; dx: number; dy: number; colonna: boolean; ultima: string | null } | null = null;

    const muoviTessera = (px: number, py: number) => {
      const punto = locale(px, py);
      if (!punto || !mano) return;
      const { chiave, dx, dy } = mano;
      dito.setValue({ x: punto.x - dx, y: punto.y - dy });
      if (adesso().sollevata) return; // tenuta ferma: può essere solo la richiesta del menu
      const { scatole } = ora.current.campo;
      const fila = riquadroDi(posti.current);
      const nellaFila = scatole.filter(ePosto);
      const sotto =
        fila && nelPunto({ x: fila.left, y: fila.top, w: fila.width, h: fila.height }, px, py)
          ? nellaFila[Math.min(Math.floor(((px - fila.left) / fila.width) * nellaFila.length), nellaFila.length - 1)]
          : scatole.find((s) => !ePosto(s) && nelPunto(s, punto.x, punto.y, 4));
      nuovo = sotto?.parte === "nuovo";
      setSulNuovo(nuovo);
      const d = leggi();
      const casa = d.find((c) => c.id === sotto?.id);
      if (!sotto || !casa) return;
      const senza = casa.voci.filter((v) => v.chiave !== chiave);
      let indice = senza.length;
      if (sotto.griglia) {
        const altre = sotto.voci.filter((v) => v.chiave !== chiave);
        const { x, y, w } = sotto.griglia;
        // L'indice conta solo le tessere che si vedono: lo riporto sull'elenco intero, con i plugin spenti in mezzo.
        const dopo = altre[indiceIn(disponi(altre, w).riquadri, punto.x - x, punto.y - y)];
        if (dopo) indice = senza.findIndex((v) => v.chiave === dopo.chiave);
      } else if (casa.voci.length > senza.length) return; // è già in questa linguetta
      if (casa.voci.findIndex((v) => v.chiave === chiave) !== indice)
        prova(sposta(d, chiave, casa.id, indice), `tessera:${chiave}`);
    };

    const muoviScatola = (px: number, py: number) => {
      const punto = locale(px, py);
      if (!punto || !scatola) return;
      const { id, dx, dy, colonna } = scatola;
      const posizione = posizioni.get(id);
      // Dove c'è una colonna sola si sposta in verticale, di lato cede appena.
      posizione?.left.setValue(colonna ? (punto.x - dx) * 0.1 : punto.x - dx);
      posizione?.top.setValue(punto.y - dy);
      const sotto = ora.current.campo.scatole.find((s) => s.id !== id && nelPunto(s, punto.x, punto.y));
      // Dopo uno scambio il vicino può ritrovarsi ancora sotto il dito: si aspetta di uscirne, o andrebbe avanti e indietro.
      if ((sotto?.id ?? null) === scatola.ultima) return;
      scatola.ultima = sotto?.id ?? null;
      if (sotto) prova(riordina(leggi(), id, sotto.id), `scatola:${id}`);
    };

    // Vicino al bordo il pannello scorre da solo, più in fretta quanto più ci si avvicina.
    let fermaCorsa = () => {};
    const corsa = (muovi: Gesto["muovi"]): Gesto["muovi"] => {
      let ultimo: [number, number] | null = null;
      let turno = 0;
      const passo = () => {
        turno = requestAnimationFrame(passo);
        const s = scorrevole(radice.current);
        const r = riquadroDi(s);
        if (!s || !r || !ultimo) return;
        const y = ultimo[1];
        const alto = r.top + (adesso().modifica ? COMANDI : 0);
        const fila = mano ? riquadroDi(posti.current) : null;
        const basso = Math.min(r.top + r.height, fila?.top ?? Infinity);
        if (fila && y > basso) return; // sta scegliendo un posto
        const spinta = y < alto + VICINO ? y - alto - VICINO : Math.max(y - basso + VICINO, 0);
        const prima = s.scrollTop;
        s.scrollTop += Math.max(-VICINO, Math.min(spinta, VICINO)) / 4;
        if (s.scrollTop !== prima) muovi(...ultimo);
      };
      turno = requestAnimationFrame(passo);
      fermaCorsa = () => cancelAnimationFrame(turno);
      return (x, y) => {
        ultimo = [x, y];
        muovi(x, y);
      };
    };
    let segue: Gesto["muovi"] = () => {};

    gesti.current = {
      tessera: {
        cosa: "chiave",
        prendi(chiave, x, y) {
          const punto = locale(x, y);
          const casa = ora.current.campo.scatole.find((s) => s.griglia && s.voci.some((v) => v.chiave === chiave));
          const voce = casa?.voci.find((v) => v.chiave === chiave);
          if (!punto || !casa?.griglia || !voce) return;
          const r = disponi(casa.voci, casa.griglia.w).riquadri.find((r) => r.chiave === chiave);
          if (!r) return;
          // Un'icona allargata dal mouse torna alla sua misura: la presa resta comunque dentro la tessera.
          const dx = Math.min(Math.max(punto.x - casa.griglia.x - r.x, 8), r.w - 8);
          mano = { chiave, misura: voce.misura, w: r.w, h: r.h, dx, dy: punto.y - casa.griglia.y - r.y };
          setPresa(mano);
          adesso().casa = casa.id;
          prova(ora.current.completa, `tessera:${chiave}`);
          segue = corsa(muoviTessera);
          segue(x, y);
        },
        muovi: (x, y) => segue(x, y),
        lascia() {
          fermaCorsa();
          if (mano) {
            const id = nuovoId();
            salva(nuovo ? sposta(aggiungi(leggi(), id, t("newGroup")), mano.chiave, id, 0) : leggi());
          }
          mano = null;
          nuovo = false;
          setPresa(null);
          setSulNuovo(false);
        },
      },
      contenitore: {
        cosa: "contenitore",
        prendi(id, x, y) {
          const punto = locale(x, y);
          const s = ora.current.campo.scatole.find((s) => s.id === id && s.parte !== "sbirciata");
          if (!punto || !s) return;
          const colonna =
            ora.current.campo.scatole.every((altra) => altra.parte !== "aperta" || altra.x === 0) && s.parte === "aperta";
          scatola = { id, dx: punto.x - s.x, dy: punto.y - s.y, colonna, ultima: null };
          prova(ora.current.completa, `scatola:${id}`);
          segue = corsa(muoviScatola);
          segue(x, y);
        },
        muovi: (x, y) => segue(x, y),
        lascia() {
          fermaCorsa();
          if (scatola) salva(leggi());
          scatola = null;
        },
      },
    };
  }
  return { presa, sulNuovo, dito, posizioni, posti, ...gesti.current };
}

// Afferra ciò che contiene. Il gesto segue la finestra, perché la cosa trascinata cambia posto strada facendo.
interface PropsPresa {
  chi: string;
  gesto: Gesto;
  apriMenu(punto: Punto): void;
  style?: object;
  children: ReactNode;
}
function PresaWeb({ chi, gesto, style, children }: PropsPresa) {
  const nodo = useRef<View>(null);
  useEffect(() => trascina(nodo.current, { ...gesto, prendi: (x, y) => gesto.prendi(chi, x, y) }), [chi, gesto]);
  return (
    <View ref={nodo} collapsable={false} style={style}>
      {children}
    </View>
  );
}

// Col dito: un tocco preme, tenendo premuto si apre il menu. Da lì si entra in modifica, dove invece la cosa si solleva e
// si trascina. Prima di allora il dito fa scorrere la lista come sempre.
const FERMO = 8;
// In modifica basta un attimo, i puntini di un gruppo si prendono subito.
const attesa = (cosa: Gesto["cosa"]) => (!adesso().modifica ? TENUTO : cosa === "chiave" ? 150 : 0);
function PresaNativa({ chi, gesto, apriMenu, style, children }: PropsPresa) {
  const dito = useRef({
    x: 0,
    y: 0,
    presa: false, // il tocco è nostro
    inMano: false, // e sta trascinando
    attesa: undefined as ReturnType<typeof setTimeout> | undefined,
  }).current;
  const fine = (scelto: boolean) => {
    clearTimeout(dito.attesa);
    if (!dito.presa) return;
    dito.presa = false;
    blocca(false);
    if (!dito.inMano) return;
    dito.inMano = false;
    const ferma = adesso().sollevata === true;
    adesso().sollevata = false;
    gesto.lascia();
    if (ferma && scelto) apriMenu({ x: dito.x, y: dito.y, [gesto.cosa]: chi });
  };
  const lontano = ({ pageX, pageY }: GestureResponderEvent["nativeEvent"]) =>
    Math.hypot(pageX - dito.x, pageY - dito.y) > FERMO;
  useEffect(() => () => fine(false), []); // se sparisce mentre è in mano, la barra torna libera
  return (
    <View
      collapsable={false}
      style={style}
      onTouchStart={({ nativeEvent }) => {
        fine(false);
        if (nativeEvent.touches.length > 1) return;
        dito.x = nativeEvent.pageX;
        dito.y = nativeEvent.pageY;
        dito.attesa = setTimeout(() => {
          dito.presa = true;
          blocca(true);
          if (!adesso().modifica) return apriMenu({ x: dito.x, y: dito.y, [gesto.cosa]: chi });
          dito.inMano = true;
          adesso().sollevata = true;
          gesto.prendi(chi, dito.x, dito.y);
        }, attesa(gesto.cosa));
      }}
      onTouchMove={({ nativeEvent }) => {
        if (!dito.presa) {
          if (lontano(nativeEvent)) clearTimeout(dito.attesa);
          return;
        }
        if (!dito.inMano) return;
        if (adesso().sollevata) {
          if (!lontano(nativeEvent)) return;
          adesso().sollevata = false;
          avvisa();
        }
        gesto.muovi(nativeEvent.pageX, nativeEvent.pageY);
      }}
      onTouchEnd={() => fine(true)}
      onTouchCancel={() => fine(false)}
      // Appena si muove, il dito è solo suo: la tessera sotto non si preme e gli altri gesti si fermano.
      onMoveShouldSetResponderCapture={() => dito.presa}
      onResponderGrant={() => true}
      onResponderTerminationRequest={() => false}
    >
      {children}
    </View>
  );
}
export const Presa = Platform.OS === "web" ? PresaWeb : PresaNativa;
// Nel telefono i lettori di schermo saltano ciò che sta in un elemento senza misura, quindi lì copre tutta la griglia.
export const SUL_POSTO =
  Platform.OS === "web"
    ? ({ position: "absolute", left: 0, top: 0 } as const)
    : ({ position: "absolute", left: 0, top: 0, right: 0, bottom: 0, pointerEvents: "box-none" } as const);

// Il riquadro di un contenitore: scivola al suo posto, oppure sta in mano a chi lo trascina.
export function Cassa({
  s,
  g,
  tema,
  fermo,
  subito,
  children,
}: {
  s: Scatola;
  tema: Tema;
  g: Trascinamento;
  fermo: boolean;
  subito: boolean;
  children: ReactNode;
}) {
  const inMano = adesso().inMano === `scatola:${s.id}` && s.parte !== "sbirciata";
  const presto = subito || fermo;
  const left = useMolla(s.x, presto, inMano);
  const top = useMolla(s.y, presto, inMano);
  const width = useMolla(s.w, presto);
  // Ciò che si apre sotto una linguetta cresce da zero.
  const height = useMolla(s.h, presto, false, s.parte === "sbirciata" ? 0 : s.h);
  const alzata = useMolla(inMano ? 1 : 0, fermo);
  useEffect(() => {
    if (s.parte === "sbirciata") return;
    const mia = { left, top };
    g.posizioni.set(s.id, mia);
    return () => {
      if (g.posizioni.get(s.id) === mia) g.posizioni.delete(s.id);
    };
  }, [left, s.id, s.parte, g.posizioni, top]);
  return (
    <Animated.View
      {...(s.parte === "sbirciata" ? {} : { testID: `scatola-${s.id}` })}
      style={{
        position: "absolute",
        left,
        top,
        width,
        height,
        zIndex: inMano ? 2 : 0,
        transform: [{ scale: alzata.interpolate({ inputRange: [0, 1], outputRange: [1, 1.02] }) }],
        ...(inMano
          ? {
              borderRadius: s.parte === "chiusa" ? 12 : 18,
              backgroundColor: tema.colors.surface2,
              boxShadow: "0 12px 32px rgba(0, 0, 0, 0.32)",
            }
          : {}),
      }}
    >
      {children}
    </Animated.View>
  );
}

// La tessera sollevata, che segue il puntatore sopra a tutto.
export function InMano({ g, voci, tema, fermo }: { g: Trascinamento; voci: Map<string, Voce>; tema: Tema; fermo: boolean }) {
  const { presa } = g;
  const alzata = useMolla(presa ? 1 : 0, fermo);
  const voce = presa && voci.get(presa.chiave);
  if (!presa || !voce) return null;
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: "absolute",
        left: 0,
        top: 0,
        width: presa.w,
        height: presa.h,
        zIndex: 3,
        borderRadius: 12,
        backgroundColor: tema.colors.surface2,
        boxShadow: "0 12px 32px rgba(0, 0, 0, 0.32)",
        transform: [
          ...g.dito.getTranslateTransform(),
          { scale: alzata.interpolate({ inputRange: [0, 1], outputRange: [1, 1.05] }) },
        ],
      }}
    >
      <Tessera
        voce={voce}
        vivo={registro().vivi.get(presa.chiave)}
        misura={presa.misura}
        riquadro={{ chiave: presa.chiave, x: 0, y: 0, w: presa.w, h: presa.h }}
        tema={tema}
        fermo={fermo}
        subito
      />
    </Animated.View>
  );
}
