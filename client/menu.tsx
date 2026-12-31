import { Icon, ScrollView } from "@getpaseo/plugin/client/ui";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Animated, Dimensions, Easing, Modal, Platform, Pressable, Text, View } from "react-native";
import {
  adesso,
  aggiungi,
  conMisura,
  conTutte,
  FONDO,
  leggi,
  modifica,
  NASCOSTI,
  salva,
  scambia,
  speciale,
  sposta,
  togli,
  type Disposizione,
  type Grandezza,
} from "./disposizione";
import { useFermo } from "./moto";
import { elencoVoci, registro } from "./posto";
import { velo, type Tema } from "./tessera";
import { lato, LINGUE, lingua, linguaScelta, nomeDi, scegliLingua, t, verso as versoTesto, type Chiave } from "./testi";

export const MISURE: { misura: Grandezza; nome: Chiave; icona: string }[] = [
  { misura: "mini", nome: "mini", icona: "Dot" },
  { misura: "piccola", nome: "icon", icona: "Square" },
  { misura: "media", nome: "half", icona: "Columns2" },
  { misura: "larga", nome: "row", icona: "RectangleHorizontal" },
  { misura: "grande", nome: "card", icona: "PanelTop" },
];

// Il punto premuto col tasto destro, su una tessera o su un contenitore.
export interface Punto {
  x: number;
  y: number;
  chiave?: string;
  contenitore?: string;
}

export const nuovoId = (): string => `c${Date.now().toString(36)}`;
const LARGO = 272;
const TELEFONO = Platform.OS !== "web";
const RIGA = TELEFONO ? 44 : 32; // il dito vuole più spazio del mouse

function Voce({
  nome,
  icona,
  segno,
  tema,
  onPress,
}: {
  nome: string;
  icona: string;
  segno?: boolean;
  tema: Tema;
  onPress(): void;
}) {
  const [sopra, setSopra] = useState(false);
  return (
    <Pressable
      accessibilityRole="menuitem"
      accessibilityLabel={nome}
      onHoverIn={() => setSopra(true)}
      onHoverOut={() => setSopra(false)}
      onPress={onPress}
      style={({ pressed }) => ({
        height: RIGA,
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        paddingHorizontal: 8,
        borderRadius: 8,
        backgroundColor: velo(tema.colors.foreground, pressed ? 0.16 : sopra ? 0.1 : 0),
      })}
    >
      <Icon name={icona} size={16} color={tema.colors.foregroundMuted} />
      <Text numberOfLines={1} style={{ flex: 1, textAlign: lato(), color: tema.colors.foreground, fontSize: 13 }}>
        {nome}
      </Text>
      {segno ? <Icon name="Check" size={16} color={tema.colors.foreground} /> : null}
    </Pressable>
  );
}

function Titolo({ tema, children }: { tema: Tema; children: ReactNode }) {
  return (
    <Text
      style={{
        textAlign: lato(),
        paddingHorizontal: 8,
        paddingTop: 8,
        paddingBottom: 4,
        color: tema.colors.foregroundMuted,
        fontSize: 12,
        fontWeight: "600",
      }}
    >
      {children}
    </Text>
  );
}

