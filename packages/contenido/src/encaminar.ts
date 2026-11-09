import { normalizarTexto } from "@tramites/core";

export type Encaminamiento =
  | { tipo: "itinerario"; id: "nacimiento"; titulo: string; ruta: string }
  | { tipo: "fuera_de_alcance"; motivo: string }
  | { tipo: "desconocido" };

const NO_CUBIERTOS: readonly (readonly [RegExp, string])[] = [
  [
    /\b(adopcion|adoptar|adoptad[oa]|adoptamos|acogida|acogimiento|acoger)\b/,
    "La adopción y el acogimiento tienen trámites propios que aún no cubrimos. Consulta a la Seguridad Social y a los servicios sociales de tu comunidad.",
  ],
  [
    /\b(gemel[oa]s|melliz[oa]s|trilliz[oa]s|parto multiple)\b/,
    "Un parto múltiple añade semanas de permiso y prestaciones que aún no cubrimos. Consulta a la Seguridad Social.",
  ],
];

const NACIMIENTO =
  /\b(beb[ea]s?|nacimiento|nacid[oa]|nacio|nacer|parto|paternidad|maternidad|(ser|sido|soy) (padre|madre|papa|mama)|(tenido|tuve|tener) (un|una) (hij[oa]|nin[oa]))\b/;

/**
 * Interpreta en el dispositivo lo que escribe la persona. Solo propone: la
 * interfaz siempre pide confirmación antes de llevarla a una guía.
 */
export function encaminar(texto: string): Encaminamiento {
  const normalizado = normalizarTexto(texto);
  for (const [patron, motivo] of NO_CUBIERTOS) {
    if (patron.test(normalizado)) return { tipo: "fuera_de_alcance", motivo };
  }
  if (NACIMIENTO.test(normalizado)) {
    return {
      tipo: "itinerario",
      id: "nacimiento",
      titulo: "He tenido un bebé",
      ruta: "/nacimiento",
    };
  }
  return { tipo: "desconocido" };
}
