import type { PluginClientContext } from "@getpaseo/plugin/client";
import { SidebarFooterIcon } from "@getpaseo/plugin/client/ui";
import { useSyncExternalStore } from "react";
import { iconeInFondo } from "./client/altri";
import { adesso, applica, modifica } from "./client/disposizione";
import { Impostazioni } from "./client/impostazioni";
import { carica } from "./client/memoria";
import { Pannello } from "./client/pannello";
import { ascolta, avvisa, registro } from "./client/posto";
import { ascoltaPaseo, messaggi, rileggiLingua, t } from "./client/testi";

const ID = "edit";
const cambia = () => modifica(!adesso().modifica);

function Icona() {
  const accesa = useSyncExternalStore(ascolta, () => adesso().modifica === true);
  return <SidebarFooterIcon icon="LayoutGrid" label={t("edit")} active={accesa} onPress={cambia} />;
}

export default function contribute(client: PluginClientContext) {
  ascoltaPaseo(() => client.i18n.locale);
  const rimozioni = [
    client.addSettingsScreen({ id: "settings", title: "Bento", icon: "LayoutGrid", Component: Impostazioni }),
    client.addSidebarHeaderItem({ id: "bento", title: "Bento", Component: Pannello }),
    client.addCommandCenterItem({
      id: ID,
      title: messaggi.message("edit"),
      icon: "LayoutGrid",
      context: "global",
      keywords: ["bento", "plugin", "sidebar", "group", "tiles", "hide"],
      onSelect: cambia,
    }),
    iconeInFondo(client),
  ];
  if (client.addSidebarFooterIcon) {
    rimozioni.push(client.addSidebarFooterIcon({ id: ID, title: messaggi.message("edit"), Component: Icona }));
  }
  adesso().senzaFondo = !client.addSidebarFooterIcon;
  registro().pannelli += 1;
  applica();
  carica(() => {
    registro().disposizione = null;
    rileggiLingua();
    applica();
  });
  // Il suggerimento di un altro plugin può arrivare dopo l'avvio.
  const suggerita = () => (registro() as { iniziale?: unknown }).iniziale;
  let vista = suggerita();
  rimozioni.push(
    ascolta(() => {
      if (suggerita() === vista) return;
      vista = suggerita();
      applica();
    }),
  );
  return () => {
    registro().pannelli -= 1;
    avvisa();
    for (const rimuovi of rimozioni) rimuovi();
  };
}
