import { z } from "zod";

/** Provincia INE → comunidad autónoma INE. */
const COMUNIDAD_POR_PROVINCIA: Readonly<Record<string, string>> = {
  "01": "16", "02": "08", "03": "10", "04": "01", "05": "07", "06": "11",
  "07": "04", "08": "09", "09": "07", "10": "11", "11": "01", "12": "10",
  "13": "08", "14": "01", "15": "12", "16": "08", "17": "09", "18": "01",
  "19": "08", "20": "16", "21": "01", "22": "02", "23": "01", "24": "07",
  "25": "09", "26": "17", "27": "12", "28": "13", "29": "01", "30": "14",
  "31": "15", "32": "12", "33": "03", "34": "07", "35": "05", "36": "12",
  "37": "07", "38": "05", "39": "06", "40": "07", "41": "01", "42": "07",
  "43": "09", "44": "02", "45": "08", "46": "10", "47": "07", "48": "16",
  "49": "07", "50": "02", "51": "18", "52": "19",
}; // prettier-ignore

const COMUNIDADES = new Set(Object.values(COMUNIDAD_POR_PROVINCIA));

const comunidad = z
  .string()
  .refine((c) => COMUNIDADES.has(c), "código de comunidad desconocido");
const provincia = z
  .string()
  .refine(
    (p) => p in COMUNIDAD_POR_PROVINCIA,
    "código de provincia desconocido",
  );
const municipio = z
  .string()
  .regex(/^\d{5}$/, "el código de municipio debe tener 5 dígitos")
  .refine(
    (m) => m.slice(0, 2) in COMUNIDAD_POR_PROVINCIA,
    "el municipio pertenece a una provincia desconocida",
  );

export const AmbitoSchema = z.discriminatedUnion("nivel", [
  z.strictObject({ nivel: z.literal("estatal") }),
  z.strictObject({ nivel: z.literal("comunidad"), comunidad }),
  z.strictObject({ nivel: z.literal("provincia"), provincia }),
  z.strictObject({ nivel: z.literal("municipio"), municipio }),
]);

export type Ambito = z.infer<typeof AmbitoSchema>;

export const TerritorioSchema = z
  .strictObject({
    comunidad,
    provincia: provincia.optional(),
    municipio: municipio.optional(),
  })
  .superRefine((t, contexto) => {
    if (t.municipio !== undefined && t.provincia === undefined) {
      contexto.addIssue({
        code: "custom",
        message: "un municipio requiere su provincia",
      });
    }
    if (
      t.municipio !== undefined &&
      t.provincia !== undefined &&
      !t.municipio.startsWith(t.provincia)
    ) {
      contexto.addIssue({
        code: "custom",
        message: "el municipio no pertenece a la provincia",
      });
    }
    if (
      t.provincia !== undefined &&
      COMUNIDAD_POR_PROVINCIA[t.provincia] !== t.comunidad
    ) {
      contexto.addIssue({
        code: "custom",
        message: "la provincia no pertenece a la comunidad",
      });
    }
  });

export type Territorio = z.infer<typeof TerritorioSchema>;

/** Deriva el territorio completo de un código INE de municipio; null si no es válido. */
export function territorioDesdeMunicipio(codigo: string): Territorio | null {
  const validado = municipio.safeParse(codigo);
  if (!validado.success) {
    return null;
  }
  const codigoProvincia = codigo.slice(0, 2);
  return {
    comunidad: COMUNIDAD_POR_PROVINCIA[codigoProvincia] as string,
    provincia: codigoProvincia,
    municipio: codigo,
  };
}

/** Territorio a partir de un código de provincia; null si no existe. */
export function territorioDesdeProvincia(codigo: string): Territorio | null {
  const comunidadProvincia = COMUNIDAD_POR_PROVINCIA[codigo];
  return comunidadProvincia === undefined
    ? null
    : { comunidad: comunidadProvincia, provincia: codigo };
}

/**
 * Grado de especificidad con que un ámbito cubre un territorio: mayor cuanto más
 * local, y null si no lo cubre. Un territorio desconocido solo lo cubre el Estado.
 */
export function especificidad(
  ambito: Ambito,
  territorio: Territorio | null,
): number | null {
  switch (ambito.nivel) {
    case "estatal":
      return 0;
    case "comunidad":
      return territorio?.comunidad === ambito.comunidad ? 1 : null;
    case "provincia":
      return territorio?.provincia === ambito.provincia ? 2 : null;
    case "municipio":
      return territorio?.municipio === ambito.municipio ? 3 : null;
  }
}
