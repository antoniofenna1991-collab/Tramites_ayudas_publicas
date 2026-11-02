import { z } from "zod";
import { CAMPOS, CAMPO_IDS, type CampoId } from "./perfil";

export type CondicionHoja =
  | { campo: CampoId; op: "eq" | "neq"; valor: string | number | boolean }
  | { campo: CampoId; op: "in"; valor: string[] }
  | { campo: CampoId; op: "lt" | "lte" | "gt" | "gte"; valor: number }
  | { campo: CampoId; op: "between"; valor: [number, number] };

export type Condicion =
  | CondicionHoja
  | { all: Condicion[] }
  | { any: Condicion[] }
  | { not: Condicion };

const campo = z.enum(CAMPO_IDS);

/** Motivo por el que una hoja no encaja con el tipo de su campo; null si es válida. */
function errorDeHoja(hoja: CondicionHoja): string | null {
  const definicion = CAMPOS[hoja.campo];
  if (hoja.op === "between" && hoja.valor[0] > hoja.valor[1]) {
    return "between requiere [min, max] con min <= max";
  }
  switch (hoja.op) {
    case "eq":
    case "neq":
      if (definicion.tipo === "enum") {
        return (definicion.valores as readonly unknown[]).includes(hoja.valor)
          ? null
          : `valor no permitido para ${hoja.campo}`;
      }
      if (definicion.tipo === "booleano") {
        return typeof hoja.valor === "boolean"
          ? null
          : `${hoja.campo} requiere un booleano`;
      }
      return typeof hoja.valor === "number"
        ? null
        : `${hoja.campo} requiere un número`;
    case "in":
      if (definicion.tipo !== "enum") {
        return `"in" solo se admite en campos enum, no en ${hoja.campo}`;
      }
      return hoja.valor.every((valor) =>
        (definicion.valores as readonly string[]).includes(valor),
      )
        ? null
        : `valor no permitido para ${hoja.campo}`;
    case "between":
    case "lt":
    case "lte":
    case "gt":
    case "gte":
      return definicion.tipo === "numero"
        ? null
        : `"${hoja.op}" solo se admite en campos numéricos, no en ${hoja.campo}`;
  }
}

const HojaSchema: z.ZodType<CondicionHoja> = z
  .discriminatedUnion("op", [
    z.strictObject({
      campo,
      op: z.enum(["eq", "neq"]),
      valor: z.union([z.string(), z.number(), z.boolean()]),
    }),
    z.strictObject({
      campo,
      op: z.literal("in"),
      valor: z.array(z.string()).min(1),
    }),
    z.strictObject({
      campo,
      op: z.enum(["lt", "lte", "gt", "gte"]),
      valor: z.number(),
    }),
    z.strictObject({
      campo,
      op: z.literal("between"),
      valor: z.tuple([z.number(), z.number()]),
    }),
  ])
  .superRefine((hoja, contexto) => {
    const error = errorDeHoja(hoja);
    if (error !== null) {
      contexto.addIssue({ code: "custom", message: error });
    }
  });

export const CondicionSchema: z.ZodType<Condicion> = z.lazy(() =>
  z.union([
    HojaSchema,
    z.strictObject({ all: z.array(CondicionSchema).min(1) }),
    z.strictObject({ any: z.array(CondicionSchema).min(1) }),
    z.strictObject({ not: CondicionSchema }),
  ]),
);
