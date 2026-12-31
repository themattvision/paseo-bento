import { createElement, type ComponentType } from "react";
import { Platform } from "react-native";
import { righeNative, scorrevoleNativo } from "./nativo";

interface Rettangolo {
  getBoundingClientRect(): { left: number; top: number; width: number; height: number };
}
interface Nodo extends Rettangolo {
  closest(selettore: string): (Nodo & { dataset: Record<string, string | undefined> }) | null;
}
interface Dito {
  clientX: number;
  clientY: number;
  button: number;
  pointerType: string;
  target: unknown;
  preventDefault(): void;
  stopPropagation(): void;
}
interface Ascoltabile {
  addEventListener(nome: string, f: (e: Dito) => void, cattura?: boolean): void;
  removeEventListener(nome: string, f: (e: Dito) => void, cattura?: boolean): void;
}

// Posizione a schermo, subito e senza attese: serve mentre si trascina.
export function riquadroDi(nodo: unknown): { left: number; top: number; width: number; height: number } | null {
  return (nodo as Nodo | null)?.getBoundingClientRect?.() ?? null;
}

// Il primo contenitore che scorre attorno a un nodo. Paseo dà al pannello al massimo metà della barra laterale.
interface Scorrevole extends Nodo {
  parentElement: Scorrevole | null;
  scrollHeight: number;
  clientHeight: number;
  scrollTop: number;
}
export function scorrevole(nodo: unknown): (Rettangolo & { scrollTop: number }) | null {
  if (Platform.OS !== "web") return scorrevoleNativo();
  let s = (nodo as Scorrevole | null)?.parentElement ?? null;
  const { getComputedStyle } = globalThis as unknown as { getComputedStyle(n: unknown): { overflowY: string } };
  while (s && !(s.scrollHeight > s.clientHeight && /auto|scroll/.test(getComputedStyle(s).overflowY))) s = s.parentElement;
  return s;
}

// Il colore vero dietro un nodo: la barra laterale cambia fondo fra computer e telefono, e il tema non lo dice.
export function fondoDi(nodo: unknown, riserva: string): string {
  // Nell'app del telefono scorre tutta la barra e niente resta appeso, quindi non c'è niente da coprire.
  if (Platform.OS !== "web") return "transparent";
  const { getComputedStyle } = globalThis as unknown as { getComputedStyle(n: unknown): { backgroundColor: string } };
  for (let n = nodo as Scorrevole | null; n; n = n.parentElement) {
    const { backgroundColor } = getComputedStyle(n);
    if (backgroundColor.startsWith("rgb(")) return backgroundColor;
  }
  return riserva;
}

const SOGLIA = 4;

// Oltre pochi punti di movimento il tocco diventa un trascinamento, altrimenti resta un clic.
export function trascina(
  nodo: unknown,
  { prendi, muovi, lascia }: { prendi(x: number, y: number): void; muovi(x: number, y: number): void; lascia(): void },
): () => void {
  if (Platform.OS !== "web" || !nodo) return () => {};
  const tessera = nodo as Ascoltabile;
  const finestra = globalThis as unknown as Ascoltabile;
  let inizio: Dito | null = null;
  let preso = false;

  const sposta = (e: Dito) => {
    if (!inizio) return;
    if (!preso) {
      if (Math.hypot(e.clientX - inizio.clientX, e.clientY - inizio.clientY) < SOGLIA) return;
      preso = true;
      zitto = true;
      nascondiSpiegazione();
      prendi(inizio.clientX, inizio.clientY);
    }
    e.preventDefault();
    muovi(e.clientX, e.clientY);
  };
  // Il clic che il browser manda dopo un trascinamento non deve premere la tessera.
  const ferma = (e: Dito) => e.stopPropagation();
  const fine = () => {
    finestra.removeEventListener("pointermove", sposta);
    finestra.removeEventListener("pointerup", fine);
    finestra.removeEventListener("pointercancel", fine);
    if (preso) {
      zitto = false;
      finestra.addEventListener("click", ferma, true);
      setTimeout(() => finestra.removeEventListener("click", ferma, true), 0);
      lascia();
    }
    inizio = null;
    preso = false;
  };
  const giu = (e: Dito) => {
    if (e.button !== 0) return;
    inizio = e;
    finestra.addEventListener("pointermove", sposta);
    finestra.addEventListener("pointerup", fine);
    finestra.addEventListener("pointercancel", fine);
  };
  // Senza questo il browser comincia a selezionare testo, e il titolo lì accanto entra in scrittura.
  const nienteSelezione = (e: Dito) => e.preventDefault();
  tessera.addEventListener("pointerdown", giu);
  tessera.addEventListener("mousedown", nienteSelezione);
  // Se la tessera cambia contenitore mentre è in mano, il gesto va avanti fino al rilascio.
  return () => {
    tessera.removeEventListener("pointerdown", giu);
    tessera.removeEventListener("mousedown", nienteSelezione);
  };
}