export function Menu({ punto, chiudi, tema }: { punto: Punto; chiudi(): void; tema: Tema }) {
  const fermo = useFermo();
  const [alto, setAlto] = useState(0);
  const [lingue, setLingue] = useState(false);
  const comparsa = useRef(new Animated.Value(0)).current;
  const verso = (toValue: 0 | 1, poi?: () => void) =>
    Animated.timing(comparsa, {
      toValue,
      duration: fermo ? 0 : toValue ? 160 : 120,
      easing: Easing.inOut(Easing.quad),
      useNativeDriver: true,
    }).start(poi);
  useEffect(() => {
    if (alto > 0) verso(1);
    // Parte una volta sola, quando si sa quanto è alto e quindi dove metterlo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [alto > 0]);
  const esci = () => verso(0, chiudi);

  const voci = elencoVoci();
  const d = conTutte(
    leggi(),
    voci.map(({ chiave }) => chiave),
  );
  const voce = voci.find(({ chiave }) => chiave === punto.chiave);
  const casa = d.find((c) => (punto.chiave ? c.voci.some((v) => v.chiave === punto.chiave) : c.id === punto.contenitore));
  if (!casa) return null;
  const vera = !speciale(casa.id);
  const veri = d.filter((c) => !speciale(c.id));
  const fai = (nuova: Disposizione) => {
    salva(nuova);
    esci();
  };
  const cambia = (c: Partial<typeof casa>) => d.map((altro) => (altro.id === casa.id ? { ...altro, ...c } : altro));
  // Su un contenitore la grandezza vale per tutte le sue tessere. Un contenitore ridotto a icone si riapre.
  const misure = new Set((voce ? casa.voci.filter((v) => v.chiave === voce.chiave) : casa.voci).map((v) => v.misura));
  const ridimensiona = (misura: Grandezza) =>
    fai(
      voce
        ? conMisura(cambia({ chiuso: false }), voce.chiave, misura)
        : cambia({ chiuso: false, voci: casa.voci.map((v) => ({ ...v, misura })) }),
    );
  const manda = (verso: string, base = d) =>
    punto.chiave && fai(sposta(base, punto.chiave, verso, base.find((c) => c.id === verso)?.voci.length ?? 0));

  // Lo stesso lavoro del trascinamento, per chi usa la tastiera o il dito.
  const posto = casa.voci.findIndex((v) => v.chiave === punto.chiave);
  const passo = (verso: -1 | 1) => punto.chiave && fai(sposta(d, punto.chiave, casa.id, posto + verso));
  const suo = voce ? registro().vivi.get(voce.chiave)?.menu : undefined;
  const finestra = Dimensions.get("window");
  const left = Math.max(8, Math.min(punto.x, finestra.width - LARGO - 8));
  const top = Math.max(8, Math.min(punto.y, finestra.height - alto - 8));

  const sistema = (
    <Voce
      nome={adesso().modifica ? t("done") : t("edit")}
      icona={adesso().modifica ? "Check" : "LayoutGrid"}
      tema={tema}
      onPress={() => {
        modifica(!adesso().modifica);
        esci();
      }}
    />
  );

  return (
    <Modal transparent visible onRequestClose={esci}>
      <Pressable
        accessibilityLabel={t("closeMenu")}
        onPress={esci}
        style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0 }}
      />
      <Animated.View
        accessibilityRole="menu"
        testID="menu-plugin"
        onLayout={({ nativeEvent }) => setAlto(nativeEvent.layout.height)}
        style={{
          position: "absolute",
          direction: versoTesto(),
          left,
          top,
          width: LARGO,
          maxHeight: finestra.height - 16,
          overflow: "hidden",
          borderRadius: 16,
          backgroundColor: tema.colors.surface2,
          boxShadow: "0 12px 40px rgba(0, 0, 0, 0.36)",
          opacity: comparsa,
          transformOrigin: `${punto.x - left}px ${punto.y - top}px`,
          transform: [{ scale: comparsa.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1] }) }],
        }}
      >
        <ScrollView style={{ flexGrow: 0 }} contentContainerStyle={{ padding: 8 }}>
          {lingue ? (
            <>
              <Voce
                nome={t("back")}
                icona={versoTesto() === "rtl" ? "ChevronRight" : "ChevronLeft"}
                tema={tema}
                onPress={() => setLingue(false)}
              />
              <Voce
                nome={t("auto")}
                icona="Languages"
                segno={linguaScelta() === null}
                tema={tema}
                onPress={() => scegliLingua(null)}
              />
              {LINGUE.map((l) => (
                <Voce
                  key={l.lingua}
                  nome={l.nome}
                  icona="Globe"
                  segno={linguaScelta() === l.lingua}
                  tema={tema}
                  onPress={() => scegliLingua(l.lingua)}
                />
              ))}
            </>
          ) : (
            <>
              <Text
                numberOfLines={1}
                style={{ textAlign: lato(), padding: 8, color: tema.colors.foreground, fontSize: 13, fontWeight: "600" }}
              >
                {voce?.nome ?? nomeDi(casa)}
              </Text>
              {/* Col dito si trascina solo in modifica, quindi la strada per entrarci sta in cima. */}
              {TELEFONO ? sistema : null}
              {vera ? (
                <View style={{ flexDirection: "row", gap: 4, marginBottom: 4 }}>
                  {MISURE.filter(({ misura }) => misura !== "grande" || voce?.scheda).map(({ misura, nome, icona }) => {
                    const attiva = misure.size === 1 && misure.has(misura) && !casa.chiuso;
                    return (
                      <Pressable
                        key={misura}
                        accessibilityRole="radio"
                        accessibilityState={{ checked: attiva }}
                        accessibilityLabel={`${t("size")} ${t(nome)}`}
                        onPress={() => ridimensiona(misura)}
                        style={({ pressed }) => ({
                          flex: 1,
                          height: 52,
                          alignItems: "center",
                          justifyContent: "center",
                          gap: 4,
                          borderRadius: 12,
                          backgroundColor: attiva
                            ? tema.colors.foreground
                            : velo(tema.colors.foreground, pressed ? 0.16 : 0.06),
                        })}
                      >
                        <Icon name={icona} size={16} color={attiva ? tema.colors.surface0 : tema.colors.foregroundMuted} />
                        <Text
                          style={{
                            fontSize: 12,
                            fontWeight: "500",
                            color: attiva ? tema.colors.surface0 : tema.colors.foreground,
                          }}
                        >
                          {t(nome)}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              ) : null}
              {voce ? (
                <>
                  {suo ? <Titolo tema={tema}>{suo.titolo}</Titolo> : null}
                  {suo?.voci.map(({ nome, icona, segno, onPress }) => (
                    <Voce
                      key={nome}
                      nome={nome}
                      icona={icona}
                      segno={segno === true}
                      tema={tema}
                      onPress={() => {
                        onPress();
                        esci();
                      }}
                    />
                  ))}
                  {posto > 0 ? <Voce nome={t("before")} icona="ArrowLeft" tema={tema} onPress={() => passo(-1)} /> : null}
                  {posto < casa.voci.length - 1 ? (
                    <Voce nome={t("after")} icona="ArrowRight" tema={tema} onPress={() => passo(1)} />
                  ) : null}
                  <Titolo tema={tema}>{t("moveTo")}</Titolo>
                  {veri.map((c) => (
                    <Voce
                      key={c.id}
                      nome={c.nome || t("untitled")}
                      icona="Box"
                      segno={c.id === casa.id}
                      tema={tema}
                      onPress={() => (c.id === casa.id ? esci() : manda(c.id))}
                    />
                  ))}
                  <Voce
                    nome={t("newGroup")}
                    icona="Plus"
                    tema={tema}
                    onPress={() => {
                      const id = nuovoId();
                      manda(id, aggiungi(d, id, t("newGroup")));
                    }}
                  />
                  {adesso().senzaFondo ? null : (
                    <Voce
                      nome={t("bottomBar")}
                      icona="PanelBottom"
                      segno={casa.id === FONDO}
                      tema={tema}
                      onPress={() => manda(FONDO)}
                    />
                  )}
                  <Voce
                    nome={t("hide")}
                    icona="EyeOff"
                    segno={casa.id === NASCOSTI}
                    tema={tema}
                    onPress={() => manda(NASCOSTI)}
                  />
                </>
              ) : vera ? (
                <>
                  <Voce
                    nome={casa.chiuso ? t("keepOpen") : t("collapse")}
                    icona={casa.chiuso ? "Maximize2" : "Minimize2"}
                    tema={tema}
                    onPress={() => fai(cambia({ chiuso: !casa.chiuso }))}
                  />
                  {veri[0] === casa ? null : (
                    <Voce nome={t("up")} icona="ArrowUp" tema={tema} onPress={() => fai(scambia(d, casa.id, -1))} />
                  )}
                  {veri[veri.length - 1] === casa ? null : (
                    <Voce nome={t("down")} icona="ArrowDown" tema={tema} onPress={() => fai(scambia(d, casa.id, 1))} />
                  )}
                  <Voce nome={t("removeGroup")} icona="X" tema={tema} onPress={() => fai(togli(d, casa.id))} />
                </>
              ) : null}
              <View style={{ height: 1, margin: 8, backgroundColor: velo(tema.colors.foreground, 0.1) }} />
              {TELEFONO ? null : sistema}
              <Voce
                nome={`${t("language")} · ${LINGUE.find((l) => l.lingua === lingua())?.nome}`}
                icona="Languages"
                tema={tema}
                onPress={() => setLingue(true)}
              />
            </>
          )}
        </ScrollView>
      </Animated.View>
    </Modal>
  );
}
