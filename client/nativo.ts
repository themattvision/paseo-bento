import { Component, type ComponentType } from "react";
import { Platform, TurboModuleRegistry } from "react-native";
import type { Riga } from "./web";

// Nell'app del telefono non c'è una pagina da leggere. Le stesse cose si trovano nell'albero di React, partendo da un
// componente nostro e risalendo. Se un giorno Paseo o React cambiano forma, le righe dei plugin restano quelle normali.
interface Fibra {
  tag: number;
  type: unknown;
  key: string | null;
  return: Fibra | null;
  child: Fibra | null;
  sibling: Fibra | null;
  alternate: Fibra | null;
  memoizedProps: Record<string, unknown> | string | null;
  stateNode: unknown;
}
const NATIVA = 5; // un elemento disegnato davvero
const TESTO = 6;
const PORTALE = 4;

let sonda: Component | null = null;

// Va messa nel pannello: da qui si risale alla barra di Paseo.
export class Sonda extends Component {
  override componentDidMount() {
    sonda = this;
  }
  override componentWillUnmount() {
    if (sonda === this) sonda = null;
  }
  override render() {
    return null;
  }
}

const props = (f: Fibra): Record<string, unknown> =>
  typeof f.memoizedProps === "object" && f.memoizedProps ? f.memoizedProps : {};

function figli(f: Fibra): Fibra[] {
  const tutti: Fibra[] = [];
  for (let c = f.child; c; c = c.sibling) tutti.push(c);
  return tutti;
}

// React tiene due copie di ogni nodo. Questa è quella che si vede adesso, o niente se il nodo non c'è più.
export function attuale(f: Fibra): Fibra | null {
  const strada: Fibra[] = [];
  for (let n: Fibra | null = f; n; n = n.return) strada.push(n);
  let qui = (strada.pop()?.stateNode as { current?: Fibra } | null)?.current ?? null;
  while (qui && strada.length > 0) {
    const cercata = strada.pop();
    qui = figli(qui).find((c) => c === cercata || c.alternate === cercata) ?? null;
  }
  return qui;
}

// Tutti i nodi che rispondono, senza cercare dentro quelli già trovati né nelle finestre aperte sopra la barra.
function trova(f: Fibra, giusta: (f: Fibra) => boolean): Fibra[] {
  return figli(f).flatMap((c) =>
    c.tag === PORTALE || /Modal/.test(String(c.type)) ? [] : giusta(c) ? [c] : trova(c, giusta),
  );
}
const testi = (f: Fibra): string[] => trova(f, (c) => c.tag === TESTO).map((c) => String(c.memoizedProps));

function risali(): Fibra[] {
  const strada: Fibra[] = [];
  const mia = (sonda as { _reactInternals?: Fibra } | null)?._reactInternals;
  for (let n = mia ? attuale(mia) : null; n; n = n.return) strada.push(n);
  return strada;
}

const eVoce = (f: Fibra) => f.key !== null && Boolean(props(f).group) && typeof props(f).section === "string";
const eRiga = (f: Fibra) => {
  const { testID, label, onPress } = props(f);
  return (
    typeof f.type !== "string" &&
    typeof testID === "string" &&
    testID.startsWith("plugin-sidebar-") &&
    typeof label === "string" &&
    typeof onPress === "function"
  );
};

export function leggiRiga(f: Fibra): Riga {
  const { testID, label, isActive, icon } = props(f);
  const nome = String(label);
  const scritti = testi(f);
  const suo = scritti.indexOf(nome);
  const dato = scritti
    .filter((_, i) => i !== suo)
    .join("")
    .trim();
  return {
    chiave: String(testID),
    nome,
    dato: dato.length > 12 ? "" : dato,
    attiva: isActive === true,
    disegno: (icon as ComponentType<{ size: number; color: string }> | null) ?? "",
    premi: () => (props(attuale(f) ?? f).onPress as () => void)(),
  };
}

// Cambia un elemento già disegnato, senza passare da chi l'ha disegnato.
function imposta(f: Fibra, valori: object): void {
  const { canonical } = (f.stateNode ?? {}) as { canonical?: { publicInstance?: { setNativeProps?(p: object): void } } };
  canonical?.publicInstance?.setNativeProps?.(valori);
}

const NASCOSTA = {
  style: { position: "absolute", left: 0, right: 0, top: 0, opacity: 0 },
  pointerEvents: "none",
  accessibilityElementsHidden: true,
  importantForAccessibility: "no-hide-descendants",
};
const VISIBILE = {
  style: { position: "relative", left: "auto", right: "auto", top: "auto", opacity: 1 },
  pointerEvents: "auto",
  accessibilityElementsHidden: false,
  importantForAccessibility: "auto",
};
const OGNI = 400; // qui non c'è chi avvisa quando una riga cambia, si riguarda

