import { Icon, TextInput } from "@getpaseo/plugin/client/ui";
import { useTranslation } from "@getpaseo/plugin/client";
import { useEffect, useRef, useState, useSyncExternalStore, type RefObject } from "react";
import { Animated, Platform, Pressable, Text, View } from "react-native";
import {
  adesso,
  aggiungi,
  BORDO,
  TITOLO,
  campoBarra,
  COMANDI,
  conAperta,
  ePosto,
  SPAZIO,
  conTutte,
  FONDO,
  iniziale,
  leggi,
  modifica,
  NASCOSTI,
  nelPunto,
  salva,
  sbircia,
  sottoIlMouse,
  speciale,
  togli,
  type Campo,
  type Contenitore,
  type Disposizione,
  type Scatola,
} from "./disposizione";
import { eAltrui, useAltri } from "./altri";
import { Menu, nuovoId, type Punto } from "./menu";
import { useFermo, useMolla } from "./moto";
import { ascolta, elencoVoci, registro, type Voce } from "./posto";
import { Sonda } from "./nativo";
import { Squircle } from "./squircle";
import { Comparsa, Svanisce, tenuta, Tessera, velo, type Tema } from "./tessera";
import { Cassa, InMano, Presa, SUL_POSTO, useTrascinamento, type Trascinamento } from "./trascinamento";
import { lato, messaggi, nomeDi, t, verso, type Chiave } from "./testi";
import { fondoDi, riquadroDi, segui, tastoDestro } from "./web";

interface Comune {
  voci: Map<string, Voce>;
  tema: Tema;
  fermo: boolean;
  subito: boolean;
  g: Trascinamento;
  apriMenu(punto: Punto): void;
}

// Le tessere di un contenitore. L'icona sotto il mouse si allarga e le vicine le fanno posto.
function Griglia({ s, voci, tema, fermo, subito, g, apriMenu }: Comune & { s: Scatola }) {
  const [aperta, setAperta] = useState<string | null>(null);
  const nodo = useRef<View>(null);
  const larghezza = s.w - BORDO * 2;
  const inMano = adesso().inMano ?? null;
  const ora = useRef({ voci: s.voci, larghezza });
  ora.current = { voci: s.voci, larghezza };
  useEffect(
    () =>
      segui(
        nodo.current,
        (x, y) => setAperta(sottoIlMouse(ora.current.voci, ora.current.larghezza, x, y)),
        () => setAperta(null),
      ),
    [],
  );
  const riquadri = conAperta(s.voci, larghezza, inMano ? null : aperta);
  // Il dito resta legato alla tessera da cui è partito: finché non lascia, quella resta qui anche se è già altrove.
  const { presa } = g;
  const partita = presa && adesso().casa === s.id && !s.voci.some(({ chiave }) => chiave === presa.chiave) ? [presa] : [];
  return (
    <View ref={nodo} collapsable={false} style={{ flex: 1 }}>
      {[...s.voci, ...partita].map(({ chiave, misura }, i) => {
        const voce = voci.get(chiave);
        const riquadro = riquadri[i] ?? { chiave, x: 0, y: 0, w: 0, h: 0 };
        if (!voce) return null;
        const vivo = registro().vivi.get(chiave);
        return (
          <Presa key={chiave} chi={chiave} gesto={g.tessera} apriMenu={apriMenu} style={SUL_POSTO}>
            <Tessera
              voce={voce}
              vivo={vivo}
              misura={misura}
              riquadro={riquadro}
              tema={tema}
              fermo={fermo}
              subito={subito}
              fantasma={inMano === `tessera:${chiave}`}
              via={i >= s.voci.length}
              onPress={
                adesso().modifica
                  ? ({ currentTarget }: { currentTarget: unknown }) => {
                      const r = riquadroDi(currentTarget);
                      if (r) apriMenu({ x: r.left, y: r.top + r.height + 4, chiave });
                    }
                  : (vivo?.onPress as ((evento: never) => void) | undefined)
              }
            />
          </Presa>
        );
      })}
    </View>
  );
}

