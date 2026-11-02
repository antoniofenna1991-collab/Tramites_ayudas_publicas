import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { CondicionSchema, type Condicion } from "./condicion";
import { evaluarCondicion } from "./evaluar";
import {
  PerfilSchema,
  SITUACIONES_LABORALES,
  type Perfil,
  type Rango,
} from "./perfil";

const estado = (c: Condicion, p: Perfil) => evaluarCondicion(c, p).estado;

describe("hojas sobre campos exactos", () => {
  const eq = {
    campo: "situacionLaboral",
    op: "eq",
    valor: "autonomo",
  } as const;

  it("eq, neq e in deciden con el dato presente", () => {
    expect(estado(eq, { situacionLaboral: "autonomo" })).toBe("cumple");
    expect(estado(eq, { situacionLaboral: "jubilado" })).toBe("no_cumple");
    expect(estado({ ...eq, op: "neq" }, { situacionLaboral: "autonomo" })).toBe(
      "no_cumple",
    );
    expect(estado({ ...eq, op: "neq" }, { situacionLaboral: "jubilado" })).toBe(
      "cumple",
    );
    const lista: Condicion = {
      campo: "situacionLaboral",
      op: "in",
      valor: ["autonomo", "asalariado"],
    };
    expect(estado(lista, { situacionLaboral: "asalariado" })).toBe("cumple");
    expect(estado(lista, { situacionLaboral: "estudiante" })).toBe("no_cumple");
  });

  it("false es un dato, no una ausencia", () => {
    const c = { campo: "familiaMonoparental", op: "eq", valor: false } as const;
    expect(estado(c, { familiaMonoparental: false })).toBe("cumple");
    expect(estado(c, { familiaMonoparental: true })).toBe("no_cumple");
  });

  it("un dato ausente nunca se da por cumplido", () => {
    expect(evaluarCondicion(eq, {})).toEqual({
      estado: "faltan_datos",
      faltantes: [{ campo: "situacionLaboral", motivo: "ausente" }],
      detalle: [{ condicion: eq, estado: "faltan_datos" }],
    });
  });

  it("un campo definido como undefined equivale a ausente", () => {
    expect(estado(eq, { situacionLaboral: undefined })).toBe("faltan_datos");
  });
});

describe("hojas numéricas", () => {
  const edad = (rango: number | Rango): Perfil => ({ edadMenorMeses: rango });
  const hoja = (
    op: "eq" | "neq" | "lt" | "lte" | "gt" | "gte",
    valor: number,
  ) => ({ campo: "edadMenorMeses", op, valor }) as const;

  it.each([
    ["eq", 10, 10, "cumple"],
    ["eq", 10, 9, "no_cumple"],
    ["neq", 10, 9, "cumple"],
    ["neq", 10, 10, "no_cumple"],
    ["lt", 10, 9, "cumple"],
    ["lt", 10, 10, "no_cumple"],
    ["lte", 10, 10, "cumple"],
    ["lte", 10, 11, "no_cumple"],
    ["gt", 10, 11, "cumple"],
    ["gt", 10, 10, "no_cumple"],
    ["gte", 10, 10, "cumple"],
    ["gte", 10, 9, "no_cumple"],
  ] as const)(
    "%s %d con valor exacto %d da %s",
    (op, valor, dato, esperado) => {
      expect(estado(hoja(op, valor), edad(dato))).toBe(esperado);
    },
  );

  it.each([
    ["eq", 10, { min: 10, max: 10 }, "cumple"],
    ["eq", 10, { min: 11, max: 20 }, "no_cumple"],
    ["eq", 10, { min: 0, max: 9 }, "no_cumple"],
    ["eq", 10, { min: 5, max: 15 }, "faltan_datos"],
    ["neq", 10, { min: 11, max: 20 }, "cumple"],
    ["neq", 10, { min: 0, max: 9 }, "cumple"],
    ["neq", 10, { min: 10, max: 10 }, "no_cumple"],
    ["neq", 10, { min: 5, max: 15 }, "faltan_datos"],
    ["lt", 10, { min: 0, max: 9 }, "cumple"],
    ["lt", 10, { min: 10, max: 20 }, "no_cumple"],
    ["lt", 10, { min: 5, max: 10 }, "faltan_datos"],
    ["lte", 10, { min: 0, max: 10 }, "cumple"],
    ["lte", 10, { min: 11, max: 20 }, "no_cumple"],
    ["lte", 10, { min: 10, max: 11 }, "faltan_datos"],
    ["gt", 10, { min: 11, max: 20 }, "cumple"],
    ["gt", 10, { min: 0, max: 10 }, "no_cumple"],
    ["gt", 10, { min: 10, max: 11 }, "faltan_datos"],
    ["gte", 10, { min: 10, max: 20 }, "cumple"],
    ["gte", 10, { min: 0, max: 9 }, "no_cumple"],
    ["gte", 10, { min: 9, max: 10 }, "faltan_datos"],
  ] as const)("%s %d con rango %j da %s", (op, valor, rango, esperado) => {
    expect(estado(hoja(op, valor), edad(rango))).toBe(esperado);
  });

  it("between incluye los límites y distingue el solape", () => {
    const c: Condicion = {
      campo: "edadMenorMeses",
      op: "between",
      valor: [10, 20],
    };
    expect(estado(c, edad(10))).toBe("cumple");
    expect(estado(c, edad(20))).toBe("cumple");
    expect(estado(c, edad(9))).toBe("no_cumple");
    expect(estado(c, edad(21))).toBe("no_cumple");
    expect(estado(c, edad({ min: 12, max: 18 }))).toBe("cumple");
    expect(estado(c, edad({ min: 1, max: 9 }))).toBe("no_cumple");
    expect(estado(c, edad({ min: 21, max: 30 }))).toBe("no_cumple");
    expect(evaluarCondicion(c, edad({ min: 5, max: 15 })).faltantes).toEqual([
      { campo: "edadMenorMeses", motivo: "impreciso" },
    ]);
  });
});

