import { Platform, TurboModuleRegistry } from "react-native";

// Dove restano le scelte, per dispositivo. Nel browser è localStorage. Nell'app del telefono è la stessa memoria che usa
// Paseo, che risponde dopo un attimo: si legge tutto all'avvio e poi si risponde da qui.
interface Memoria {
  getItem(k: string): string | null;
  setItem(k: string, v: string): void;
  removeItem(k: string): void;
}
interface Nativa {
  multiGet(chiavi: string[], poi: (errori: unknown, coppie?: [string, string | null][]) => void): void;
  multiSet(coppie: [string, string][], poi: () => void): void;
  multiRemove(chiavi: string[], poi: () => void): void;
}
export const DISPOSIZIONE = "paseo-pannello-v2";
export const LINGUA = "paseo-bento-language";
export const DI_PASEO = "@paseo:app-settings";

const web = Platform.OS === "web";
const nativa = web ? null : (TurboModuleRegistry.get("RNCAsyncStorage") as Nativa | null);
const lette = new Map<string, string>();

export const memoria: Memoria | undefined = web
  ? (globalThis as { localStorage?: Memoria }).localStorage
  : {
      getItem: (k) => lette.get(k) ?? null,
      setItem(k, v) {
        lette.set(k, v);
        nativa?.multiSet([[k, v]], () => {});
      },
      removeItem(k) {
        lette.delete(k);
        nativa?.multiRemove([k], () => {});
      },
    };

// Chiama `poi` quando la memoria del telefono è stata letta. Nel browser è già pronta e non serve.
export function carica(poi: () => void): void {
  nativa?.multiGet([DISPOSIZIONE, LINGUA, DI_PASEO], (_, coppie) => {
    for (const [k, v] of coppie ?? []) if (v !== null && !lette.has(k)) lette.set(k, v);
    poi();
  });
}
