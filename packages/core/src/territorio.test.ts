import { describe, expect, it } from "vitest";
import {
  AmbitoSchema,
  especificidad,
  territorioDesdeMunicipio,
  territorioDesdeProvincia,
  TerritorioSchema,
} from "./territorio";

const granollers = { comunidad: "09", provincia: "08", municipio: "08096" };

describe("territorioDesdeMunicipio", () => {
  it("deriva provincia y comunidad", () => {
    expect(territorioDesdeMunicipio("08096")).toEqual(granollers);
    expect(territorioDesdeMunicipio("28079")).toEqual({
      comunidad: "13",
      provincia: "28",
      municipio: "28079",
    });
  });

  it.each(["", "8096", "080960", "abcde", "99001", "00001"])(
    "rechaza %j",
    (codigo) => {
      expect(territorioDesdeMunicipio(codigo)).toBeNull();
    },
  );
});

describe("territorioDesdeProvincia", () => {
  it("deriva la comunidad y rechaza códigos desconocidos", () => {
    expect(territorioDesdeProvincia("17")).toEqual({
      comunidad: "09",
      provincia: "17",
    });
    expect(territorioDesdeProvincia("99")).toBeNull();
  });
});

describe("TerritorioSchema", () => {
  it("acepta territorios coherentes, también parciales", () => {
    expect(TerritorioSchema.safeParse(granollers).success).toBe(true);
    expect(TerritorioSchema.safeParse({ comunidad: "09" }).success).toBe(true);
    expect(
      TerritorioSchema.safeParse({ comunidad: "09", provincia: "08" }).success,
    ).toBe(true);
  });

  it.each([
    ["comunidad desconocida", { comunidad: "99" }],
    ["provincia desconocida", { comunidad: "09", provincia: "99" }],
    ["provincia de otra comunidad", { comunidad: "09", provincia: "28" }],
    ["municipio sin provincia", { comunidad: "09", municipio: "08096" }],
    [
      "municipio de otra provincia",
      { comunidad: "09", provincia: "17", municipio: "08096" },
    ],
    [
      "municipio de provincia inexistente",
      { comunidad: "09", provincia: "08", municipio: "99001" },
    ],
  ])("rechaza %s", (_nombre, territorio) => {
    expect(TerritorioSchema.safeParse(territorio).success).toBe(false);
  });
});

describe("especificidad", () => {
  it("es mayor cuanto más local es el ámbito", () => {
    expect(especificidad({ nivel: "estatal" }, granollers)).toBe(0);
    expect(
      especificidad({ nivel: "comunidad", comunidad: "09" }, granollers),
    ).toBe(1);
    expect(
      especificidad({ nivel: "provincia", provincia: "08" }, granollers),
    ).toBe(2);
    expect(
      especificidad({ nivel: "municipio", municipio: "08096" }, granollers),
    ).toBe(3);
  });

  it("no cubre otro territorio", () => {
    expect(
      especificidad({ nivel: "comunidad", comunidad: "13" }, granollers),
    ).toBeNull();
    expect(
      especificidad({ nivel: "provincia", provincia: "17" }, granollers),
    ).toBeNull();
    expect(
      especificidad({ nivel: "municipio", municipio: "08019" }, granollers),
    ).toBeNull();
  });

  it("con territorio desconocido solo cubre el Estado", () => {
    expect(especificidad({ nivel: "estatal" }, null)).toBe(0);
    expect(
      especificidad({ nivel: "comunidad", comunidad: "09" }, null),
    ).toBeNull();
    expect(
      especificidad({ nivel: "municipio", municipio: "08096" }, null),
    ).toBeNull();
  });
});

describe("AmbitoSchema", () => {
  it("valida el código según el nivel", () => {
    expect(
      AmbitoSchema.safeParse({ nivel: "municipio", municipio: "08096" })
        .success,
    ).toBe(true);
    expect(
      AmbitoSchema.safeParse({ nivel: "municipio", provincia: "08" }).success,
    ).toBe(false);
    expect(AmbitoSchema.safeParse({ nivel: "barrio" }).success).toBe(false);
  });
});
