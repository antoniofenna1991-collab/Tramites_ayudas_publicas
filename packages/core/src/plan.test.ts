import { describe, expect, it } from "vitest";
import {
  GRANOLLERS_TERRITORIO,
  itinerarioNacimiento,
} from "./__fixtures__/nacimiento";
import { ItinerarioSchema } from "./itinerario";
import { construirPlan, resolverVariante, type EntradaPlan } from "./plan";

const plan = (entrada: Partial<EntradaPlan> = {}) =>
  construirPlan(itinerarioNacimiento, {
    perfil: {},
    territorio: null,
    ...entrada,
  });

const estados = (entrada: Partial<EntradaPlan> = {}) =>
  Object.fromEntries(plan(entrada).pasos.map((p) => [p.paso.id, p.estado]));

const pasoPlan = (id: string, entrada: Partial<EntradaPlan> = {}) => {
  const encontrado = plan(entrada).pasos.find((p) => p.paso.id === id);
  if (!encontrado) throw new Error(`paso no encontrado: ${id}`);
  return encontrado;
};

const pasoItinerario = (id: string) => {
  const encontrado = itinerarioNacimiento.pasos.find((p) => p.id === id);
  if (!encontrado) throw new Error(`paso no encontrado: ${id}`);
  return encontrado;
};

describe("aplicabilidad", () => {
  it("asalariado: incluye la baja, disponible cuando se inscribe el nacimiento", () => {
    const perfil = { situacionLaboral: "asalariado" } as const;
    expect(estados({ perfil })["baja-asalariado"]).toBe("bloqueado");
    expect(
      estados({ perfil, pasosCompletados: ["registro-civil"] })[
        "baja-asalariado"
      ],
    ).toBe("disponible");
  });

  it("autónomo: la rama de empresa no aplica ni pide documentos", () => {
    const p = pasoPlan("baja-asalariado", {
      perfil: { situacionLaboral: "autonomo" },
    });
    expect(p.estado).toBe("no_aplica");
    expect(p.documentos).toEqual([]);
    expect(p.variante).toBeNull();
  });

  it("sin situación laboral no supone nada: pregunta", () => {
    const resultado = plan();
    expect(estados()["baja-asalariado"]).toBe("falta_informacion");
    expect(resultado.preguntas).toContainEqual({
      campo: "situacionLaboral",
      motivo: "ausente",
    });
  });

  it("no repite preguntas compartidas por varios pasos", () => {
    const campos = plan().preguntas.map((p) => p.campo);
    expect(campos.filter((c) => c === "situacionLaboral")).toHaveLength(1);
  });

  it("deja de preguntar en cuanto se conoce el dato", () => {
    const perfil = {
      situacionLaboral: "autonomo",
      empadronamientoConAmbosProgenitores: true,
    } as const;
    expect(plan({ perfil }).preguntas).toEqual([]);
  });
});

