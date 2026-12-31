import assert from "node:assert/strict";
import { mock, test } from "node:test";

mock.module("react-native", { namedExports: { Platform: { OS: "web" }, TurboModuleRegistry: {} } });
mock.module("@getpaseo/plugin/client/ui", { namedExports: { SidebarRow: () => null, SidebarFooterIcon: () => null } });
const { aggiungiVoce, avvisa, elencoVoci, registro } = await import("../client/posto");

// Finto Paseo: tiene ciò che è registrato in ogni zona e, come quello vero, rifiuta i doppioni.
function paseo(conIcone = true) {
  const dentro: string[] = [];
  const zona =
    (nome: string) =>
    ({ id }: { id: string }) => {
      const voce = `${nome}:${id}`;
      assert.ok(!dentro.includes(voce), `doppione ${voce}`);
      dentro.push(voce);
      return () => void dentro.splice(dentro.indexOf(voce), 1);
    };
  const client = {
    addSidebarHeaderItem: zona("alto"),
    addSidebarFooterItem: zona("fondo"),
    ...(conIcone ? { addSidebarFooterIcon: zona("icona") } : {}),
  };
  return { dentro, client: client as never };
}
const contributo = { id: "x", title: "X", Component: () => null };
const inFondo = (...chiavi: string[]) => {
  registro().inFondo = new Set(chiavi);
  avvisa();
};

test("l'icona in fondo compare e sparisce, la voce resta sempre montata", () => {
  registro().pannelli = 1;
  const { dentro, client } = paseo();
  const togli = aggiungiVoce(client, "alto", { chiave: "a", nome: "A", icona: "Bot", cosa: "prova" }, contributo);
  assert.deepEqual(dentro, ["alto:x"]);
  inFondo("a");
  assert.deepEqual(dentro, ["alto:x", "icona:x"]);
  inFondo();
  assert.deepEqual(dentro, ["alto:x"]);
  inFondo("a");
  registro().pannelli = 0; // Gestore plugin spento: tutto torna una riga
  avvisa();
  assert.deepEqual(dentro, ["alto:x"]);
  togli();
  inFondo("a");
  assert.deepEqual(dentro, []);
});

test("due computer con lo stesso plugin contano una voce sola", () => {
  registro().pannelli = 1;
  inFondo("c");
  const togli = [paseo(false), paseo(false)].map(({ client, dentro }) => {
    const f = aggiungiVoce(client, "alto", { chiave: "c", nome: "C", icona: "Bot", cosa: "prova" }, contributo);
    assert.deepEqual(dentro, ["alto:x"]); // app senza icone in fondo
    return f;
  });
  assert.equal(elencoVoci().length, 1);
  togli.forEach((f) => f());
  assert.equal(elencoVoci().length, 0);
});
