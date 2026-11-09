import {
  construirPlan,
  estaPublicable,
  evaluarPlazo,
  ItinerarioSchema,
  territorioDesdeMunicipio,
  type EntradaPlan,
  type Itinerario,
} from "@tramites/core";
import { describe, expect, it } from "vitest";
import { nacimiento } from "./nacimiento";

const revisada = { estado: "revisada", revisadoEl: "2026-11-02" } as const;

/** Simula la aprobación humana para comprobar el flujo que verá el usuario. */
const aprobado: Itinerario = {
  ...nacimiento,
  pasos: nacimiento.pasos.map((paso) => ({
    ...paso,
    revision: revisada,
    variantes: paso.variantes.map((v) => ({ ...v, revision: revisada })),
  })),
};

const GRANOLLERS = territorioDesdeMunicipio("08096");
const MADRID = territorioDesdeMunicipio("28079");

const plan = (entrada: Partial<EntradaPlan> = {}) =>
  construirPlan(aprobado, { perfil: {}, territorio: GRANOLLERS, ...entrada });

const paso = (id: string, entrada: Partial<EntradaPlan> = {}) => {
  const encontrado = plan(entrada).pasos.find((p) => p.paso.id === id);
  if (!encontrado) throw new Error(`paso no encontrado: ${id}`);
  return encontrado;
};

const asalariado = {
  situacionLaboral: "asalariado",
  inscripcionDesdeHospital: false,
  empadronamientoConAmbosProgenitores: true,
} as const;

