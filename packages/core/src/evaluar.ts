import type { Condicion, CondicionHoja } from "./condicion";
import type { CampoId, Perfil, Rango } from "./perfil";

export type EstadoEvaluacion = "cumple" | "no_cumple" | "faltan_datos";

export interface CampoFaltante {
  campo: CampoId;
  /** `ausente`: no hay dato. `impreciso`: hay un rango que no permite decidir. */
  motivo: "ausente" | "impreciso";
}

export interface DetalleHoja {
  condicion: CondicionHoja;
  estado: EstadoEvaluacion;
}

export interface ResultadoEvaluacion {
  estado: EstadoEvaluacion;
  /** Solo contiene campos que pueden cambiar el resultado. */
  faltantes: CampoFaltante[];
  /** Explicación de todas las condiciones simples evaluadas. */
  detalle: DetalleHoja[];
}

type Trivalente = boolean | null;

function compararRango(hoja: CondicionHoja, { min, max }: Rango): Trivalente {
  const decidir = (verdadero: boolean, falso: boolean): Trivalente =>
    verdadero ? true : falso ? false : null;
  const valor = hoja.valor as number;

  switch (hoja.op) {
    case "eq":
      return decidir(
        min === valor && max === valor,
        valor < min || valor > max,
      );
    case "neq":
      return decidir(
        valor < min || valor > max,
        min === valor && max === valor,
      );
    case "lt":
      return decidir(max < valor, min >= valor);
    case "lte":
      return decidir(max <= valor, min > valor);
    case "gt":
      return decidir(min > valor, max <= valor);
    case "gte":
      return decidir(min >= valor, max < valor);
    default: {
      const [desde, hasta] = hoja.valor as [number, number];
      return decidir(min >= desde && max <= hasta, max < desde || min > hasta);
    }
  }
}

function compararExacto(hoja: CondicionHoja, valor: string | boolean): boolean {
  switch (hoja.op) {
    case "eq":
      return valor === hoja.valor;
    case "neq":
      return valor !== hoja.valor;
    default:
      return (hoja.valor as readonly unknown[]).includes(valor);
  }
}

function evaluarHoja(hoja: CondicionHoja, perfil: Perfil): ResultadoEvaluacion {
  const dato = perfil[hoja.campo];

  const resultado = (
    estado: EstadoEvaluacion,
    motivo?: CampoFaltante["motivo"],
  ): ResultadoEvaluacion => ({
    estado,
    faltantes: motivo ? [{ campo: hoja.campo, motivo }] : [],
    detalle: [{ condicion: hoja, estado }],
  });

  if (dato === undefined) {
    return resultado("faltan_datos", "ausente");
  }

  const comparacion =
    typeof dato === "number"
      ? compararRango(hoja, { min: dato, max: dato })
      : typeof dato === "object"
        ? compararRango(hoja, dato)
        : compararExacto(hoja, dato);

  if (comparacion === null) {
    return resultado("faltan_datos", "impreciso");
  }
  return resultado(comparacion ? "cumple" : "no_cumple");
}

function unirFaltantes(resultados: ResultadoEvaluacion[]): CampoFaltante[] {
  const porCampo = new Map<CampoId, CampoFaltante>();
  for (const { faltantes } of resultados) {
    for (const faltante of faltantes) {
      if (!porCampo.has(faltante.campo)) {
        porCampo.set(faltante.campo, faltante);
      }
    }
  }
  return [...porCampo.values()];
}

function combinar(
  condiciones: Condicion[],
  perfil: Perfil,
  decisivo: "cumple" | "no_cumple",
): ResultadoEvaluacion {
  const resultados = condiciones.map((c) => evaluarCondicion(c, perfil));
  const detalle = resultados.flatMap((r) => r.detalle);

  // Un hijo decisivo fija el resultado: los datos que falten ya no lo cambian.
  if (resultados.some((r) => r.estado === decisivo)) {
    return { estado: decisivo, faltantes: [], detalle };
  }
  if (resultados.some((r) => r.estado === "faltan_datos")) {
    return {
      estado: "faltan_datos",
      faltantes: unirFaltantes(resultados),
      detalle,
    };
  }
  return {
    estado: decisivo === "cumple" ? "no_cumple" : "cumple",
    faltantes: [],
    detalle,
  };
}

/**
 * Evalúa una condición con lógica de tres valores. Solo devuelve `cumple` o
 * `no_cumple` si ningún dato ausente o impreciso podría cambiar el resultado.
 */
export function evaluarCondicion(
  condicion: Condicion,
  perfil: Perfil,
): ResultadoEvaluacion {
  if ("all" in condicion) {
    return combinar(condicion.all, perfil, "no_cumple");
  }
  if ("any" in condicion) {
    return combinar(condicion.any, perfil, "cumple");
  }
  if ("not" in condicion) {
    const interior = evaluarCondicion(condicion.not, perfil);
    if (interior.estado === "faltan_datos") {
      return interior;
    }
    return {
      ...interior,
      estado: interior.estado === "cumple" ? "no_cumple" : "cumple",
    };
  }
  return evaluarHoja(condicion, perfil);
}
