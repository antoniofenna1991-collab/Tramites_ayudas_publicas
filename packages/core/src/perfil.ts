import { z } from "zod";

export const SITUACIONES_LABORALES = [
  "asalariado",
  "autonomo",
  "desempleado",
  "estudiante",
  "jubilado",
] as const;

/** Catálogo de datos que una condición puede consultar. */
export const CAMPOS = {
  situacionLaboral: { tipo: "enum", valores: SITUACIONES_LABORALES },
  familiaMonoparental: { tipo: "booleano" },
  nacimientoEnHospitalPublico: { tipo: "booleano" },
  inscripcionDesdeHospital: { tipo: "booleano" },
  empadronamientoConAmbosProgenitores: { tipo: "booleano" },
  edadMenorMeses: { tipo: "numero" },
} as const;

export type CampoId = keyof typeof CAMPOS;

export const CAMPO_IDS = Object.keys(CAMPOS) as [CampoId, ...CampoId[]];

export const RangoSchema = z
  .strictObject({ min: z.number(), max: z.number() })
  .refine((rango) => rango.min <= rango.max, {
    message: "min no puede ser mayor que max",
  });

export type Rango = z.infer<typeof RangoSchema>;

/**
 * Todos los campos son opcionales: una pregunta saltada equivale a un dato
 * ausente. Un campo numérico admite un rango cuando el dato exacto no se conoce.
 */
export const PerfilSchema = z.strictObject({
  situacionLaboral: z.enum(SITUACIONES_LABORALES).optional(),
  familiaMonoparental: z.boolean().optional(),
  nacimientoEnHospitalPublico: z.boolean().optional(),
  inscripcionDesdeHospital: z.boolean().optional(),
  empadronamientoConAmbosProgenitores: z.boolean().optional(),
  edadMenorMeses: z.union([z.number().min(0), RangoSchema]).optional(),
});

export type Perfil = z.infer<typeof PerfilSchema>;