describe("contenido de nacimiento", () => {
  it("cumple el esquema y no se publica hasta revisarlo", () => {
    expect(ItinerarioSchema.safeParse(nacimiento).success).toBe(true);
    expect(estaPublicable(nacimiento)).toBe(false);
    expect(estaPublicable(aprobado)).toBe(true);
  });

  it("en borrador no muestra ningún dato sin revisar", () => {
    const { pasos } = construirPlan(nacimiento, {
      perfil: asalariado,
      territorio: GRANOLLERS,
    });
    expect(pasos.every((p) => p.variante === null)).toBe(true);
  });

  it("sin datos pregunta en vez de suponer", () => {
    expect(plan().preguntas.map((p) => p.campo)).toEqual([
      "inscripcionDesdeHospital",
      "empadronamientoConAmbosProgenitores",
      "situacionLaboral",
    ]);
  });

  it("sigue el orden del trámite para un asalariado", () => {
    expect(plan({ perfil: asalariado }).preguntas).toEqual([]);
    const estado = (id: string, pasosCompletados: string[] = []) =>
      paso(id, { perfil: asalariado, pasosCompletados }).estado;

    expect(estado("inscripcion-hospital")).toBe("no_aplica");
    expect(estado("inscripcion-registro")).toBe("disponible");
    expect(estado("empadronamiento")).toBe("bloqueado");
    expect(estado("empadronamiento", ["inscripcion-registro"])).toBe(
      "disponible",
    );
    expect(estado("alta-beneficiario", ["inscripcion-registro"])).toBe(
      "disponible",
    );
    expect(estado("solicitar-baja", ["inscripcion-registro"])).toBe(
      "disponible",
    );
    expect(
      estado("tarjeta-sanitaria", ["inscripcion-registro", "empadronamiento"]),
    ).toBe("bloqueado");
    expect(
      estado("tarjeta-sanitaria", [
        "inscripcion-registro",
        "empadronamiento",
        "alta-beneficiario",
      ]),
    ).toBe("disponible");
    expect(
      estado("solicitar-intervalo", ["inscripcion-registro", "solicitar-baja"]),
    ).toBe("bloqueado");
    expect(
      estado("solicitar-intervalo", [
        "inscripcion-registro",
        "solicitar-baja",
        "avisar-empresa-intervalo",
      ]),
    ).toBe("disponible");
  });

  it("un autónomo no ve empresa ni certificado, pero sí pide los intervalos", () => {
    const perfil = { ...asalariado, situacionLaboral: "autonomo" } as const;
    const completados = ["inscripcion-registro", "solicitar-baja"];
    expect(paso("avisar-empresa-intervalo", { perfil }).estado).toBe(
      "no_aplica",
    );
    expect(
      paso("solicitar-intervalo", { perfil, pasosCompletados: completados })
        .estado,
    ).toBe("disponible");
    const documentos = paso("solicitar-baja", { perfil }).documentos.flatMap(
      (d) => d.opciones.map((o) => o.id),
    );
    expect(documentos).not.toContain("certificado-empresa");
  });

  it("otras situaciones laborales no reciben la baja como si les correspondiera", () => {
    const perfil = { ...asalariado, situacionLaboral: "desempleado" } as const;
    expect(paso("solicitar-baja", { perfil }).estado).toBe("no_aplica");
    expect(paso("solicitar-intervalo", { perfil }).estado).toBe("no_aplica");
    expect(nacimiento.fueraDeAlcance.join(" ")).toContain("desempleo");
  });

  it("ningún documento se queda sin origen en ninguna rama", () => {
    for (const inscripcionDesdeHospital of [true, false]) {
      for (const situacionLaboral of [
        "asalariado",
        "autonomo",
        "jubilado",
      ] as const) {
        const { pasos } = plan({
          perfil: {
            inscripcionDesdeHospital,
            situacionLaboral,
            empadronamientoConAmbosProgenitores: false,
          },
        });
        expect(
          pasos.flatMap((p) => p.documentos).filter((d) => d.sinOrigen),
        ).toEqual([]);
      }
    }
  });

  it("en Granollers usa las oficinas locales", () => {
    const perfil = asalariado;
    expect(paso("empadronamiento", { perfil }).variante?.organismo).toBe(
      "Ajuntament de Granollers",
    );
    expect(paso("inscripcion-registro", { perfil }).variante?.organismo).toBe(
      "Registre Civil de Granollers",
    );
    expect(paso("tarjeta-sanitaria", { perfil }).variante?.organismo).toBe(
      "CatSalut",
    );
  });

  it("fuera de Granollers los documentos del padrón son orientativos y no piden la autorización", () => {
    const territorio = territorioDesdeMunicipio("08101");
    const padron = paso("empadronamiento", { territorio });
    expect(padron.documentosOrientativos).toBe(true);
    expect(
      padron.documentos.flatMap((d) => d.opciones.map((o) => o.id)),
    ).not.toContain("autorizacion-otro-progenitor");
    expect(plan({ territorio }).preguntas.map((p) => p.campo)).not.toContain(
      "empadronamientoConAmbosProgenitores",
    );
    expect(paso("empadronamiento").documentosOrientativos).toBe(false);
    expect(
      paso("tarjeta-sanitaria", { territorio }).documentosOrientativos,
    ).toBe(false);
    expect(
      paso("tarjeta-sanitaria", { territorio: MADRID }).documentosOrientativos,
    ).toBe(true);
  });

  it("otro municipio de Cataluña no recibe datos de Granollers", () => {
    const territorio = territorioDesdeMunicipio("08019");
    const perfil = asalariado;
    expect(
      paso("empadronamiento", { perfil, territorio }).variante?.organismo,
    ).toBe("Tu ayuntamiento");
    expect(
      paso("inscripcion-registro", { perfil, territorio }).variante?.organismo,
    ).toBe("Registre Civil");
    expect(
      paso("tarjeta-sanitaria", { perfil, territorio }).variante?.organismo,
    ).toBe("CatSalut");
  });

  it("fuera de Cataluña deriva solo a organismos generales", () => {
    const perfil = asalariado;
    expect(
      paso("empadronamiento", { perfil, territorio: MADRID }).variante
        ?.organismo,
    ).toBe("Tu ayuntamiento");
    expect(
      paso("tarjeta-sanitaria", { perfil, territorio: MADRID }).variante
        ?.organismo,
    ).toBe("El servicio de salud de tu comunidad autónoma");
  });

  it("calcula las dos ventanas de un intervalo que empieza el 20 de marzo", () => {
    const plazoDe = (id: string) => {
      const encontrado = nacimiento.pasos.find((p) => p.id === id);
      if (!encontrado) throw new Error(id);
      return encontrado.plazo;
    };
    const eventos = { inicio_periodo: "2027-03-20" };

    expect(
      evaluarPlazo(plazoDe("avisar-empresa-intervalo"), eventos, "2027-03-05"),
    ).toEqual({
      estado: "abierto",
      hasta: "2027-03-05",
    });
    expect(
      evaluarPlazo(plazoDe("avisar-empresa-intervalo"), eventos, "2027-03-06")
        .estado,
    ).toBe("vencido");
    expect(
      evaluarPlazo(plazoDe("solicitar-intervalo"), eventos, "2027-03-04")
        .estado,
    ).toBe("pendiente");
    expect(
      evaluarPlazo(plazoDe("solicitar-intervalo"), eventos, "2027-03-05")
        .estado,
    ).toBe("abierto");
  });
});