export function righeNative(dai: (righe: Riga[]) => void): () => void {
  const nascosti = new Map<unknown, Fibra>();
  const leggi = () => {
    const mia = risali().find(eVoce);
    if (!mia?.return) return;
    const righe: Riga[] = [];
    for (const voce of figli(mia.return)) {
      if (voce === mia || !eVoce(voce)) continue;
      const sue = trova(voce, eRiga);
      const nodi = trova(voce, (f) => f.tag === NATIVA);
      const nota = nodi.some((f) => nascosti.has(f.stateNode));
      // Una voce che disegna anche altro resta com'è: nasconderla farebbe sparire qualcosa.
      if (sue.length === 0 || (!nota && testi(voce).length !== sue.flatMap(testi).length)) continue;
      for (const f of nodi) {
        if (nascosti.has(f.stateNode)) continue;
        nascosti.set(f.stateNode, f);
        imposta(f, NASCOSTA);
      }
      righe.push(...sue.map(leggiRiga));
    }
    dai(righe);
  };
  leggi();
  const giro = setInterval(leggi, OGNI);
  return () => {
    clearInterval(giro);
    for (const f of nascosti.values()) imposta(f, VISIBILE);
  };
}

// --- Mentre si trascina, la lista della barra non deve scorrere e la barra non deve chiudersi.
interface Lista {
  scrollTo(dove: { y: number; animated: boolean }): void;
}
interface Misurabile {
  getBoundingClientRect(): { left: number; top: number; width: number; height: number };
  scrollTop: number;
  scrollHeight: number;
  clientHeight: number;
}
const eLista = (f: Fibra) => f.tag === NATIVA && /^(RCT)?ScrollView$/.test(String(f.type));

let sblocca = () => {};
export function blocca(si: boolean): void {
  sblocca();
  sblocca = () => {};
  if (!si) return;
  const strada = risali();
  const liste = strada.filter((f) => eLista(f) && props(f).scrollEnabled !== false);
  for (const f of liste) imposta(f, { scrollEnabled: false });
  const mani = strada.flatMap((f) => {
    const g = props(f).gesture as { toGestureArray?(): { handlerTag: number; config?: { enabled?: boolean } }[] } | undefined;
    return (g?.toGestureArray?.() ?? []).filter(({ config }) => config?.enabled !== false).map((m) => m.handlerTag);
  });
  const altri = (enabled: boolean) => {
    if (Platform.OS === "ios") {
      const gesti = TurboModuleRegistry.get("RNGestureHandlerModule") as {
        updateGestureHandlerConfig?(id: number, c: object): void;
        flushOperations?(): void;
      } | null;
      for (const id of mani) gesti?.updateGestureHandlerConfig?.(id, { enabled });
      gesti?.flushOperations?.();
      return;
    }
    // Su Android un gesto spento non si riaccende più (difetto della libreria), quindi si dice al sistema che questo
    // tocco è nostro: gli altri lo lasciano perdere fino a quando il dito si alza.
    const nodo = (strada.find((f) => f.tag === NATIVA)?.stateNode as { node?: unknown } | undefined)?.node;
    const { nativeFabricUIManager: fabric } = globalThis as unknown as {
      nativeFabricUIManager?: { setIsJSResponder(nodo: unknown, si: boolean, blocca: boolean): void };
    };
    if (nodo) fabric?.setIsJSResponder(nodo, !enabled, !enabled);
  };
  altri(false);
  sblocca = () => {
    altri(true);
    for (const f of liste) imposta(f, { scrollEnabled: true });
  };
}

// La lista che scorre attorno al pannello, con gli stessi nomi del browser.
export function scorrevoleNativo() {
  const strada = risali();
  const f = strada.find(eLista);
  const lista = strada.map((n) => n.stateNode as Partial<Lista> | null).find((n) => typeof n?.scrollTo === "function");
  const nodo = (f?.stateNode as { canonical?: { publicInstance?: Misurabile } } | undefined)?.canonical?.publicInstance;
  if (!nodo?.getBoundingClientRect || !lista) return null;
  return {
    getBoundingClientRect: () => nodo.getBoundingClientRect(),
    get scrollTop() {
      return nodo.scrollTop;
    },
    set scrollTop(y: number) {
      lista.scrollTo?.({ y: Math.max(0, Math.min(y, nodo.scrollHeight - nodo.clientHeight)), animated: false });
    },
  };
}
