import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { itinerarioNacimiento } from "./__fixtures__/nacimiento";
import {
  estaPublicable,
  ItinerarioSchema,
  ordenarPasos,
  revisionesCaducadas,
  type Itinerario,
} from "./itinerario";

const fuente = { titulo: "F", url: "https://example.org" };
const revisada = { estado: "revisada", revisadoEl: "2026-01-01" };
const variante = {
  ambito: { nivel: "estatal" },
  organismo: "O",
  canales: [{ tipo: "presencial", descripcion: "D" }],
  fuentes: [fuente],
  revision: revisada,
};
const paso = (id: string, extra: object = {}) => ({
  id,
  titulo: id,
  descripcion: "D",
  dependeDe: [],
  necesita: [],
  produce: [],
  plazo: { tipo: "sin_plazo" },
  fuentes: [fuente],
  revision: revisada,
  variantes: [variante],
  ...extra,
});
const itinerario = (pasos: object[], documentos: object[] = []) => ({
  id: "prueba",
  titulo: "T",
  resumen: "R",
  fueraDeAlcance: [],
  documentos,
  pasos,
});

const errores = (entrada: unknown): string[] => {
  const r = ItinerarioSchema.safeParse(entrada);
  return r.success ? [] : r.error.issues.map((i) => i.message);
};

describe("ItinerarioSchema", () => {
  it("acepta el flujo de nacimiento", () => {
    expect(itinerarioNacimiento.pasos).toHaveLength(6);
  });

  it("exige al menos un paso", () => {
    expect(ItinerarioSchema.safeParse(itinerario([])).success).toBe(false);
  });

  it("rechaza identificadores repetidos", () => {
    expect(errores(itinerario([paso("a"), paso("a")]))).toContain(
      "paso duplicado: a",
    );
    const doc = { id: "d", nombre: "D", origen: "externo" };
    expect(errores(itinerario([paso("a")], [doc, doc]))).toContain(
      "documento duplicado: d",
    );
  });

  it("rechaza dependencias inexistentes sin informar de un ciclo falso", () => {
    const e = errores(itinerario([paso("a", { dependeDe: ["fantasma"] })]));
    expect(e).toEqual(["a depende de un paso inexistente: fantasma"]);
  });

  it("rechaza ciclos", () => {
    const e = errores(
      itinerario([
        paso("a", { dependeDe: ["b"] }),
        paso("b", { dependeDe: ["a"] }),
      ]),
    );
    expect(e).toEqual(["hay un ciclo entre los pasos"]);
  });

  it("exige un respaldo estatal y ámbitos únicos", () => {
    const local = {
      ...variante,
      ambito: { nivel: "municipio", municipio: "08096" },
    };
    expect(errores(itinerario([paso("a", { variantes: [local] })]))).toContain(
      "a necesita una variante estatal como respaldo",
    );
    expect(
      errores(itinerario([paso("a", { variantes: [variante, variante] })])),
    ).toContain("a tiene variantes con el mismo ámbito");
  });

  it("valida lo que produce cada paso", () => {
    expect(errores(itinerario([paso("a", { produce: ["x"] })]))).toContain(
      "a produce un documento inexistente: x",
    );
    const externo = { id: "x", nombre: "X", origen: "externo" };
    expect(
      errores(itinerario([paso("a", { produce: ["x"] })], [externo])),
    ).toContain("a produce un documento externo: x");
  });

  it("valida el origen de lo que necesita cada paso", () => {
    const tramite = { id: "x", nombre: "X", origen: "tramite" };
    expect(
      errores(itinerario([paso("a", { necesita: [{ unoDe: ["z"] }] })])),
    ).toContain("a necesita un documento inexistente: z");
    expect(
      errores(
        itinerario([paso("a", { necesita: [{ unoDe: ["x"] }] })], [tramite]),
      ),
    ).toContain("a necesita x, que no produce ningún paso previo");
    // Lo produce un paso, pero no uno del que dependa.
    expect(
      errores(
        itinerario(
          [
            paso("a", { necesita: [{ unoDe: ["x"] }] }),
            paso("b", { produce: ["x"] }),
          ],
          [tramite],
        ),
      ),
    ).toContain("a necesita x, que no produce ningún paso previo");
  });

  it("acepta un documento producido por un ancestro indirecto, incluso en un rombo", () => {
    const tramite = { id: "x", nombre: "X", origen: "tramite" };
    expect(
      errores(
        itinerario(
          [
            paso("a", { produce: ["x"] }),
            paso("b", { dependeDe: ["a"] }),
            paso("c", { dependeDe: ["a"] }),
            paso("d", { dependeDe: ["b", "c"], necesita: [{ unoDe: ["x"] }] }),
          ],
          [tramite],
        ),
      ),
    ).toEqual([]);
  });

  it("exige fuentes https", () => {
    expect(
      ItinerarioSchema.safeParse(
        itinerario([
          paso("a", { fuentes: [{ titulo: "F", url: "http://example.org" }] }),
        ]),
      ).success,
    ).toBe(false);
    expect(
      ItinerarioSchema.safeParse(itinerario([paso("a", { fuentes: [] })]))
        .success,
    ).toBe(false);
  });

  it("no admite marcar como revisada sin fecha", () => {
    expect(
      ItinerarioSchema.safeParse(
        itinerario([paso("a", { revision: { estado: "revisada" } })]),
      ).success,
    ).toBe(false);
  });
});

