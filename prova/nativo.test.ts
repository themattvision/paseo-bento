import assert from "node:assert/strict";
import { mock, test } from "node:test";

mock.module("react-native", { namedExports: { Platform: { OS: "ios" }, TurboModuleRegistry: { get: () => null } } });
const { righeNative, Sonda } = await import("../client/nativo");

// Un finto albero di React: `n` crea un nodo, `radice` lo lega ai figli come fa React.
type Nodo = Record<string, unknown> & { figli: Nodo[] };
const n = (type: unknown, memoizedProps: unknown, figli: Nodo[] = [], altro: object = {}): Nodo => ({
  tag: typeof type === "string" ? 5 : 0,
  type,
  key: null,
  alternate: null,
  child: null,
  sibling: null,
  return: null,
  stateNode: null,
  memoizedProps,
  figli,
  ...altro,
});
const testo = (t: string) => n(null, t, [], { tag: 6 });
function lega(f: Nodo): Nodo {
  f.child = f.figli[0] ?? null;
  f.figli.forEach((c, i) => {
    c.return = f;
    c.sibling = f.figli[i + 1] ?? null;
    lega(c);
  });
  return f;
}
const vista = (figli: Nodo[]) => {
  const messi: object[] = [];
  const nodo = n("RCTView", {}, figli, {
    stateNode: { canonical: { publicInstance: { setNativeProps: (p: object) => messi.push(p) } } },
  });
  return { nodo, messi };
};
const Riga = () => null;
const riga = (id: string, label: string, dato: string[], onPress = () => {}) =>
  n(Riga, { testID: `plugin-sidebar-${id}`, label, icon: Riga, isActive: id === "b", onPress }, [
    testo(label),
    ...dato.map(testo),
  ]);
const voce = (key: string, figli: Nodo[]) => n(Riga, { group: {}, section: "header" }, figli, { key });

test("le righe degli altri si leggono, si nascondono e si rimettono", () => {
  let premuta = 0;
  const a = vista([riga("a", "Todo", ["7"], () => (premuta += 1))]);
  const b = vista([riga("b", "Notes", ["un testo troppo lungo"])]);
  const mista = vista([riga("c", "Mista", []), testo("altro disegno")]);
  const mio = n(Sonda, {});
  const cima = lega(n(null, {}, [n("RCTView", {}, [voce("x", [mio]), voce("a", [a.nodo]), voce("b", [b.nodo]), voce("c", [mista.nodo])])], { tag: 3 }));
  cima.stateNode = { current: cima };
  const sonda = new Sonda({});
  Object.assign(sonda, { _reactInternals: mio });
  sonda.componentDidMount();

  let righe: { chiave: string; nome: string; dato: string; attiva: boolean; premi(): void }[] = [];
  const smetti = righeNative((r) => (righe = r));
  assert.deepEqual(
    righe.map(({ chiave, nome, dato, attiva }) => [chiave, nome, dato, attiva]),
    [
      ["plugin-sidebar-a", "Todo", "7", false],
      ["plugin-sidebar-b", "Notes", "", true],
    ],
  );
  righe[0]!.premi();
  assert.equal(premuta, 1);
  assert.equal(a.messi.length, 1);
  assert.equal(mista.messi.length, 0); // disegna anche altro, resta com'è
  smetti();
  assert.equal((a.messi[1] as { style: { opacity: number } }).style.opacity, 1);
});