// Il puntatore del mouse dentro un nodo, in coordinate del nodo. Il dito non passa sopra, quindi non conta.
export function segui(nodo: unknown, passa: (x: number, y: number) => void, esce: () => void): () => void {
  if (Platform.OS !== "web" || !nodo) return () => {};
  const area = nodo as Ascoltabile & Nodo;
  const muove = (e: Dito) => {
    if (e.pointerType !== "mouse") return;
    const { left, top } = area.getBoundingClientRect();
    passa(e.clientX - left, e.clientY - top);
  };
  area.addEventListener("pointermove", muove);
  area.addEventListener("pointerleave", esce);
  return () => {
    area.removeEventListener("pointermove", muove);
    area.removeEventListener("pointerleave", esce);
  };
}

// Il tasto destro su una tessera o su un contenitore, al posto del menu del browser.
export function tastoDestro(
  nodo: unknown,
  apri: (punto: { x: number; y: number; chiave?: string; contenitore?: string }) => void,
): () => void {
  if (Platform.OS !== "web" || !nodo) return () => {};
  const area = nodo as Ascoltabile;
  const premuto = (e: Dito) => {
    const id = (e.target as Nodo).closest('[data-testid^="tessera-"], [data-testid^="scatola-"]')?.dataset.testid;
    if (!id) return;
    e.preventDefault();
    e.stopPropagation();
    nascondiSpiegazione();
    const nome = id.slice(8); // «tessera-» e «scatola-» sono lunghi uguali
    apri({ x: e.clientX, y: e.clientY, ...(id.startsWith("tessera-") ? { chiave: nome } : { contenitore: nome }) });
  };
  area.addEventListener("contextmenu", premuto);
  return () => area.removeEventListener("contextmenu", premuto);
}

// --- La spiegazione che compare fermandosi sopra. È un elemento solo, fuori da React, perché deve uscire dalla barra
// laterale, che taglia ciò che sporge, senza bloccare il puntatore come farebbe una finestra.
interface Riquadro {
  style: Record<string, string>;
  isConnected: boolean;
  offsetHeight: number;
  replaceChildren(...figli: unknown[]): void;
}
interface Pagina {
  document: {
    createElement(nome: string): Riquadro & { textContent: string };
    body: { appendChild(nodo: unknown): void };
  };
  innerWidth: number;
  innerHeight: number;
}
const FERMARSI = 600;
const LARGO = 240;
let riquadro: Riquadro | null = null;
let attesa: ReturnType<typeof setTimeout> | undefined;
let zitto = false; // mentre si trascina non si spiega niente

export interface Spiegazione {
  nome: string;
  cosa: string;
  adesso?: string | undefined;
  fondo: string;
  testo: string;
  tenue: string;
}