const apriChiudi = (c: Contenitore) => {
  sbircia(null);
  salva(leggi().map((altro) => (altro.id === c.id ? { ...altro, chiuso: !altro.chiuso } : altro)));
};

// Il titolo mentre si modifica: si prende dai puntini, si scrive, si toglie.
function TestaInModifica({ c, tema, g, apriMenu }: Pick<Comune, "tema" | "g" | "apriMenu"> & { c: Contenitore }) {
  const { foreground, foregroundMuted } = tema.colors;
  const [scrive, setScrive] = useState(false);
  if (speciale(c.id)) {
    return (
      <Text style={{ paddingLeft: 4, lineHeight: 24, fontSize: 12, fontWeight: "600", color: foregroundMuted }}>
        {nomeDi(c)}
      </Text>
    );
  }
  return (
    <View style={{ height: 24, flexDirection: "row", alignItems: "center", gap: 4 }}>
      <Presa chi={c.id} gesto={g.contenitore} apriMenu={apriMenu} style={{ width: 24, height: 24, cursor: "grab" }}>
        <View
          accessibilityLabel={`${t("drag")} ${c.nome}`}
          style={{ flex: 1, alignItems: "center", justifyContent: "center" }}
        >
          <Icon name="GripVertical" size={14} color={foregroundMuted} />
        </View>
      </Presa>
      <TextInput
        accessibilityLabel={t("groupName")}
        autoFocus={c.id === appenaNato}
        onFocus={() => {
          appenaNato = "";
          setScrive(true);
        }}
        onBlur={() => setScrive(false)}
        selectTextOnFocus
        value={c.nome}
        placeholder={t("untitled")}
        placeholderTextColor={foregroundMuted}
        maxLength={24}
        onChangeText={(nome) => salva(leggi().map((altro) => (altro.id === c.id ? { ...altro, nome } : altro)))}
        style={{
          outlineWidth: 0,
          paddingHorizontal: 4,
          marginHorizontal: -4,
          borderRadius: 6,
          backgroundColor: velo(foreground, scrive ? 0.1 : 0),
          flex: 1,
          minWidth: 0,
          height: 24,
          paddingVertical: 0,
          color: foreground,
          fontSize: 12,
          fontWeight: "600",
        }}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${t("removeGroup")} ${c.nome}`}
        onPress={() => salva(togli(leggi(), c.id))}
        style={({ pressed }) => ({
          width: 24,
          height: 24,
          borderRadius: 12,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: velo(foreground, pressed ? 0.16 : 0),
        })}
      >
        <Icon name="X" size={14} color={foregroundMuted} />
      </Pressable>
    </View>
  );
}
let appenaNato = ""; // il contenitore appena creato nasce col nome già in scrittura

const POSTI: Record<string, { nome: Chiave; icona: string }> = {
  [FONDO]: { nome: "bottom", icona: "PanelBottom" },
  [NASCOSTI]: { nome: "hidden", icona: "EyeOff" },
};

// I posti in fondo al pannello, dove lasciare una tessera: contenitore nuovo, in fondo alla barra, nascosta.
function Posto({ s, tema, g }: { s: Scatola; tema: Tema; g: Trascinamento }) {
  const { foreground, foregroundMuted } = tema.colors;
  const { nome: chiaveNome, icona } = POSTI[s.id] ?? { nome: "new" as const, icona: "Plus" };
  const acceso = s.parte === "nuovo" ? g.sulNuovo : s.voci.some(({ chiave }) => adesso().inMano === `tessera:${chiave}`);
  const contenuto = (
    <Squircle
      radius={12}
      esterno={{ flex: 1 }}
      style={{
        flex: 1,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 4,
        backgroundColor: velo(foreground, acceso ? 0.2 : 0.04),
      }}
    >
      <Icon name={icona} size={14} color={acceso ? foreground : foregroundMuted} />
      <Text numberOfLines={1} style={{ fontSize: 12, fontWeight: "600", color: acceso ? foreground : foregroundMuted }}>
        {t(chiaveNome)}
      </Text>
    </Squircle>
  );
  return s.parte === "nuovo" ? (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t("newGroup")}
      onPress={() => {
        appenaNato = nuovoId();
        salva(aggiungi(leggi(), appenaNato, t("newGroup")));
      }}
      style={{ flex: 1 }}
    >
      {contenuto}
    </Pressable>
  ) : (
    <View testID={`scatola-${s.id}`} style={{ flex: 1 }}>
      {contenuto}
    </View>
  );
}

// La fila sta sotto i contenitori, e se il pannello è più lungo dello spazio resta attaccata al fondo.
function Posti({
  scatole,
  tema,
  g,
  presto,
  fondo,
}: {
  scatole: Scatola[];
  tema: Tema;
  g: Trascinamento;
  presto: boolean;
  fondo: string;
}) {
  const y = useMolla((scatole[0]?.y ?? 0) - SPAZIO, presto);
  return (
    <>
      {/* Nascosto davvero, altrimenti copre le tessere e il mouse non le prende. */}
      <Animated.View pointerEvents="none" style={{ height: y, visibility: "hidden" } as { height: Animated.Value }} />
      <View
        ref={g.posti}
        style={{ ...APPESA, bottom: 0, height: 40, paddingVertical: SPAZIO, gap: SPAZIO, backgroundColor: fondo }}
      >
        {scatole.map((s) => (
          <Posto key={s.id} s={s} tema={tema} g={g} />
        ))}
      </View>
    </>
  );
}
// Nell'app del telefono scorre tutta la barra, quindi non c'è un bordo a cui restare attaccati.
const APPESA = {
  position: Platform.OS === "web" ? ("sticky" as "relative") : "relative",
  zIndex: 1,
  flexDirection: "row",
} as const;

// In cima mentre si modifica.
function Comandi({ tema, fondo }: { tema: Tema; fondo: string }) {
  const [annulla, setAnnulla] = useState<{ prima: Disposizione; dopo: Disposizione } | null>(null);
  const annullabile = annulla !== null && leggi() === annulla.dopo;
  const tasto = (nome: string, pieno: boolean, onPress: () => void) => (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => ({
        height: 32,
        justifyContent: "center",
        paddingHorizontal: 12,
        borderRadius: 16,
        opacity: pressed ? 0.7 : 1,
        backgroundColor: pieno ? tema.colors.foreground : velo(tema.colors.foreground, 0.06),
      })}
    >
      <Text style={{ fontSize: 12, fontWeight: "600", color: pieno ? tema.colors.surface0 : tema.colors.foregroundMuted }}>
        {nome}
      </Text>
    </Pressable>
  );
  return (
    <View
      style={{
        ...APPESA,
        top: 0,
        height: COMANDI,
        alignItems: "flex-start",
        justifyContent: "space-between",
        backgroundColor: fondo,
      }}
    >
      {annullabile
        ? tasto(t("undo"), false, () => salva(annulla.prima))
        : tasto(t("reset"), false, () => {
            const prima = leggi();
            salva(iniziale());
            setAnnulla({ prima, dopo: leggi() });
          })}
      {tasto(t("done"), true, () => modifica(false))}
    </View>
  );
}

function Riquadro({ s, c, ...comune }: Comune & { s: Scatola; c: Contenitore }) {
  const { tema, fermo, subito, g, apriMenu } = comune;
  const { foreground, foregroundMuted, surface0 } = tema.colors;
  const chiusa = s.parte === "chiusa";
  const accesa = chiusa && adesso().sbirciata === c.id;
  // Da chiuso resta il conto di ciò che aspetta, per esempio le risposte da leggere.
  const conto = s.voci.reduce((somma, { chiave }) => {
    const vivo = registro().vivi.get(chiave);
    // Di un plugin altrui non si sa cosa conti il numero, quindi non si somma.
    return somma + (vivo?.livello === undefined && !eAltrui(chiave) ? Number(vivo?.valore) || 0 : 0);
  }, 0);
  const testo = { fontSize: 12, fontWeight: "600", color: accesa ? foreground : foregroundMuted } as const;
  return (
    <Cassa s={s} g={g} tema={tema} fermo={fermo} subito={subito}>
      <Squircle
        radius={chiusa ? 12 : 18}
        esterno={{ flex: 1 }}
        style={{ flex: 1, backgroundColor: velo(foreground, accesa ? 0.12 : 0.04) }}
      >
        <Comparsa key={s.parte} fermo={fermo}>
          {chiusa ? (
            <Presa chi={c.id} gesto={g.contenitore} apriMenu={apriMenu} style={{ flex: 1 }}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${c.nome || t("untitled")}, ${t("keepOpen")}`}
                accessibilityState={{ expanded: accesa }}
                onPress={() => apriChiudi(c)}
                {...tenuta}
                style={{
                  flex: 1,
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 4,
                  paddingHorizontal: 8,
                }}
              >
                <Text numberOfLines={1} style={{ ...testo, flexShrink: 1 }}>
                  {c.nome || t("untitled")}
                </Text>
                {conto > 0 ? (
                  <View
                    style={{
                      minWidth: 16,
                      paddingHorizontal: 4,
                      borderRadius: 8,
                      alignItems: "center",
                      backgroundColor: foreground,
                    }}
                  >
                    <Text style={{ color: surface0, fontSize: 10, lineHeight: 16, fontWeight: "700" }}>{conto}</Text>
                  </View>
                ) : null}
              </Pressable>
            </Presa>
          ) : (
            <View style={{ flex: 1, padding: BORDO }}>
              {adesso().modifica ? (
                <Comparsa fermo={fermo} alto={TITOLO}>
                  <TestaInModifica c={c} tema={tema} g={g} apriMenu={apriMenu} />
                </Comparsa>
              ) : c.nome && s.parte === "aperta" ? (
                <Presa chi={c.id} gesto={g.contenitore} apriMenu={apriMenu} style={{ height: 24, marginBottom: 4 }}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`${c.nome}, ${t("collapse")}`}
                    accessibilityState={{ expanded: true }}
                    onPress={() => apriChiudi(c)}
                    {...tenuta}
                    style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: 4, paddingLeft: 4 }}
                  >
                    <Text numberOfLines={1} style={{ ...testo, flex: 1, textAlign: lato() }}>
                      {c.nome}
                    </Text>
                    <Icon name="ChevronUp" size={14} color={foregroundMuted} />
                  </Pressable>
                </Presa>
              ) : null}
              {s.voci.length === 0 ? (
                <Text
                  style={{
                    position: "absolute",
                    left: 0,
                    right: 0,
                    bottom: 14,
                    textAlign: "center",
                    fontSize: 12,
                    color: foregroundMuted,
                  }}
                >
                  {t("drop")}
                </Text>
              ) : null}
              <Griglia s={s} {...comune} />
            </View>
          )}
        </Comparsa>
      </Squircle>
    </Cassa>
  );
}

