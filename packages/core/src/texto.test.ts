import { describe, expect, it } from "vitest";
import { normalizarTexto } from "./texto";

describe("normalizarTexto", () => {
  it("ignora acentos, mayúsculas, apóstrofos y separadores", () => {
    expect(normalizarTexto("  L'Hospitalet ")).toBe("lhospitalet");
    expect(normalizarTexto("Bebé")).toBe("bebe");
    expect(normalizarTexto("Elx/Elche,  Sur-Este")).toBe("elx elche sur este");
  });
});
