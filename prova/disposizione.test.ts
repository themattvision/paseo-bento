import assert from "node:assert/strict";
import { mock, test } from "node:test";

mock.module("react-native", { namedExports: { Platform: { OS: "web" }, TurboModuleRegistry: {} } });
mock.module("@getpaseo/plugin/client/ui", { namedExports: {} });
const {
  aggiungi,
  campoBarra,
  conAperta,
  conTutte,
  disponi,
  FONDO,
  indiceIn,
  iniziale,
  NASCOSTI,
  nelPunto,
  riordina,
  sottoIlMouse,
  sposta,
  togli,
  valida,
} = await import("../client/disposizione");

const voci = (misura: "media" | "piccola", ...chiavi: string[]) => chiavi.map((chiave) => ({ chiave, misura }));
const INIZIALE: ReturnType<typeof iniziale> = [
  { id: "chat", nome: "Chat", chiuso: false, voci: voci("media", "a", "b", "c", "d") },
  { id: "mac", nome: "Mac", chiuso: false, voci: voci("media", "sessioni-accese", "pulizia-mac", "e", "f") },
  { id: "contenuti", nome: "Contenuti", chiuso: false, voci: voci("piccola", "g", "h", "i", "email", "l", "m") },
  { id: FONDO, nome: "", chiuso: false, voci: voci("media", "usage-pace") },
  { id: NASCOSTI, nome: "", chiuso: false, voci: [] },
];

const chiavi = (d: typeof INIZIALE) => d.flatMap(({ voci }) => voci.map(({ chiave }) => chiave));

test("spostando, aggiungendo o togliendo contenitori nessun plugin si perde o si duplica", () => {
  const tutte = chiavi(INIZIALE).sort();
  let d = aggiungi(INIZIALE, "mio", "Mio");
  assert.deepEqual(
    d.slice(-2).map(({ id }) => id),
    [FONDO, NASCOSTI],
  );
  d = sposta(d, "sessioni-accese", "mio", 0);
  d = sposta(d, "pulizia-mac", "mio", 1);
  assert.deepEqual(
    d.find(({ id }) => id === "mio")?.voci.map(({ chiave }) => chiave),
    ["sessioni-accese", "pulizia-mac"],
  );
  for (const { id } of d) d = togli(d, id);
  assert.deepEqual(
    d.map(({ id }) => id),
    [FONDO, NASCOSTI],
  );
  assert.deepEqual(chiavi(d).sort(), tutte);
  assert.equal(sposta(d, "sessioni-accese", "non-esiste", 0), d);
});

test("un plugin nuovo trova posto da solo, anche senza contenitori", () => {
  assert.equal(conTutte(INIZIALE, chiavi(INIZIALE)), INIZIALE);
  assert.ok(chiavi(conTutte(INIZIALE, ["nuovo"])).includes("nuovo"));
  assert.equal(conTutte(INIZIALE.slice(-2), ["nuovo"])[0]?.voci[0]?.chiave, "nuovo");
});

test("due medie stanno in una fila, la larga va a capo, e il punto dice la posizione", () => {
  const { riquadri, altezza } = disponi(
    [
      { chiave: "a", misura: "media" },
      { chiave: "b", misura: "media" },
      { chiave: "c", misura: "larga" },
    ],
    236,
  );
  assert.deepEqual(
    riquadri.map(({ x, y, w }) => [x, y, w]),
    [
      [0, 0, 116],
      [120, 0, 116],
      [0, 48, 236],
    ],
  );
  assert.equal(altezza, 80);
  assert.equal(indiceIn(riquadri, 10, 10), 0);
  assert.equal(indiceIn(riquadri, 100, 10), 1);
  assert.equal(indiceIn(riquadri, 230, 10), 2);
  assert.equal(indiceIn(riquadri, 230, 200), 3);
});

test("una memoria rovinata non passa, i doppioni si tolgono", () => {
  assert.equal(valida(null), null);
  assert.equal(valida([{ id: "a", nome: "A", voci: [] }]), null);
  assert.deepEqual(valida(JSON.parse(JSON.stringify(INIZIALE))), INIZIALE);
  const doppia = [...INIZIALE];
  doppia[0] = {
    ...INIZIALE[0]!,
    voci: [
      { chiave: "x", misura: "media" },
      { chiave: "x", misura: "larga" },
    ],
  };
  assert.equal(valida(doppia)?.[0]?.voci.length, 1);
});

