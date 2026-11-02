import { describe, expect, it } from "vitest";
import {
  diasEntre,
  evaluarPlazo,
  PlazoSchema,
  sumarAFecha,
  type Plazo,
} from "./plazo";

describe("sumarAFecha", () => {
  it("suma y resta días cruzando meses y años", () => {
    expect(sumarAFecha("2026-01-31", { valor: 1, unidad: "dias" })).toBe(
      "2026-02-01",
    );
    expect(sumarAFecha("2026-01-01", { valor: -15, unidad: "dias" })).toBe(
      "2025-12-17",
    );
    expect(sumarAFecha("2028-02-28", { valor: 1, unidad: "dias" })).toBe(
      "2028-02-29",
    );
  });

  it("al sumar meses usa el último día si el destino no existe", () => {
    expect(sumarAFecha("2026-01-31", { valor: 1, unidad: "meses" })).toBe(
      "2026-02-28",
    );
    expect(sumarAFecha("2028-01-31", { valor: 1, unidad: "meses" })).toBe(
      "2028-02-29",
    );
    expect(sumarAFecha("2026-03-15", { valor: 12, unidad: "meses" })).toBe(
      "2027-03-15",
    );
    expect(sumarAFecha("2026-03-31", { valor: -1, unidad: "meses" })).toBe(
      "2026-02-28",
    );
  });

  it("suma años", () => {
    expect(sumarAFecha("2026-05-10", { valor: 8, unidad: "anios" })).toBe(
      "2034-05-10",
    );
    expect(sumarAFecha("2028-02-29", { valor: 1, unidad: "anios" })).toBe(
      "2029-02-28",
    );
  });
});

describe("diasEntre", () => {
  it("cuenta días naturales, con signo", () => {
    expect(diasEntre("2026-01-01", "2026-01-11")).toBe(10);
    expect(diasEntre("2026-01-11", "2026-01-01")).toBe(-10);
  });
});

describe("evaluarPlazo", () => {
  const diezDias: Plazo = {
    tipo: "relativo",
    referencia: "nacimiento",
    hasta: { valor: 10, unidad: "dias" },
    descripcion: "10 días desde el nacimiento",
  };
  const preaviso: Plazo = {
    tipo: "relativo",
    referencia: "inicio_periodo",
    desde: { valor: -15, unidad: "dias" },
    descripcion: "Como máximo 15 días antes",
  };
  const ventana: Plazo = {
    tipo: "relativo",
    referencia: "nacimiento",
    desde: { valor: 2, unidad: "dias" },
    hasta: { valor: 4, unidad: "dias" },
    descripcion: "Del día 2 al 4",
  };

  it("sin plazo y sin cálculo no inventan fechas", () => {
    expect(evaluarPlazo({ tipo: "sin_plazo" }, {}, "2026-01-01")).toEqual({
      estado: "sin_plazo",
    });
    expect(
      evaluarPlazo(
        { tipo: "sin_calculo", descripcion: "20 días hábiles" },
        { nacimiento: "2026-01-01" },
        "2026-01-02",
      ),
    ).toEqual({ estado: "sin_fecha" });
  });

  it("sin la fecha de referencia no calcula nada", () => {
    expect(
      evaluarPlazo(diezDias, { inicio_periodo: "2026-01-01" }, "2026-01-02"),
    ).toEqual({
      estado: "sin_fecha",
    });
  });

  it("los límites son inclusivos", () => {
    const eventos = { nacimiento: "2026-01-01" };
    expect(evaluarPlazo(diezDias, eventos, "2026-01-11")).toEqual({
      estado: "abierto",
      hasta: "2026-01-11",
    });
    expect(evaluarPlazo(diezDias, eventos, "2026-01-12")).toEqual({
      estado: "vencido",
      hasta: "2026-01-11",
    });
  });

  it("detecta una ventana que aún no se ha abierto", () => {
    const eventos = { inicio_periodo: "2026-03-20" };
    expect(evaluarPlazo(preaviso, eventos, "2026-03-04")).toEqual({
      estado: "pendiente",
      desde: "2026-03-05",
    });
    expect(evaluarPlazo(preaviso, eventos, "2026-03-05")).toEqual({
      estado: "abierto",
      desde: "2026-03-05",
    });
  });

  it("devuelve ambos límites en una ventana completa", () => {
    const eventos = { nacimiento: "2026-01-01" };
    const limites = { desde: "2026-01-03", hasta: "2026-01-05" };
    expect(evaluarPlazo(ventana, eventos, "2026-01-02")).toEqual({
      estado: "pendiente",
      ...limites,
    });
    expect(evaluarPlazo(ventana, eventos, "2026-01-04")).toEqual({
      estado: "abierto",
      ...limites,
    });
    expect(evaluarPlazo(ventana, eventos, "2026-01-06")).toEqual({
      estado: "vencido",
      ...limites,
    });
  });
});

describe("PlazoSchema", () => {
  it("exige algún límite en un plazo relativo", () => {
    const base = {
      tipo: "relativo",
      referencia: "nacimiento",
      descripcion: "x",
    };
    expect(PlazoSchema.safeParse(base).success).toBe(false);
    expect(
      PlazoSchema.safeParse({ ...base, hasta: { valor: 1, unidad: "dias" } })
        .success,
    ).toBe(true);
  });

  it("rechaza desplazamientos no enteros y unidades desconocidas", () => {
    const base = {
      tipo: "relativo",
      referencia: "nacimiento",
      descripcion: "x",
    };
    expect(
      PlazoSchema.safeParse({ ...base, hasta: { valor: 1.5, unidad: "dias" } })
        .success,
    ).toBe(false);
    expect(
      PlazoSchema.safeParse({ ...base, hasta: { valor: 1, unidad: "habiles" } })
        .success,
    ).toBe(false);
  });
});