describe("avance", () => {
  it("empieza por lo que no depende de nada, en orden", () => {
    const e = estados({ perfil: { situacionLaboral: "asalariado" } });
    expect(e["registro-civil"]).toBe("disponible");
    expect(e.padron).toBe("bloqueado");
    expect(e["tarjeta-sanitaria"]).toBe("bloqueado");
  });

  it("completar un paso desbloquea solo los siguientes", () => {
    const e = estados({ pasosCompletados: ["registro-civil"] });
    expect(e["registro-civil"]).toBe("completado");
    expect(e.padron).toBe("disponible");
    expect(e["beneficiario-inss"]).toBe("bloqueado");
  });

  it("ignora identificadores de pasos desconocidos", () => {
    expect(estados({ pasosCompletados: ["inventado"] })["registro-civil"]).toBe(
      "disponible",
    );
  });

  it("un paso completado no sigue haciendo preguntas", () => {
    const resultado = plan({
      pasosCompletados: ["baja-asalariado", "periodo-sucesivo", "padron"],
    });
    expect(
      estados({ pasosCompletados: ["baja-asalariado"] })["baja-asalariado"],
    ).toBe("completado");
    expect(resultado.preguntas).toEqual([]);
  });

  it("un paso que deja de aplicar gana a uno marcado como completado", () => {
    const e = estados({
      perfil: { situacionLaboral: "autonomo" },
      pasosCompletados: ["baja-asalariado"],
    });
    expect(e["baja-asalariado"]).toBe("no_aplica");
  });

  it("un paso que no aplica deja pasar, pero respeta lo que hay antes de él", () => {
    const fuente = { titulo: "F", url: "https://example.org" };
    const revision = { estado: "revisada", revisadoEl: "2026-01-01" };
    const base = {
      titulo: "T",
      descripcion: "D",
      necesita: [],
      produce: [],
      plazo: { tipo: "sin_plazo" },
      fuentes: [fuente],
      revision,
      variantes: [
        {
          ambito: { nivel: "estatal" },
          organismo: "O",
          canales: [{ tipo: "presencial", descripcion: "D" }],
          fuentes: [fuente],
          revision,
        },
      ],
    };
    const itinerario = ItinerarioSchema.parse({
      id: "cadena",
      titulo: "T",
      resumen: "R",
      fueraDeAlcance: [],
      documentos: [],
      pasos: [
        { ...base, id: "a", dependeDe: [] },
        {
          ...base,
          id: "b",
          dependeDe: ["a"],
          aplicaSi: { campo: "familiaMonoparental", op: "eq", valor: true },
        },
        { ...base, id: "c", dependeDe: ["b"] },
      ],
    });
    const estadoDeC = (pasosCompletados: string[]) =>
      construirPlan(itinerario, {
        perfil: { familiaMonoparental: false },
        territorio: null,
        pasosCompletados,
      }).pasos[2]?.estado;

    expect(estadoDeC([])).toBe("bloqueado");
    expect(estadoDeC(["a"])).toBe("disponible");
  });

  it("un paso con datos pendientes bloquea a los que dependen de él", () => {
    expect(
      estados({ pasosCompletados: ["registro-civil"] })["periodo-sucesivo"],
    ).toBe("falta_informacion");
    const e = estados({
      perfil: { situacionLaboral: "asalariado" },
      pasosCompletados: ["registro-civil"],
    });
    expect(e["periodo-sucesivo"]).toBe("bloqueado");
  });
});

describe("documentos", () => {
  it("resuelve alternativas y documentos del catálogo", () => {
    const [primero] = pasoPlan("padron").documentos;
    expect(primero?.opciones.map((d) => d.id)).toEqual([
      "libro-familia",
      "certificado-nacimiento",
    ]);
    expect(primero?.aplica).toBe("cumple");
    expect(primero?.sinOrigen).toBe(false);
    expect(primero).not.toHaveProperty("nota");
  });

  it("un documento condicional aparece solo cuando corresponde", () => {
    const autorizacion = (empadronamientoConAmbosProgenitores?: boolean) =>
      pasoPlan("padron", {
        perfil:
          empadronamientoConAmbosProgenitores === undefined
            ? {}
            : { empadronamientoConAmbosProgenitores },
      }).documentos.find((d) => d.opciones[0]?.id === "autorizacion");

    expect(autorizacion(true)).toBeUndefined();
    expect(autorizacion(false)?.aplica).toBe("cumple");
    expect(autorizacion(false)?.nota).toBe(
      "Si se empadrona con un solo progenitor.",
    );
    expect(autorizacion()?.aplica).toBe("faltan_datos");
    expect(plan().preguntas).toContainEqual({
      campo: "empadronamientoConAmbosProgenitores",
      motivo: "ausente",
    });
  });

  it("avisa si el único paso que produce un documento no aplica", () => {
    const fuente = { titulo: "F", url: "https://example.org" };
    const revision = { estado: "revisada", revisadoEl: "2026-01-01" };
    const base = {
      titulo: "T",
      descripcion: "D",
      necesita: [],
      produce: [],
      plazo: { tipo: "sin_plazo" },
      fuentes: [fuente],
      revision,
      variantes: [
        {
          ambito: { nivel: "estatal" },
          organismo: "O",
          canales: [{ tipo: "presencial", descripcion: "D" }],
          fuentes: [fuente],
          revision,
        },
      ],
    };
    const itinerario = ItinerarioSchema.parse({
      id: "origen",
      titulo: "T",
      resumen: "R",
      fueraDeAlcance: [],
      documentos: [{ id: "x", nombre: "X", origen: "tramite" }],
      pasos: [
        {
          ...base,
          id: "a",
          dependeDe: [],
          produce: ["x"],
          aplicaSi: { campo: "familiaMonoparental", op: "eq", valor: true },
        },
        { ...base, id: "b", dependeDe: ["a"], necesita: [{ unoDe: ["x"] }] },
      ],
    });
    const sinOrigen = (familiaMonoparental: boolean) =>
      construirPlan(itinerario, {
        perfil: { familiaMonoparental },
        territorio: null,
      }).pasos[1]?.documentos[0]?.sinOrigen;

    expect(sinOrigen(true)).toBe(false);
    expect(sinOrigen(false)).toBe(true);
  });
});