export function spiega(nodo: unknown, s: Spiegazione): void {
  if (Platform.OS !== "web" || !nodo || zitto) return;
  clearTimeout(attesa);
  attesa = setTimeout(() => {
    const pagina = globalThis as unknown as Pagina;
    const tessera = (nodo as Nodo).getBoundingClientRect();
    // Nella barra laterale si mette di fianco, altrove sotto: mai sopra le tessere che si stanno guardando.
    const barra = (nodo as Nodo).closest('[data-testid="pannello-plugin"]')?.getBoundingClientRect();
    if (!riquadro?.isConnected) {
      riquadro = pagina.document.createElement("div");
      Object.assign(riquadro.style, {
        position: "fixed",
        zIndex: "2147483000",
        width: `${LARGO}px`,
        boxSizing: "border-box",
        padding: "12px",
        borderRadius: "14px",
        pointerEvents: "none",
        fontFamily: "system-ui, sans-serif",
        fontSize: "13px",
        lineHeight: "18px",
        textWrap: "pretty",
        boxShadow: "0 8px 32px rgba(0, 0, 0, 0.32)",
        transition: "opacity 160ms ease-in-out",
        opacity: "0",
      });
      pagina.document.body.appendChild(riquadro);
    }
    const riga = (testo: string, stile: Record<string, string>) => {
      const div = pagina.document.createElement("div");
      div.textContent = testo;
      Object.assign(div.style, stile);
      return div;
    };
    riquadro.replaceChildren(
      riga(s.nome, { fontWeight: "600" }),
      ...(s.cosa ? [riga(s.cosa, { color: s.tenue })] : []),
      ...(s.adesso ? [riga(s.adesso, { marginTop: "8px", fontSize: "12px", lineHeight: "16px" })] : []),
    );
    const x = barra ? barra.left + barra.width + 12 : tessera.left;
    const y = barra ? tessera.top : tessera.top + tessera.height + 8;
    Object.assign(riquadro.style, {
      background: s.fondo,
      color: s.testo,
      left: `${Math.max(8, Math.min(x, pagina.innerWidth - LARGO - 8))}px`,
      top: `${Math.max(8, Math.min(y, pagina.innerHeight - riquadro.offsetHeight - 8))}px`,
      opacity: "1",
    });
  }, FERMARSI);
}

export function nascondiSpiegazione(): void {
  clearTimeout(attesa);
  if (riquadro) riquadro.style.opacity = "0";
}

// --- Le righe che gli altri plugin disegnano nella barra di Paseo.
export interface Riga {
  chiave: string; // il codice stabile che Paseo dà alla riga: plugin-sidebar-<plugin>-<voce>
  nome: string;
  dato: string;
  attiva: boolean;
  disegno: string | ComponentType<{ size: number; color: string }>; // l'icona, già disegnata nella pagina
  premi(): void;
}
interface Elemento extends Nodo {
  parentElement: Elemento | null;
  children: Iterable<Elemento>;
  dataset: Record<string, string | undefined>;
  style: Record<string, string>;
  textContent: string | null;
  outerHTML: string;
  tagName: string;
  isConnected: boolean;
  contains(n: unknown): boolean;
  getAttribute(nome: string): string | null;
  querySelector(s: string): Elemento | null;
  querySelectorAll(s: string): Iterable<Elemento>;
  click(): void;
}
interface Osservatore {
  observe(n: unknown, o: object): void;
  disconnect(): void;
}
const RIGA = 'button[data-testid^="plugin-sidebar-"], [role="button"][data-testid^="plugin-sidebar-"]';
// «block» serve perché Paseo avvolge le voci in un elemento senza riquadro, che ignorerebbe la posizione.
const NASCOSTA = {
  display: "block",
  position: "fixed",
  left: "0",
  top: "0",
  width: "100%",
  visibility: "hidden",
  pointerEvents: "none",
};
const VISIBILE = {
  display: "",
  position: "",
  left: "",
  top: "",
  width: "",
  visibility: "",
  pointerEvents: "",
  transform: "",
};

const COSA = {
  childList: true,
  characterData: true,
  subtree: true,
  attributes: true,
  attributeFilter: ["aria-label", "aria-selected", "data-testid", "src"],
};

