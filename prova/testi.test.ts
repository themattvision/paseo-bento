import assert from "node:assert/strict";
import { mock, test } from "node:test";

mock.module("react-native", { namedExports: { Platform: { OS: "web" }, TurboModuleRegistry: {}, I18nManager: {} } });
mock.module("@getpaseo/plugin/client", {
  namedExports: { defineTranslations: ({ resources }: { resources: unknown }) => resources },
});
mock.module("@getpaseo/plugin/client/ui", { namedExports: {} });
const { automatica, LINGUE, messaggi } = await import("../client/testi");

test("ogni lingua ha tutte le frasi", () => {
  const tutte = messaggi as unknown as Record<string, Record<string, string>>;
  assert.equal(Object.keys(tutte).length, LINGUE.length);
  const chiavi = Object.keys(tutte.en!).sort();
  for (const { lingua } of LINGUE) {
    assert.deepEqual(Object.keys(tutte[lingua]!).sort(), chiavi);
    assert.ok(Object.values(tutte[lingua]!).every((frase) => frase.trim()));
  }
});

test("si segue Paseo, e la lingua del dispositivo solo quando Paseo non la conosce", () => {
  assert.equal(automatica("fr", true, ["it-IT"]), "fr");
  assert.equal(automatica("en", true, ["it-IT", "en"]), "it");
  assert.equal(automatica("en", false, ["it-IT"]), "en"); // inglese scelto apposta in Paseo
  assert.equal(automatica("en", true, ["en-GB", "it"]), "en");
  assert.equal(automatica("xx", true, []), "en");
});
