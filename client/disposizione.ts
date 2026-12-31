import { Platform } from "react-native";
import { DISPOSIZIONE, memoria } from "./memoria";
import { avvisa, elencoVoci, registro, type Misura } from "./posto";

// La mini esiste solo qui: ai plugin si racconta come piccola, i dati da mostrare sono gli stessi.
export type Grandezza = Misura | "mini";

// Il modello del pannello: contenitori con dentro le tessere, più due zone speciali. Tutto puro tranne il fondo del file.

export interface Posta {
  chiave: string;
  misura: Grandezza;
}
export interface Contenitore {
  id: string;
  nome: string;
  chiuso: boolean;
  voci: Posta[];
}
export const FONDO = "fondo"; // in fondo alla barra di Paseo
export const NASCOSTI = "nascosti";
export type Disposizione = Contenitore[]; // le ultime due sono sempre FONDO e NASCOSTI

const posta = (chiave: string, misura: Grandezza = "media"): Posta => ({ chiave, misura });
const contenitore = (id: string, nome: string, voci: Posta[] = []): Contenitore => ({ id, nome, chiuso: false, voci });

// Nell'app del telefono Paseo scrive già «Plugins» sopra la lista.
const NOME = Platform.OS === "web" ? "Plugins" : "";
const BASE: Disposizione = [contenitore("plugins", NOME), contenitore(FONDO, ""), contenitore(NASCOSTI, "")];

// La disposizione di partenza. Un altro plugin può suggerirne una sua, scrivendo `iniziale` nel registro comune.
export function iniziale(): Disposizione {
  return valida((registro() as { iniziale?: unknown }).iniziale) ?? BASE;
}

export const speciale = (id: string): boolean => id === FONDO || id === NASCOSTI;

// Dove Paseo non ha un fondo, ciò che ci stava torna nell'ultimo contenitore vero.
export function svuotaFondo(d: Disposizione): Disposizione {
  const fondo = d.find(({ id }) => id === FONDO)?.voci ?? [];
  const ultimo = d.filter(({ id }) => !speciale(id)).at(-1);
  if (fondo.length === 0 || !ultimo) return d;
  return d.map((c) => (c.id === FONDO ? { ...c, voci: [] } : c === ultimo ? { ...c, voci: [...c.voci, ...fondo] } : c));
}

// Un plugin nuovo finisce nell'ultimo contenitore vero; uno spento tiene il suo posto per quando torna.
export function conTutte(d: Disposizione, chiavi: string[]): Disposizione {
  const note = new Set(d.flatMap(({ voci }) => voci.map(({ chiave }) => chiave)));
  const nuove = chiavi.filter((chiave) => !note.has(chiave));
  if (nuove.length === 0) return d;
  const veri = d.filter(({ id }) => !speciale(id));
  const ultimo = veri[veri.length - 1];
  if (!ultimo)
    return [
      contenitore(
        "plugins",
        "Plugins",
        nuove.map((chiave) => posta(chiave)),
      ),
      ...d,
    ];
  return d.map((c) => (c === ultimo ? { ...c, voci: [...c.voci, ...nuove.map((chiave) => posta(chiave))] } : c));
}

export function sposta(d: Disposizione, chiave: string, verso: string, indice: number): Disposizione {
  const voce = d.flatMap(({ voci }) => voci).find((v) => v.chiave === chiave);
  if (!voce || !d.some(({ id }) => id === verso)) return d;
  return d.map((c) => {
    const voci = c.voci.filter((v) => v.chiave !== chiave);
    if (c.id === verso) voci.splice(indice, 0, voce);
    return { ...c, voci };
  });
}

export function conMisura(d: Disposizione, chiave: string, misura: Grandezza): Disposizione {
  return d.map((c) => ({ ...c, voci: c.voci.map((v) => (v.chiave === chiave ? { ...v, misura } : v)) }));
}

export function aggiungi(d: Disposizione, id: string, nome: string): Disposizione {
  return [...d.filter((c) => !speciale(c.id)), contenitore(id, nome), ...d.filter((c) => speciale(c.id))];
}

// Togliere un contenitore non toglie i plugin: passano al vicino, o fra i nascosti se era l'ultimo.
export function togli(d: Disposizione, id: string): Disposizione {
  const via = d.find((c) => c.id === id);
  if (!via || speciale(id)) return d;
  const erede = d.find((c) => c.id !== id && !speciale(c.id))?.id ?? NASCOSTI;
  return d.filter((c) => c.id !== id).map((c) => (c.id === erede ? { ...c, voci: [...c.voci, ...via.voci] } : c));
}