describe("combinadores", () => {
  const si = { campo: "familiaMonoparental", op: "eq", valor: true } as const;
  const sitio = {
    campo: "nacimientoEnHospitalPublico",
    op: "eq",
    valor: true,
  } as const;

  it("all: un no_cumple decide aunque falten datos, y no pide lo irrelevante", () => {
    const r = evaluarCondicion(
      { all: [si, sitio] },
      { familiaMonoparental: false },
    );
    expect(r.estado).toBe("no_cumple");
    expect(r.faltantes).toEqual([]);
    expect(r.detalle).toHaveLength(2);
  });

  it("all: sin no_cumple, cualquier dato ausente impide afirmar cumple", () => {
    const r = evaluarCondicion(
      { all: [si, sitio] },
      { familiaMonoparental: true },
    );
    expect(r.estado).toBe("faltan_datos");
    expect(r.faltantes).toEqual([
      { campo: "nacimientoEnHospitalPublico", motivo: "ausente" },
    ]);
  });

  it("all: cumple solo si cumplen todos", () => {
    const perfil = {
      familiaMonoparental: true,
      nacimientoEnHospitalPublico: true,
    };
    expect(estado({ all: [si, sitio] }, perfil)).toBe("cumple");
  });

  it("any: un cumple decide aunque falten datos", () => {
    const r = evaluarCondicion(
      { any: [si, sitio] },
      { familiaMonoparental: true },
    );
    expect(r.estado).toBe("cumple");
    expect(r.faltantes).toEqual([]);
  });

  it("any: sin cumple, un dato ausente da faltan_datos", () => {
    const r = evaluarCondicion(
      { any: [si, sitio] },
      { familiaMonoparental: false },
    );
    expect(r.estado).toBe("faltan_datos");
    expect(r.faltantes).toEqual([
      { campo: "nacimientoEnHospitalPublico", motivo: "ausente" },
    ]);
  });

  it("any: no_cumple solo si no cumple ninguno", () => {
    const perfil = {
      familiaMonoparental: false,
      nacimientoEnHospitalPublico: false,
    };
    expect(estado({ any: [si, sitio] }, perfil)).toBe("no_cumple");
  });

  it("not invierte y conserva faltan_datos", () => {
    expect(estado({ not: si }, { familiaMonoparental: true })).toBe(
      "no_cumple",
    );
    expect(estado({ not: si }, { familiaMonoparental: false })).toBe("cumple");
    expect(evaluarCondicion({ not: si }, {}).faltantes).toEqual([
      { campo: "familiaMonoparental", motivo: "ausente" },
    ]);
  });

  it("no repite un campo faltante", () => {
    const r = evaluarCondicion({ all: [si, { not: si }] }, {});
    expect(r.faltantes).toEqual([
      { campo: "familiaMonoparental", motivo: "ausente" },
    ]);
  });

  it("evalúa anidaciones", () => {
    const c: Condicion = {
      all: [
        { any: [si, sitio] },
        { not: { campo: "edadMenorMeses", op: "gte", valor: 12 } },
      ],
    };
    expect(estado(c, { familiaMonoparental: true, edadMenorMeses: 3 })).toBe(
      "cumple",
    );
    expect(estado(c, { familiaMonoparental: true, edadMenorMeses: 12 })).toBe(
      "no_cumple",
    );
    expect(estado(c, { familiaMonoparental: true })).toBe("faltan_datos");
  });
});

