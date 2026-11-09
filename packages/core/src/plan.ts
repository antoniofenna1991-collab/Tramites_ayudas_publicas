import {
  evaluarCondicion,
  type CampoFaltante,
  type EstadoEvaluacion,
} from "./evaluar";
import {
  ordenarPasos,
  type Documento,
  type Itinerario,
  type Paso,
  type Variante,
} from "./itinerario";
import type { CampoId, Perfil } from "./perfil";
import { especificidad, type Territorio } from "./territorio";

export type EstadoPaso =
  "no_aplica" | "falta_informacion" | "completado" | "disponible" | "bloqueado";

export interface DocumentoPlan {
  /** Basta con uno de estos documentos. */
  opciones: Documento[];
  /** `cumple`: hace falta. `faltan_datos`: depende de una respuesta pendiente. */
  aplica: Exclude<EstadoEvaluacion, "no_cumple">;
  /** Ningún paso aplicable lo produce y no es externo: indica un error de contenido. */
  sinOrigen: boolean;
  nota?: string;
}

export interface PasoPlan {
  paso: Paso;
  estado: EstadoPaso;
  /** Variante revisada más local; null si no hay ninguna que mostrar. */
  variante: Variante | null;
  documentos: DocumentoPlan[];
  /** Los documentos no están verificados para este territorio: confirmarlos con el organismo. */
  documentosOrientativos: boolean;
  faltantes: CampoFaltante[];
}

export interface Plan {
  itinerarioId: string;
  pasos: PasoPlan[];
  /** Datos que hay que preguntar, sin repetir, en orden de aparición. */
  preguntas: CampoFaltante[];
}

export interface EntradaPlan {
  perfil: Perfil;
  territorio: Territorio | null;
  pasosCompletados?: readonly string[];
}

/** Elige la variante revisada más local que cubre el territorio. */
export function resolverVariante(
  paso: Paso,
  territorio: Territorio | null,
): Variante | null {
  let mejor: Variante | null = null;
  let mejorNivel = -1;
  for (const variante of paso.variantes) {
    const nivel = especificidad(variante.ambito, territorio);
    if (
      variante.revision.estado === "revisada" &&
      nivel !== null &&
      nivel > mejorNivel
    ) {
      mejor = variante;
      mejorNivel = nivel;
    }
  }
  return mejor;
}

/** Calcula qué pasos aplican, en qué orden y con qué documentos. */
export function construirPlan(
  itinerario: Itinerario,
  { perfil, territorio, pasosCompletados = [] }: EntradaPlan,
): Plan {
  // ItinerarioSchema garantiza que no hay ciclos.
  const orden = ordenarPasos(itinerario.pasos) as Paso[];
  const completados = new Set(pasosCompletados);
  const documentoPorId = new Map(itinerario.documentos.map((d) => [d.id, d]));
  const estados = new Map<string, EstadoPaso>();
  /** Un paso libera a los siguientes si está hecho, o si no aplica y lo previo está hecho. */
  const libera = new Map<string, boolean>();
  const preguntas = new Map<CampoId, CampoFaltante>();

  const pasos = orden.map((paso): PasoPlan => {
    const aplicacion = paso.aplicaSi
      ? evaluarCondicion(paso.aplicaSi, perfil)
      : { estado: "cumple" as const, faltantes: [] };
    const previosListos = paso.dependeDe.every((d) => libera.get(d));

    const estado: EstadoPaso =
      aplicacion.estado === "no_cumple"
        ? "no_aplica"
        : completados.has(paso.id)
          ? "completado"
          : aplicacion.estado === "faltan_datos"
            ? "falta_informacion"
            : previosListos
              ? "disponible"
              : "bloqueado";

    estados.set(paso.id, estado);
    libera.set(
      paso.id,
      estado === "completado" || (estado === "no_aplica" && previosListos),
    );

    if (estado === "no_aplica") {
      return {
        paso,
        estado,
        variante: null,
        documentos: [],
        documentosOrientativos: false,
        faltantes: [],
      };
    }

    const faltantes = [...aplicacion.faltantes];
    const documentos: DocumentoPlan[] = [];
    const variante = resolverVariante(paso, territorio);

    for (const requisito of variante?.necesita ?? paso.necesita) {
      const condicion = requisito.aplicaSi
        ? evaluarCondicion(requisito.aplicaSi, perfil)
        : { estado: "cumple" as const, faltantes: [] };
      if (condicion.estado === "no_cumple") {
        continue;
      }
      faltantes.push(...condicion.faltantes);

      const opciones = requisito.unoDe.map(
        (id) => documentoPorId.get(id) as Documento,
      );
      const sinOrigen = !opciones.some(
        (documento) =>
          documento.origen === "externo" ||
          orden.some(
            (otro) =>
              otro.produce.includes(documento.id) &&
              estados.has(otro.id) &&
              estados.get(otro.id) !== "no_aplica",
          ),
      );

      documentos.push({
        opciones,
        aplica: condicion.estado,
        sinOrigen,
        ...(requisito.nota !== undefined && { nota: requisito.nota }),
      });
    }

    if (estado !== "completado") {
      for (const faltante of faltantes) {
        if (!preguntas.has(faltante.campo)) {
          preguntas.set(faltante.campo, faltante);
        }
      }
    }

    return {
      paso,
      estado,
      variante,
      documentos,
      documentosOrientativos:
        paso.documentosLocales === true && variante?.necesita === undefined,
      faltantes,
    };
  });

  return {
    itinerarioId: itinerario.id,
    pasos,
    preguntas: [...preguntas.values()],
  };
}