describe("ordenarPasos", () => {
  it("es estable y respeta las dependencias", () => {
    const orden = ordenarPasos([
      { id: "c", dependeDe: ["a"] },
      { id: "a", dependeDe: [] },
      { id: "b", dependeDe: [] },
    ]);
    expect(orden?.map((p) => p.id)).toEqual(["a", "c", "b"]);
  });

  it("devuelve null ante un ciclo", () => {
    expect(ordenarPasos([{ id: "a", dependeDe: ["a"] }])).toBeNull();
  });

  it("cualquier grafo acíclico queda ordenado con todas sus dependencias antes", () => {
    const grafos = fc.integer({ min: 1, max: 12 }).chain((n) =>
      fc.array(fc.array(fc.nat({ max: n - 1 }), { maxLength: 4 }), {
        minLength: n,
        maxLength: n,
      }),
    );
    fc.assert(
      fc.property(grafos, fc.infiniteStream(fc.nat()), (aristas, azar) => {
        // Solo se depende de índices menores, así que no hay ciclos.
        const pasos = aristas.map((destinos, i) => ({
          id: `p${i}`,
          dependeDe: [...new Set(destinos.filter((d) => d < i))].map(
            (d) => `p${d}`,
          ),
        }));
        const barajados = pasos
          .map((p) => ({ p, k: azar.next().value as number }))
          .sort((x, y) => x.k - y.k)
          .map(({ p }) => p);
        const orden = ordenarPasos(barajados);
        expect(orden).toHaveLength(pasos.length);
        const posicion = new Map(orden?.map((p, i) => [p.id, i]));
        for (const p of pasos) {
          for (const d of p.dependeDe) {
            expect(posicion.get(d)).toBeLessThan(posicion.get(p.id) as number);
          }
        }
      }),
    );
  });
});

describe("publicación y caducidad", () => {
  const conPaso = (cambios: object): Itinerario =>
    ItinerarioSchema.parse(itinerario([paso("a", cambios)]));

  it("publica solo con pasos y respaldos estatales revisados", () => {
    expect(estaPublicable(conPaso({}))).toBe(true);
    expect(estaPublicable(conPaso({ revision: { estado: "borrador" } }))).toBe(
      false,
    );
    expect(
      estaPublicable(
        conPaso({
          variantes: [{ ...variante, revision: { estado: "borrador" } }],
        }),
      ),
    ).toBe(false);
  });

  it("un borrador local no impide publicar: simplemente no se muestra", () => {
    const local = {
      ...variante,
      ambito: { nivel: "comunidad", comunidad: "09" },
      revision: { estado: "borrador" },
    };
    expect(estaPublicable(conPaso({ variantes: [variante, local] }))).toBe(
      true,
    );
  });

  it("lista el contenido caducado y respeta el límite exacto", () => {
    const i = conPaso({});
    expect(revisionesCaducadas(i, "2026-01-11", 10)).toEqual([]);
    expect(revisionesCaducadas(i, "2026-01-12", 10)).toEqual([
      "a",
      "a/estatal",
    ]);
  });

  it("un borrador no caduca", () => {
    const i = conPaso({
      revision: { estado: "borrador" },
      variantes: [{ ...variante, revision: { estado: "borrador" } }],
    });
    expect(revisionesCaducadas(i, "2030-01-01", 1)).toEqual([]);
  });
});