test("l'icona aperta resta sotto il mouse, la fila non esce mai dal contenitore", () => {
  const W = 288;
  for (const misure of [
    ["p", "p", "p", "p", "p", "p"],
    ["p", "p", "p", "p"],
    ["m", "p", "p", "p"],
    ["p", "p", "m", "p"],
    Array(8).fill("i"),
  ]) {
    const voci = misure.map((m, i) => ({
      chiave: String(i),
      misura: m === "p" ? ("piccola" as const) : m === "i" ? ("mini" as const) : ("media" as const),
    }));
    for (let x = 0; x < W; x += 1) {
      const chiave = sottoIlMouse(voci, W, x, 20);
      if (chiave === null) continue;
      const mossi = conAperta(voci, W, chiave);
      const aperta = mossi.find((r) => r.chiave === chiave)!;
      const ultimo = mossi[mossi.length - 1]!;
      assert.ok(x >= aperta.x - 3 && x <= aperta.x + aperta.w + 3, `${misure.join("")} x=${x} fuori da ${chiave}`);
      assert.ok(ultimo.x + ultimo.w <= W + 0.01, `${misure.join("")} esce di ${ultimo.x + ultimo.w - W}`);
      assert.ok(mossi.every((r) => r.w >= 18));
    }
  }
  assert.equal(sottoIlMouse([{ chiave: "a", misura: "media" }], W, 10, 20), null);
});

test("le linguette stanno affiancate, quella guardata si apre sotto e la fila non si muove", () => {
  const note = new Set(chiavi(INIZIALE));
  const chiusi = INIZIALE.map((c) => ({ ...c, chiuso: true }));
  const riposo = campoBarra(chiusi, note, 304, null);
  assert.deepEqual(
    riposo.scatole.map(({ parte, y, h }) => [parte, y, h]),
    Array(3).fill(["chiusa", 0, 32]),
  );
  assert.equal(riposo.altezza, 32);
  const aperta = campoBarra(chiusi, note, 304, "mac");
  assert.deepEqual(aperta.scatole.slice(0, 3), riposo.scatole);
  assert.equal(aperta.scatole[3]?.parte, "sbirciata");
  assert.ok(aperta.altezza > 100);
  // Un aperto in mezzo spezza la fila delle linguette, senza sovrapposizioni.
  const misto = campoBarra(
    chiusi.map((c) => (c.id === "mac" ? { ...c, chiuso: false } : c)),
    note,
    304,
    null,
  ).scatole;
  misto.forEach((a, i) => misto.slice(i + 1).forEach((b) => assert.ok(a.y + a.h <= b.y || a.x + a.w <= b.x)));
});

test("i contenitori si riordinano, le zone speciali restano in fondo", () => {
  assert.deepEqual(
    riordina(INIZIALE, "contenuti", "chat").map(({ id }) => id),
    ["contenuti", "chat", "mac", FONDO, NASCOSTI],
  );
  assert.deepEqual(
    riordina(INIZIALE, "chat", "contenuti").map(({ id }) => id),
    ["mac", "contenuti", "chat", FONDO, NASCOSTI],
  );
  assert.equal(riordina(INIZIALE, "chat", NASCOSTI), INIZIALE);
});

test("in modifica le scatole non si coprono, e lasciare una tessera in un posto non sposta quel posto", () => {
  const note = new Set(chiavi(INIZIALE));
  const nascosto = sposta(INIZIALE, "email", NASCOSTI, 0);
  const vuoto = aggiungi(nascosto, "vuoto", "Vuoto");
  for (const [d, modo] of [
    [INIZIALE, "zone"],
    [INIZIALE, "modifica"],
    [vuoto, "modifica"],
  ] as const) {
    const { scatole, altezza } = campoBarra(d, note, 304, null, modo);
    scatole.forEach((a, i) => {
      assert.ok(a.x + a.w <= 304.01 && a.y + a.h <= altezza + 0.01);
      assert.ok(!scatole.slice(i + 1).some((b) => nelPunto(a, b.x + 1, b.y + 1)));
    });
  }
  const posto = (d: typeof INIZIALE) =>
    campoBarra(d, note, 304, null, "modifica").scatole.find((s) => s.id === NASCOSTI && s.parte === "chiusa")?.y;
  assert.equal(posto(INIZIALE), posto(nascosto));
  assert.ok(campoBarra(vuoto, note, 304, null, "modifica").scatole.some(({ id }) => id === "vuoto"));
  assert.ok(!campoBarra(vuoto, note, 304, null).scatole.some(({ id }) => id === "vuoto"));
});

test("si parte da un gruppo solo, o da quello che suggerisce un altro plugin", () => {
  assert.deepEqual(
    iniziale().map(({ id }) => id),
    ["plugins", FONDO, NASCOSTI],
  );
  (globalThis as unknown as { __paseoPannello_v2: { iniziale?: unknown } }).__paseoPannello_v2.iniziale = INIZIALE;
  assert.deepEqual(iniziale(), INIZIALE);
});
