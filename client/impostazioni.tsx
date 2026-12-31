import { useTranslation, type PluginSurfaceProps } from "@getpaseo/plugin/client";
import { Icon } from "@getpaseo/plugin/client/ui";
import { useSyncExternalStore } from "react";
import { Platform, Pressable, Text, View } from "react-native";
import { ascolta } from "./posto";
import { velo } from "./tessera";
import { lato, LINGUE, lingua, linguaScelta, messaggi, scegliLingua, t, verso, type Lingua } from "./testi";

export function Impostazioni({ theme }: PluginSurfaceProps) {
  useSyncExternalStore(ascolta, () => linguaScelta());
  useTranslation(messaggi);
  const { foreground, foregroundMuted } = theme.colors;
  const voci: { valore: Lingua | null; nome: string }[] = [
    { valore: null, nome: t("auto") },
    ...LINGUE.map((l) => ({ valore: l.lingua, nome: l.nome })),
  ];
  return (
    <View style={{ direction: verso(), gap: 16 }} accessibilityLanguage={lingua()}>
      <Text style={{ color: foregroundMuted, fontSize: 14, lineHeight: 20 }}>{t(Platform.OS === "web" ? "help" : "helpPhone")}</Text>
      <Text style={{ color: foreground, fontSize: 14, fontWeight: "600" }}>{t("language")}</Text>
      <View accessibilityRole="radiogroup" style={{ gap: 4 }}>
        {voci.map(({ valore, nome }) => {
          const scelta = linguaScelta() === valore;
          return (
            <Pressable
              key={valore ?? "auto"}
              accessibilityRole="radio"
              accessibilityState={{ checked: scelta }}
              onPress={() => scegliLingua(valore)}
              style={({ pressed }) => ({
                height: 40,
                flexDirection: "row",
                alignItems: "center",
                paddingHorizontal: 12,
                borderRadius: 12,
                backgroundColor: velo(foreground, pressed ? 0.12 : scelta ? 0.08 : 0),
              })}
            >
              <Text style={{ flex: 1, textAlign: lato(), color: foreground, fontSize: 14 }}>{nome}</Text>
              {scelta ? <Icon name="Check" size={16} color={foreground} /> : null}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