export function scambia(d: Disposizione, id: string, passo: -1 | 1): Disposizione {
  const da = d.findIndex((c) => c.id === id);
  const a = da + passo;
  const uno = d[da];
  const due = d[a];
  if (!uno || !due || speciale(uno.id) || speciale(due.id)) return d;
  const copia = [...d];
  copia[da] = due;
  copia[a] = uno;
  return copia;
}

// Porta un contenitore al posto di un altro, per il trascinamento.
export function riordina(d: Disposizione, id: string, alPostoDi: string): Disposizione {
  const chi = d.find((c) => c.id === id);
  const a = d.findIndex((c) => c.id === alPostoDi);
  if (!chi || a < 0 || speciale(id) || speciale(alPostoDi)) return d;
  const senza = d.filter((c) => c !== chi);
  senza.splice(a, 0, chi);
  return senza;
}

// --- Geometria di una griglia: otto mini, sei piccole, due medie o una larga per fila.
export const SPAZIO = 4;
const FILA = 24;
const QUOTE: Record<Grandezza, number> = { mini: 3, piccola: 4, media: 12, larga: 24, grande: 24 };
const ALTEZZE: Record<Grandezza, number> = { mini: 32, piccola: 44, media: 44, larga: 32, grande: 72 };

export interface Riquadro {
  chiave: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

export function disponi(voci: Posta[], larghezza: number): { riquadri: Riquadro[]; altezza: number } {
  const unita = (larghezza + SPAZIO) / FILA;
  const riquadri: Riquadro[] = [];
  let usate = 0;
  let y = 0;
  let fila = 0;
  for (const { chiave, misura } of voci) {
    const quote = QUOTE[misura];
    if (usate + quote > FILA) {
      y += fila + SPAZIO;
      usate = 0;
      fila = 0;
    }
    riquadri.push({ chiave, x: usate * unita, y, w: quote * unita - SPAZIO, h: ALTEZZE[misura] });
    usate += quote;
    fila = Math.max(fila, ALTEZZE[misura]);
  }
  return { riquadri, altezza: y + fila };
}

// Dove cadrebbe una tessera lasciata nel punto x, y: dopo tutte quelle che vengono prima in ordine di lettura.
export function indiceIn(riquadri: Riquadro[], x: number, y: number): number {
  return riquadri.filter((r) => y > r.y + r.h || (y > r.y - SPAZIO && x > r.x + r.w / 2)).length;
}

// Quanto si allarga un'icona sotto il mouse: ci stanno icona, nome e, nella piccola, il dato.
const APERTE: Partial<Record<Grandezza, number>> = { mini: 120, piccola: 138 };
const STRETTA = 26;

const inFila = (riquadri: Riquadro[], y: number) =>
  riquadri.filter((r) => y >= r.y - SPAZIO / 2 && y < r.y + r.h + SPAZIO / 2);

// Quale icona si apre col mouse in x, y. Guarda i posti a riposo e non quelli già spostati, come il Dock: così
// mentre le tessere si muovono sotto il puntatore la scelta non cambia da sola.
export function sottoIlMouse(voci: Posta[], larghezza: number, x: number, y: number): string | null {
  const fila = inFila(disponi(voci, larghezza).riquadri, y);
  const r = fila.find((r) => x < r.x + r.w + SPAZIO / 2) ?? (x < larghezza ? fila[fila.length - 1] : undefined);
  const misura = voci.find(({ chiave }) => chiave === r?.chiave)?.misura;
  return r && misura && APERTE[misura] ? r.chiave : null;
}

// L'icona aperta si allarga usando prima lo spazio vuoto della fila, poi stringendo le vicine in proporzione.
export function conAperta(voci: Posta[], larghezza: number, chiave: string | null): Riquadro[] {
  const { riquadri } = disponi(voci, larghezza);
  const aperta = riquadri.find((r) => r.chiave === chiave);
  const ampia = APERTE[voci.find((v) => v.chiave === chiave)?.misura ?? "media"];
  if (!aperta || !ampia) return riquadri;
  const fila = riquadri.filter((r) => r.y === aperta.y);
  const altre = fila.filter((r) => r !== aperta);
  const riposo = altre.reduce((somma, { w }) => somma + w, 0);
  const libero = larghezza - ampia - altre.length * SPAZIO;
  // Prima il minimo a tutte, poi il resto in proporzione a quanto erano larghe.
  const minimo = Math.min(STRETTA, libero / Math.max(altre.length, 1));
  const extra = riposo - altre.length * minimo;
  const quota = extra > 0 ? Math.min((libero - altre.length * minimo) / extra, 1) : 1;
  let x = 0;
  const nuovi = new Map(
    fila.map((r) => {
      const w = r === aperta ? ampia : minimo + (r.w - minimo) * quota;
      const nuovo = { ...r, x, w };
      x += w + SPAZIO;
      return [r.chiave, nuovo];
    }),
  );
  return riquadri.map((r) => nuovi.get(r.chiave) ?? r);
}

// --- Geometria dei contenitori. Tutto è calcolato, così ogni scatola scivola dal posto di prima a quello nuovo.
export const BORDO = 8;
const STACCO = 8;
export const TITOLO = 28;
const LINGUETTA = 32;
const PER_FILA = 3;

export interface Scatola {
  id: string;
  parte: "aperta" | "chiusa" | "sbirciata" | "nuovo"; // «sbirciata» è ciò che si apre sotto una linguetta
  x: number;
  y: number;
  w: number;
  h: number;
  voci: Posta[];
  griglia?: { x: number; y: number; w: number }; // dentro il campo, non dentro la scatola
}

export interface Campo {
  scatole: Scatola[];
  altezza: number;
}

function piena(
  c: Contenitore,
  voci: Posta[],
  parte: Scatola["parte"],
  x: number,
  y: number,
  w: number,
  testa: number,
  coda = 0,
): Scatola {
  const dentro = w - BORDO * 2;
  const { altezza } = disponi(voci, dentro);
  return {
    id: c.id,
    parte,
    x,
    y,
    w,
    h: BORDO * 2 + testa + altezza + coda,
    voci,
    griglia: { x: x + BORDO, y: y + BORDO + testa, w: dentro },
  };
}

export const NUOVO = "nuovo";
export const COMANDI = 40; // la riga con «Fine», in cima mentre si modifica
const VUOTO = 32;

// «zone» è mentre si trascina una tessera: in fondo compaiono i posti dove lasciarla. «modifica» mostra anche i
// contenitori vuoti, tiene tutto aperto e fa vedere cosa c'è nelle zone speciali.
export type Modo = "riposo" | "zone" | "modifica";

// I posti dove lasciare una tessera: nuovo contenitore, in fondo alla barra, nascosta.
export const ePosto = (s: Scatola): boolean => s.parte === "nuovo" || (s.parte === "chiusa" && speciale(s.id));

// Gli aperti uno sotto l'altro, i chiusi in linguette affiancate. Quella sotto il mouse si apre sotto la sua fila, che
// resta ferma: così il puntatore non perde mai ciò che sta guardando.
export function campoBarra(
  d: Disposizione,
  note: Set<string>,
  larghezza: number,
  sbirciata: string | null,
  modo: Modo = "riposo",
  casa?: string | null, // il contenitore da cui si sta trascinando resta aperto anche se si svuota
): Campo {
  const modifica = modo === "modifica";
  const tutti = d.map((c) => ({ c, voci: c.voci.filter(({ chiave }) => note.has(chiave)) }));
  const visibili = tutti.filter(({ c, voci }) => !speciale(c.id) && (modifica || voci.length > 0 || c.id === casa));
  const scatole: Scatola[] = [];
  let y = modifica ? COMANDI : 0;
  const linguette = (fila: { id: string; parte: Scatola["parte"]; voci: Posta[] }[]) => {
    const w = (larghezza - (fila.length - 1) * SPAZIO) / fila.length;
    fila.forEach((s, n) => scatole.push({ ...s, x: n * (w + SPAZIO), y, w, h: LINGUETTA }));
    y += LINGUETTA;
  };
  for (let i = 0; i < visibili.length;) {
    const primo = visibili[i];
    if (!primo) break;
    if (modifica || !primo.c.chiuso) {
      const vuoto = primo.voci.length === 0 ? VUOTO : 0;
      const testa = modifica || primo.c.nome ? TITOLO : 0;
      const s = piena(primo.c, primo.voci, "aperta", 0, y, larghezza, testa, vuoto);
      scatole.push(s);
      y += s.h + STACCO;
      i += 1;
      continue;
    }
    const fila = visibili.slice(i, i + PER_FILA);
    const fine = fila.findIndex(({ c }) => !c.chiuso);
    if (fine > 0) fila.length = fine;
    linguette(fila.map(({ c, voci }) => ({ id: c.id, parte: "chiusa", voci })));
    const sotto = fila.find(({ c }) => c.id === sbirciata);
    if (sotto) {
      const s = piena(sotto.c, sotto.voci, "sbirciata", 0, y + SPAZIO, larghezza, 0);
      scatole.push(s);
      y = s.y + s.h;
    }
    y += STACCO;
    i += fila.length;
  }
  if (modo !== "riposo") {
    const zone = tutti.filter(({ c }) => speciale(c.id));
    linguette([
      { id: NUOVO, parte: "nuovo", voci: [] },
      ...zone.map(({ c, voci }) => ({ id: c.id, parte: "chiusa" as const, voci })),
    ]);
    // Il contenuto sta sotto la fila, che così non si sposta mentre ci si lascia dentro qualcosa.
    for (const { c, voci } of modifica ? zone : []) {
      if (voci.length === 0 && c.id !== casa) continue;
      const icone = voci.map((v) => ({ ...v, misura: "piccola" as const }));
      const s = piena(c, icone, "sbirciata", 0, y + SPAZIO, larghezza, TITOLO);
      scatole.push(s);
      y = s.y + s.h;
    }
    y += STACCO;
  }
  return { scatole, altezza: Math.max(y - STACCO, 0) };
}

export const nelPunto = (r: { x: number; y: number; w: number; h: number }, x: number, y: number, bordo = 0): boolean =>
  x >= r.x - bordo && x <= r.x + r.w + bordo && y >= r.y - bordo && y <= r.y + r.h + bordo;

// --- Memoria: la scelta vale per questo dispositivo, come l'ordine dei plugin in Paseo.
const MISURE = Object.keys(QUOTE);

export function valida(letta: unknown): Disposizione | null {
  if (!Array.isArray(letta)) return null;
  const viste = new Set<string>();
  const buone: Disposizione = [];
  for (const c of letta as Partial<Contenitore>[]) {
    if (typeof c?.id !== "string" || typeof c.nome !== "string" || !Array.isArray(c.voci)) return null;
    const voci = c.voci.filter((v) => {
      if (typeof v?.chiave !== "string" || !MISURE.includes(v.misura) || viste.has(v.chiave)) return false;
      viste.add(v.chiave);
      return true;
    });
    buone.push({ id: c.id, nome: c.nome, chiuso: c.chiuso === true, voci });
  }
  return buone.at(-2)?.id === FONDO && buone.at(-1)?.id === NASCOSTI ? buone : null;
}

// Ciò che succede adesso. Non si salva.
interface Vivissimo {
  provvisoria?: Disposizione | null; // com'è mentre si trascina
  inMano?: string | null; // cosa è sollevato: «tessera:chiave» o «scatola:id», i nomi possono coincidere
  sbirciata?: string | null; // la linguetta aperta col mouse
  casa?: string | null; // da quale contenitore viene la tessera in mano
  sollevata?: boolean; // tenuta premuta col dito ma non ancora mossa
  senzaFondo?: boolean; // questa versione di Paseo non ha icone in fondo alla barra
  modifica?: boolean; // si stanno sistemando i contenitori
}
export const adesso = (): Vivissimo => registro() as Vivissimo;

export function leggi(): Disposizione {
  return adesso().senzaFondo ? svuotaFondo(letta()) : letta();
}

function letta(): Disposizione {
  const r = registro();
  const { provvisoria } = adesso();
  if (provvisoria) return provvisoria;
  if (r.disposizione) return r.disposizione as Disposizione;
  try {
    r.disposizione = valida(JSON.parse(memoria?.getItem(DISPOSIZIONE) ?? "null"));
  } catch {
    // Memoria illeggibile: si riparte da quella iniziale.
  }
  return (r.disposizione as Disposizione | null) ?? iniziale();
}

// Racconta ai plugin la misura della loro tessera e se stanno in fondo.
export function applica(d: Disposizione = leggi()): void {
  const r = registro();
  r.misure = Object.fromEntries(
    d.flatMap(({ id, chiuso, voci }) =>
      // Dove si vede solo l'icona, o niente, non serve leggere i dati della scheda grande.
      voci.map(({ chiave, misura }) => [
        chiave,
        misura === "mini" || speciale(id) || (chiuso && !adesso().modifica && adesso().sbirciata !== id)
          ? "piccola"
          : misura,
      ]),
    ),
  );
  r.inFondo = new Set(d.find(({ id }) => id === FONDO)?.voci.map(({ chiave }) => chiave));
  avvisa();
}

export function sbircia(id: string | null): void {
  if ((adesso().sbirciata ?? null) === id) return;
  adesso().sbirciata = id;
  applica();
}

export function modifica(accesa: boolean): void {
  adesso().modifica = accesa;
  adesso().sbirciata = null;
  applica();
}

// Mentre si trascina: si vede ovunque, ma si salva solo quando si lascia.
export function prova(d: Disposizione, inMano: string): void {
  adesso().provvisoria = d;
  adesso().inMano = inMano;
  applica(d);
}

export function salva(d: Disposizione): void {
  adesso().provvisoria = null;
  adesso().inMano = null;
  adesso().casa = null;
  const completa = conTutte(
    d,
    elencoVoci().map(({ chiave }) => chiave),
  );
  registro().disposizione = completa;
  try {
    memoria?.setItem(DISPOSIZIONE, JSON.stringify(completa));
  } catch {
    // Memoria del browser piena o vietata: la scelta vale fino alla chiusura.
  }
  applica(completa);
}