describe("validación de condiciones", () => {
  it.each([
    ["campo desconocido", { campo: "dni", op: "eq", valor: "x" }],
    [
      "propiedad extra",
      { campo: "familiaMonoparental", op: "eq", valor: true, extra: 1 },
    ],
    [
      "operador desconocido",
      { campo: "edadMenorMeses", op: "regex", valor: 1 },
    ],
    [
      "valor fuera del enum",
      { campo: "situacionLaboral", op: "eq", valor: "astronauta" },
    ],
    [
      "número en un booleano",
      { campo: "familiaMonoparental", op: "eq", valor: 1 },
    ],
    ["texto en un número", { campo: "edadMenorMeses", op: "eq", valor: "3" }],
    ["in sobre número", { campo: "edadMenorMeses", op: "in", valor: ["1"] }],
    [
      "in fuera del enum",
      { campo: "situacionLaboral", op: "in", valor: ["astronauta"] },
    ],
    ["in vacío", { campo: "situacionLaboral", op: "in", valor: [] }],
    ["lt sobre enum", { campo: "situacionLaboral", op: "lt", valor: 1 }],
    [
      "between sobre booleano",
      { campo: "familiaMonoparental", op: "between", valor: [1, 2] },
    ],
    [
      "between invertido",
      { campo: "edadMenorMeses", op: "between", valor: [5, 1] },
    ],
    [
      "between incompleto",
      { campo: "edadMenorMeses", op: "between", valor: [5] },
    ],
    ["all vacío", { all: [] }],
    ["any vacío", { any: [] }],
    ["hijo no válido", { not: { all: [] } }],
    ["objeto vacío", {}],
  ])("rechaza %s", (_nombre, condicion) => {
    expect(CondicionSchema.safeParse(condicion).success).toBe(false);
  });

  it("acepta condiciones bien formadas", () => {
    for (const condicion of [
      { campo: "situacionLaboral", op: "neq", valor: "jubilado" },
      { campo: "situacionLaboral", op: "in", valor: ["jubilado"] },
      { campo: "edadMenorMeses", op: "eq", valor: 2 },
      { campo: "edadMenorMeses", op: "between", valor: [1, 1] },
      {
        all: [
          {
            any: [
              { not: { campo: "familiaMonoparental", op: "eq", valor: true } },
            ],
          },
        ],
      },
    ]) {
      expect(CondicionSchema.safeParse(condicion).success).toBe(true);
    }
  });
});

describe("validación de perfiles", () => {
  it("admite un perfil vacío y rechaza campos o rangos no válidos", () => {
    expect(PerfilSchema.safeParse({}).success).toBe(true);
    expect(
      PerfilSchema.safeParse({ edadMenorMeses: { min: 1, max: 2 } }).success,
    ).toBe(true);
    expect(
      PerfilSchema.safeParse({ edadMenorMeses: { min: 2, max: 1 } }).success,
    ).toBe(false);
    expect(PerfilSchema.safeParse({ edadMenorMeses: -1 }).success).toBe(false);
    expect(PerfilSchema.safeParse({ dni: "1" }).success).toBe(false);
  });
});

