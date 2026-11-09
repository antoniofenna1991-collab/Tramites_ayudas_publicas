import { describe, expect, it } from "vitest";
import { encaminar } from "./encaminar";

describe("encaminar", () => {
  it.each([
    "He tenido un bebé",
    "acabo de ser padre",
    "HE SIDO MAMÁ",
    "quiero pedir la baja por paternidad",
    "mi hija nació ayer",
    "he tenido una niña",
    "ha nacido mi hijo",
    "cómo empadrono a un recién nacido",
  ])("lleva %j a la guía de nacimiento", (texto) => {
    expect(encaminar(texto)).toMatchObject({ id: "nacimiento" });
  });

  it.each([
    "hemos adoptado a una niña",
    "he tenido gemelos",
    "vamos a tener mellizas",
  ])("no finge cubrir %j", (texto) => {
    expect(encaminar(texto).tipo).toBe("fuera_de_alcance");
  });

  it.each([
    "",
    "he perdido el DNI",
    "me he quedado en paro",
    "quiero cambiar de casa",
    "mi hijo se ha sacado el carnet",
    "mi padre se ha jubilado",
  ])("no inventa una guía para %j", (texto) => {
    expect(encaminar(texto).tipo).toBe("desconocido");
  });
});