export function righeAltrui(nodo: unknown, dai: (righe: Riga[]) => void): () => void {
  if (Platform.OS !== "web") return righeNative(dai);
  if (!nodo) return () => {};
  const mio = nodo as Elemento;
  const pagina = globalThis as unknown as {
    document: { querySelector(s: string): Elemento | null };
    MutationObserver: new (f: (m: { target: unknown }[]) => void) => Osservatore;
  };
  const nascoste = new Set<Elemento>();
  let gruppo: Elemento | null = null;
  // Il gruppo è l'elemento che tiene, uno accanto all'altro, le voci di tutti i plugin. Si ricerca ogni volta: se Bento
  // si accende per primo e gli altri arrivano dopo, all'inizio non c'è ancora.
  const cercaGruppo = () => {
    let voce = mio;
    while (voce.parentElement && [...voce.parentElement.children].length < 2) voce = voce.parentElement;
    if (voce.parentElement === gruppo) return;
    gruppo = voce.parentElement;
    osserva.disconnect();
    if (gruppo) osserva.observe(gruppo, COSA);
  };

  const leggi = () => {
    cercaGruppo();
    if (!gruppo) return;
    const righe: Riga[] = [];
    for (const blocco of gruppo.children) {
      if (blocco.contains(mio)) continue;
      const bottoni = [...blocco.querySelectorAll(RIGA)];
      // Una voce che disegna anche altro resta com'è: nasconderla farebbe sparire qualcosa.
      const testi = bottoni.map((b) => b.parentElement?.textContent ?? "").join("");
      if (bottoni.length === 0 || testi !== (blocco.textContent ?? "")) {
        if (nascoste.delete(blocco)) Object.assign(blocco.style, VISIBILE);
        continue;
      }
      nascoste.add(blocco);
      Object.assign(blocco.style, NASCOSTA);
      for (const bottone of bottoni) righe.push(riga(bottone, blocco));
    }
    dai(righe);
  };

  const riga = (bottone: Elemento, blocco: Elemento): Riga => {
    const chiave = bottone.dataset.testid ?? "";
    const nome = bottone.getAttribute("aria-label") ?? chiave;
    const tutto = (bottone.parentElement?.textContent ?? "").trim();
    const dato = tutto.startsWith(nome) ? tutto.slice(nome.length).trim() : "";
    return {
      chiave,
      nome,
      dato: dato.length > 12 ? "" : dato,
      attiva: bottone.getAttribute("aria-selected") === "true",
      disegno: disegnoDi(bottone.parentElement?.querySelector("svg, img") ?? null),
      premi: () => {
        // La finestrella del plugin si apre accanto alla sua riga: per un attimo la riga sta dove si vede la tessera.
        const tessera = pagina.document.querySelector(`[data-testid="tessera-${chiave}"]`)?.getBoundingClientRect();
        blocco.style.transform = "";
        const qui = bottone.getBoundingClientRect();
        if (tessera) blocco.style.transform = `translate(${tessera.left - qui.left}px, ${tessera.top - qui.top}px)`;
        bottone.click();
      },
    };
  };

  let attesa: ReturnType<typeof setTimeout> | undefined;
  const osserva = new pagina.MutationObserver((mosse) => {
    if (mosse.every(({ target }) => mio.contains(target))) return;
    clearTimeout(attesa);
    attesa = setTimeout(leggi, 30);
  });
  leggi();
  return () => {
    osserva.disconnect();
    clearTimeout(attesa);
    for (const blocco of nascoste) Object.assign(blocco.style, VISIBILE);
  };
}

// Il colore di riposo dell'icona diventa quello della tessera; i colori propri di un logo restano.
function disegnoDi(n: Elemento | null): string {
  if (!n) return "";
  if (n.tagName.toLowerCase() === "img") return n.outerHTML;
  const colore = [n.getAttribute("stroke"), n.getAttribute("fill")].find((c) => c && c !== "none" && c !== "currentColor");
  return colore ? n.outerHTML.replaceAll(`"${colore}"`, '"currentColor"') : n.outerHTML;
}

// L'icona di un altro plugin, copiata dalla sua riga così com'era già disegnata nella pagina.
export function DisegnoHtml({ html, size, color }: { html: string; size: number; color: string }) {
  const grande = html
    .replace(/(<(?:svg|img)\b[^>]*?)\swidth="[^"]*"/, "$1")
    .replace(/(<(?:svg|img)\b[^>]*?)\sheight="[^"]*"/, "$1")
    .replace(/^<(svg|img)\b/, `<$1 width="${size}" height="${size}"`);
  return createElement("span", {
    "aria-hidden": true,
    style: { display: "flex", width: size, height: size, color, transition: "color 120ms ease-in-out" },
    dangerouslySetInnerHTML: { __html: grande },
  });
}