describe("propiedades", () => {
  const numero = fc.integer({ min: 0, max: 24 });
  const situacion = fc.constantFrom(...SITUACIONES_LABORALES);

  const hoja: fc.Arbitrary<Condicion> = fc.oneof(
    fc.record({
      campo: fc.constant("situacionLaboral" as const),
      op: fc.constantFrom("eq" as const, "neq" as const),
      valor: situacion,
    }),
    fc.record({
      campo: fc.constant("situacionLaboral" as const),
      op: fc.constant("in" as const),
      valor: fc.uniqueArray(situacion, { minLength: 1 }),
    }),
    fc.record({
      campo: fc.constantFrom(
        "familiaMonoparental" as const,
        "inscripcionDesdeHospital" as const,
      ),
      op: fc.constantFrom("eq" as const, "neq" as const),
      valor: fc.boolean(),
    }),
    fc.record({
      campo: fc.constant("edadMenorMeses" as const),
      op: fc.constantFrom(
        "eq" as const,
        "neq" as const,
        "lt" as const,
        "lte" as const,
        "gt" as const,
        "gte" as const,
      ),
      valor: numero,
    }),
    fc.tuple(numero, numero).map(([a, b]): Condicion => ({
      campo: "edadMenorMeses",
      op: "between",
      valor: [Math.min(a, b), Math.max(a, b)],
    })),
  );

  const condicion: fc.Arbitrary<Condicion> = fc.letrec<{ c: Condicion }>(
    (tie) => ({
      c: fc.oneof(
        { depthSize: "small", withCrossShrink: true },
        hoja,
        fc
          .array(tie("c"), { minLength: 1, maxLength: 3 })
          .map((all): Condicion => ({ all })),
        fc
          .array(tie("c"), { minLength: 1, maxLength: 3 })
          .map((any): Condicion => ({ any })),
        tie("c").map((not): Condicion => ({ not })),
      ),
    }),
  ).c;

  const rango = fc
    .tuple(numero, numero)
    .map(([a, b]): Rango => ({ min: Math.min(a, b), max: Math.max(a, b) }));

  /** Perfil posiblemente incompleto, junto con otro que lo completa de forma coherente. */
  const perfiles = fc
    .record({
      situacion,
      mono: fc.boolean(),
      inscripcion: fc.boolean(),
      rango,
      fraccion: fc.double({ min: 0, max: 1, noNaN: true }),
      visibles: fc.record({
        situacion: fc.boolean(),
        mono: fc.boolean(),
        inscripcion: fc.boolean(),
        edad: fc.constantFrom("ausente", "rango", "exacta"),
      }),
    })
    .map(
      ({
        situacion: s,
        mono,
        inscripcion,
        rango: r,
        fraccion,
        visibles: v,
      }) => {
        const exacta = Math.round(r.min + (r.max - r.min) * fraccion);
        const completo: Perfil = {
          situacionLaboral: s,
          familiaMonoparental: mono,
          inscripcionDesdeHospital: inscripcion,
          edadMenorMeses: exacta,
        };
        const parcial: Perfil = {
          ...(v.situacion && { situacionLaboral: s }),
          ...(v.mono && { familiaMonoparental: mono }),
          ...(v.inscripcion && { inscripcionDesdeHospital: inscripcion }),
          ...(v.edad === "rango" && { edadMenorMeses: r }),
          ...(v.edad === "exacta" && { edadMenorMeses: exacta }),
        };
        return { parcial, completo };
      },
    );

  it("completar datos nunca cambia un cumple o no_cumple (sin falsos positivos)", () => {
    fc.assert(
      fc.property(condicion, perfiles, (c, { parcial, completo }) => {
        const antes = estado(c, parcial);
        if (antes !== "faltan_datos") {
          expect(estado(c, completo)).toBe(antes);
        }
      }),
      { numRuns: 2000 },
    );
  });

  it("con todos los datos exactos siempre hay una respuesta definitiva", () => {
    fc.assert(
      fc.property(condicion, perfiles, (c, { completo }) => {
        const r = evaluarCondicion(c, {
          ...completo,
          nacimientoEnHospitalPublico: true,
        });
        expect(r.estado).not.toBe("faltan_datos");
      }),
    );
  });

  it("hay campos faltantes si, y solo si, el estado es faltan_datos", () => {
    fc.assert(
      fc.property(condicion, perfiles, (c, { parcial }) => {
        const r = evaluarCondicion(c, parcial);
        expect(r.faltantes.length > 0).toBe(r.estado === "faltan_datos");
      }),
    );
  });

  it("not es dual: invierte los definitivos y conserva faltan_datos", () => {
    const opuesto = {
      cumple: "no_cumple",
      no_cumple: "cumple",
      faltan_datos: "faltan_datos",
    };
    fc.assert(
      fc.property(condicion, perfiles, (c, { parcial }) => {
        expect(estado({ not: c }, parcial)).toBe(opuesto[estado(c, parcial)]);
      }),
    );
  });

  it("todo lo generado es válido para el esquema", () => {
    fc.assert(
      fc.property(condicion, (c) => {
        expect(CondicionSchema.safeParse(c).success).toBe(true);
      }),
      { numRuns: 300 },
    );
  });
});