describe("documentos por territorio", () => {
  const fuente = { titulo: "F", url: "https://example.org" };
  const revision = { estado: "revisada", revisadoEl: "2026-01-01" };
  const variante = {
    organismo: "O",
    canales: [{ tipo: "presencial", descripcion: "D" }],
    fuentes: [fuente],
    revision,
  };
  const itinerario = ItinerarioSchema.parse({
    id: "local",
    titulo: "T",
    resumen: "R",
    fueraDeAlcance: [],
    documentos: [
      { id: "general", nombre: "General", origen: "externo" },
      { id: "local", nombre: "Local", origen: "externo" },
    ],
    pasos: [
      {
        id: "a",
        titulo: "T",
        descripcion: "D",
        dependeDe: [],
        necesita: [{ unoDe: ["general"] }],
        documentosLocales: true,
        produce: [],
        plazo: { tipo: "sin_plazo" },
        fuentes: [fuente],
        revision,
        variantes: [
          { ...variante, ambito: { nivel: "estatal" } },
          {
            ...variante,
            ambito: { nivel: "municipio", municipio: "08096" },
            necesita: [
              {
                unoDe: ["local"],
                aplicaSi: {
                  campo: "familiaMonoparental",
                  op: "eq",
                  valor: true,
                },
              },
            ],
          },
        ],
      },
    ],
  });
  const paso = (territorio: EntradaPlan["territorio"]) => {
    const resultado = construirPlan(itinerario, { perfil: {}, territorio });
    return { ...resultado.pasos[0], preguntas: resultado.preguntas };
  };

  it("usa la lista verificada del municipio y sus preguntas", () => {
    const local = paso(GRANOLLERS_TERRITORIO);
    expect(local.documentos?.[0]?.opciones[0]?.id).toBe("local");
    expect(local.documentosOrientativos).toBe(false);
    expect(local.preguntas).toEqual([
      { campo: "familiaMonoparental", motivo: "ausente" },
    ]);
  });

  it("en otro municipio la lista general es solo orientativa", () => {
    const otro = paso({ comunidad: "13", provincia: "28", municipio: "28079" });
    expect(otro.documentos?.[0]?.opciones[0]?.id).toBe("general");
    expect(otro.documentosOrientativos).toBe(true);
    expect(otro.preguntas).toEqual([]);
  });

  it("un paso sin documentos locales nunca es orientativo", () => {
    expect(pasoPlan("registro-civil").documentosOrientativos).toBe(false);
  });

  it("rechaza un documento desconocido en una variante", () => {
    const entrada = structuredClone(itinerario);
    const local = entrada.pasos[0]?.variantes[1];
    if (local) local.necesita = [{ unoDe: ["fantasma"] }];
    expect(ItinerarioSchema.safeParse(entrada).success).toBe(false);
  });
});

describe("territorio", () => {
  const padron = pasoItinerario("padron");
  const organismo = (territorio: Parameters<typeof resolverVariante>[1]) =>
    resolverVariante(padron, territorio)?.organismo;

  it("elige la variante más local", () => {
    expect(organismo(GRANOLLERS_TERRITORIO)).toBe("Ajuntament de Granollers");
  });

  it("otro municipio de la comunidad usa la variante autonómica", () => {
    expect(
      organismo({ comunidad: "09", provincia: "08", municipio: "08019" }),
    ).toBe("Ajuntament");
  });

  it("fuera de las zonas cubiertas, y sin territorio, usa el respaldo estatal", () => {
    expect(
      organismo({ comunidad: "13", provincia: "28", municipio: "28079" }),
    ).toBe("tu ayuntamiento");
    expect(organismo(null)).toBe("tu ayuntamiento");
  });

  it("nunca muestra un borrador, aunque sea el más local", () => {
    expect(organismo({ comunidad: "09", provincia: "17" })).toBe("Ajuntament");
  });

  it("devuelve null si nada revisado cubre el territorio", () => {
    const soloBorradores = {
      ...padron,
      variantes: padron.variantes.map((v) => ({
        ...v,
        revision: { estado: "borrador" as const },
      })),
    };
    expect(resolverVariante(soloBorradores, GRANOLLERS_TERRITORIO)).toBeNull();
  });

  it("el plan incorpora la variante resuelta", () => {
    const p = pasoPlan("padron", { territorio: GRANOLLERS_TERRITORIO });
    expect(p.variante?.organismo).toBe("Ajuntament de Granollers");
  });
});
