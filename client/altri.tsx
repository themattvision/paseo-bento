import { SidebarFooterIcon } from "@getpaseo/plugin/client/ui";
import type { PluginClientContext } from "@getpaseo/plugin/client";
import { useEffect, useSyncExternalStore, type RefObject } from "react";
import type { View } from "react-native";
import { ascolta, avvisa, registro, type Vivo, type Voce } from "./posto";
import { DisegnoHtml, righeAltrui, type Riga } from "./web";

// I plugin che non conoscono Bento disegnano la loro riga nella barra di Paseo. Qui la riga vera si nasconde, resta
// montata, e diventa una tessera: stessa icona, stesso nome, stesso dato. Il clic arriva alla riga vera.
export function useAltri(radice: RefObject<View | null>): void {
  useEffect(() => {
    const note = new Map<string, { voce: Voce; riga: Riga }>();
    const smetti = righeAltrui(radice.current, (righe) => {
      const r = registro();
      let cambiato = false;
      const viste = new Set(righe.map(({ chiave }) => chiave));
      for (const [chiave, { voce }] of note) {
        if (viste.has(chiave)) continue;
        note.delete(chiave);
        r.voci.delete(voce);
        r.vivi.delete(chiave);
        cambiato = true;
      }
      for (const riga of righe) {
        const prima = note.get(riga.chiave);
        if (prima && UGUALI.every((campo) => prima.riga[campo] === riga[campo])) continue;
        if (prima) r.voci.delete(prima.voce);
        const voce: Voce = { chiave: riga.chiave, nome: riga.nome, icona: "Puzzle", cosa: "" };
        note.set(riga.chiave, { voce, riga });
        r.voci.add(voce);
        r.vivi.set(riga.chiave, vivo(riga));
        cambiato = true;
      }
      if (cambiato) avvisa();
    });
    return () => {
      smetti();
      for (const [chiave, { voce }] of note) {
        registro().voci.delete(voce);
        registro().vivi.delete(chiave);
      }
      avvisa();
    };
  }, [radice]);
}

const UGUALI = ["nome", "dato", "attiva", "disegno"] as const;

const icona = (Disegno: Riga["disegno"]): Vivo["icon"] => {
  if (!Disegno) return "Puzzle";
  if (typeof Disegno !== "string") return (props: { size: number; color: string }) => <Disegno {...props} />;
  return (props: { size: number; color: string }) => <DisegnoHtml html={Disegno} {...props} />;
};

const vivo = ({ nome, dato, attiva, disegno, premi }: Riga): Vivo => ({
  icon: icona(disegno),
  label: nome,
  active: attiva,
  onPress: premi,
  valore: dato || undefined,
});

// Portati in fondo alla barra: l'icona la mette Bento, perché il loro plugin non sa di doverlo fare.
export function iconeInFondo(client: PluginClientContext): () => void {
  if (!client.addSidebarFooterIcon) return () => {};
  const messe = new Map<string, () => void>();
  const applica = () => {
    const r = registro();
    const servono = new Set([...r.voci].map(({ chiave }) => chiave).filter((k) => eAltrui(k) && r.inFondo.has(k)));
    for (const [chiave, togli] of messe) {
      if (servono.has(chiave)) continue;
      messe.delete(chiave);
      togli();
    }
    for (const chiave of servono) {
      if (messe.has(chiave)) continue;
      const title = [...r.voci].find((v) => v.chiave === chiave)?.nome ?? chiave;
      messe.set(chiave, client.addSidebarFooterIcon({ id: chiave, title, Component: () => <Icona chiave={chiave} /> }));
    }
  };
  const smetti = ascolta(applica);
  applica();
  return () => {
    smetti();
    for (const togli of messe.values()) togli();
  };
}
export const eAltrui = (chiave: string): boolean => chiave.startsWith("plugin-sidebar-");

function Icona({ chiave }: { chiave: string }) {
  const v = useSyncExternalStore(ascolta, () => registro().vivi.get(chiave));
  if (!v) return null;
  return (
    <SidebarFooterIcon
      icon={v.icon as string}
      label={v.label ?? chiave}
      active={v.active ?? false}
      onPress={v.onPress as () => void}
      {...(v.valore ? { badge: { text: v.valore } } : {})}
    />
  );
}