// Quale linguetta è aperta sotto il mouse. Scendendo verso il contenuto, anche in diagonale, si passa sopra le altre
// linguette: finché il puntatore scende non si cambia, se si ferma o va di lato sì.
function useSbircia(radice: RefObject<View | null>, campo: Campo) {
  const ora = useRef(campo);
  ora.current = campo;
  useEffect(() => {
    let attesa: ReturnType<typeof setTimeout> | undefined;
    let ultimaY = 0;
    const fra = (ms: number, id: string | null) => {
      clearTimeout(attesa);
      attesa = setTimeout(() => sbircia(id), ms);
    };
    const smetti = segui(
      radice.current,
      (x, y) => {
        const scende = y > ultimaY;
        ultimaY = y;
        const aperta = adesso().sbirciata ?? null;
        const sotto = ora.current.scatole.find(
          (s) => s.parte !== "aperta" && s.parte !== "nuovo" && !speciale(s.id) && nelPunto(s, x, y, 3),
        );
        if (!sotto) return aperta ? fra(200, null) : clearTimeout(attesa);
        if (sotto.id === aperta) return clearTimeout(attesa);
        fra(aperta === null ? 90 : scende ? 60 : 0, sotto.id);
      },
      () => fra(200, null),
    );
    return () => {
      clearTimeout(attesa);
      smetti();
    };
  }, [radice]);
}

// Il pannello in cima alla barra laterale.
export function Pannello({ theme }: { theme: Tema }) {
  useSyncExternalStore(ascolta, () => registro().giro);
  useTranslation(messaggi); // ridisegna quando cambia la lingua di Paseo
  const fermo = useFermo();
  const [larghezza, setLarghezza] = useState(0);
  const prima = useRef(0);
  const subito = prima.current !== larghezza;
  prima.current = larghezza;
  const radice = useRef<View>(null);
  const [menu, setMenu] = useState<Punto | null>(null);
  useEffect(() => tastoDestro(radice.current, setMenu), []);
  useAltri(radice);

  // Una voce che adesso non mostra niente, per esempio perché tolta dalla barra nelle impostazioni, non fa una tessera.
  const voci = new Map(
    elencoVoci()
      .filter(({ chiave }) => registro().vivi.has(chiave))
      .map((voce) => [voce.chiave, voce]),
  );
  const d = conTutte(leggi(), [...voci.keys()]);
  const inModifica = adesso().modifica === true;
  const { inMano, sollevata, sbirciata = null, casa, senzaFondo } = adesso();
  const modo = inModifica ? "modifica" : inMano?.startsWith("tessera:") && !sollevata ? "zone" : "riposo";
  const offerti = senzaFondo ? d.filter(({ id }) => id !== FONDO) : d;
  const campo = campoBarra(offerti, new Set(voci.keys()), larghezza, sbirciata, modo, casa);
  const g = useTrascinamento(radice, campo, d);
  useSbircia(radice, campo);
  const height = useMolla(campo.altezza, subito || fermo);
  const fondo = modo === "riposo" ? theme.colors.surface0 : fondoDi(radice.current, theme.colors.surface0);
  const comune = { voci, tema: theme, fermo, subito, g, apriMenu: setMenu };
  const zona = (s: Scatola) => s.parte === "nuovo" || speciale(s.id);
  const riquadro = (s: Scatola) => {
    const c = d.find(({ id }) => id === s.id);
    return c ? <Riquadro key={s.parte === "sbirciata" ? `sotto-${s.id}` : s.id} s={s} c={c} {...comune} /> : null;
  };
  return (
    <Animated.View
      ref={radice as never}
      testID="pannello-plugin"
      onLayout={({ nativeEvent }) => setLarghezza(Math.round(nativeEvent.layout.width))}
      style={{ direction: verso(), marginHorizontal: 8, marginBottom: 8, height }}
    >
      <Sonda />
      {larghezza > 0 ? (
        <>
          {campo.scatole.filter((s) => !zona(s)).map(riquadro)}
          <Svanisce aperta={modo !== "riposo"} fermo={fermo}>
            <Posti fondo={fondo} scatole={campo.scatole.filter(ePosto)} tema={theme} g={g} presto={subito || fermo} />
            {campo.scatole.filter((s) => zona(s) && !ePosto(s)).map(riquadro)}
          </Svanisce>
          <Svanisce aperta={inModifica} fermo={fermo}>
            <Comandi tema={theme} fondo={fondo} />
          </Svanisce>
        </>
      ) : null}
      <InMano g={g} voci={voci} tema={theme} fermo={fermo} />
      {menu ? <Menu punto={menu} chiudi={() => setMenu(null)} tema={theme} /> : null}
    </Animated.View>
  );
}
