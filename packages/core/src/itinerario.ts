import { z } from "zod";
import { CondicionSchema } from "./condicion";
import { diasEntre, FechaSchema, PlazoSchema } from "./plazo";
import { AmbitoSchema } from "./territorio";

const IdSchema = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "id no válido");
const UrlOficialSchema = z.url({ protocol: /^https$/ });

export const FuenteSchema = z.strictObject({
  titulo: z.string().min(1),
  url: UrlOficialSchema,
});

export const RevisionSchema = z.discriminatedUnion("estado", [
  z.strictObject({ estado: z.literal("borrador") }),
  z.strictObject({ estado: z.literal("revisada"), revisadoEl: FechaSchema }),
]);

export const CanalSchema = z.strictObject({
  tipo: z.enum(["presencial", "en_linea", "telefono", "correo"]),
  descripcion: z.string().min(1),
  url: UrlOficialSchema.optional(),
  direccion: z.string().min(1).optional(),
  requiereCita: z.boolean().optional(),
});

export const DocumentoSchema = z.strictObject({
  id: IdSchema,
  nombre: z.string().min(1),
  descripcion: z.string().min(1).optional(),
  /** `externo`: el usuario ya lo tiene o lo aporta. `tramite`: lo produce un paso. */
  origen: z.enum(["externo", "tramite"]),
});

export const RequisitoDocumentalSchema = z.strictObject({
  /** Basta con uno de estos documentos. */
  unoDe: z.array(IdSchema).min(1),
  aplicaSi: CondicionSchema.optional(),
  nota: z.string().min(1).optional(),
});

/** Dónde y cómo se hace un paso en un ámbito territorial. */
export const VarianteSchema = z.strictObject({
  ambito: AmbitoSchema,
  organismo: z.string().min(1),
  canales: z.array(CanalSchema).min(1),
  /** Documentos verificados para este ámbito; sustituyen a los generales del paso. */
  necesita: z.array(RequisitoDocumentalSchema).optional(),
  notas: z.array(z.string().min(1)).optional(),
  fuentes: z.array(FuenteSchema).min(1),
  revision: RevisionSchema,
});

export const PasoSchema = z.strictObject({
  id: IdSchema,
  titulo: z.string().min(1),
  descripcion: z.string().min(1),
  aplicaSi: CondicionSchema.optional(),
  dependeDe: z.array(IdSchema),
  necesita: z.array(RequisitoDocumentalSchema),
  /**
   * Cada territorio fija sus documentos: sin una lista verificada para el ámbito
   * del usuario, `necesita` solo se presenta como orientación.
   */
  documentosLocales: z.boolean().optional(),
  produce: z.array(IdSchema),
  plazo: PlazoSchema,
  /** El paso se repite, por ejemplo una vez por cada intervalo de baja. */
  repetible: z.boolean().optional(),
  avisos: z.array(z.string().min(1)).optional(),
  fuentes: z.array(FuenteSchema).min(1),
  revision: RevisionSchema,
  variantes: z.array(VarianteSchema).min(1),
});

type PasoEntrada = z.infer<typeof PasoSchema>;

function duplicados(valores: string[]): string[] {
  return [...new Set(valores.filter((v, i) => valores.indexOf(v) !== i))];
}

/** Devuelve los pasos en orden de dependencias, estable respecto al original, o null si hay un ciclo. */
export function ordenarPasos<T extends Pick<PasoEntrada, "id" | "dependeDe">>(
  pasos: readonly T[],
): T[] | null {
  const ordenados: T[] = [];
  const hechos = new Set<string>();
  let pendientes = [...pasos];
  while (pendientes.length > 0) {
    const listos = pendientes.filter((p) =>
      p.dependeDe.every((d) => hechos.has(d)),
    );
    if (listos.length === 0) {
      return null;
    }
    // Se añade de uno en uno para respetar el orden original de los pasos.
    const siguiente = listos[0] as T;
    ordenados.push(siguiente);
    hechos.add(siguiente.id);
    pendientes = pendientes.filter((p) => p !== siguiente);
  }
  return ordenados;
}

function ancestros(
  id: string,
  porId: ReadonlyMap<string, PasoEntrada>,
  visitados = new Set<string>(),
): Set<string> {
  // Solo se llama tras comprobar que todas las dependencias existen.
  for (const dependencia of (porId.get(id) as PasoEntrada).dependeDe) {
    if (!visitados.has(dependencia)) {
      visitados.add(dependencia);
      ancestros(dependencia, porId, visitados);
    }
  }
  return visitados;
}

export const ItinerarioSchema = z
  .strictObject({
    id: IdSchema,
    titulo: z.string().min(1),
    resumen: z.string().min(1),
    /** Casos no cubiertos y a quién acudir en ellos. */
    fueraDeAlcance: z.array(z.string().min(1)),
    documentos: z.array(DocumentoSchema),
    pasos: z.array(PasoSchema).min(1),
  })
  .superRefine((itinerario, contexto) => {
    const problema = (message: string) =>
      contexto.addIssue({ code: "custom", message });

    const { pasos, documentos } = itinerario;
    const porId = new Map(pasos.map((p) => [p.id, p]));
    const documentoPorId = new Map(documentos.map((d) => [d.id, d]));

    for (const id of duplicados(pasos.map((p) => p.id))) {
      problema(`paso duplicado: ${id}`);
    }
    for (const id of duplicados(documentos.map((d) => d.id))) {
      problema(`documento duplicado: ${id}`);
    }

    for (const paso of pasos) {
      for (const dependencia of paso.dependeDe) {
        if (!porId.has(dependencia)) {
          problema(`${paso.id} depende de un paso inexistente: ${dependencia}`);
        }
      }

      const ambitos = paso.variantes.map((v) => JSON.stringify(v.ambito));
      if (duplicados(ambitos).length > 0) {
        problema(`${paso.id} tiene variantes con el mismo ámbito`);
      }
      if (!paso.variantes.some((v) => v.ambito.nivel === "estatal")) {
        problema(`${paso.id} necesita una variante estatal como respaldo`);
      }

      for (const id of paso.produce) {
        const documento = documentoPorId.get(id);
        if (documento === undefined) {
          problema(`${paso.id} produce un documento inexistente: ${id}`);
        } else if (documento.origen === "externo") {
          problema(`${paso.id} produce un documento externo: ${id}`);
        }
      }
    }

    if (ordenarPasos(pasos) === null) {
      // Con dependencias inexistentes también falla el orden; ese error ya se ha dado.
      if (pasos.every((p) => p.dependeDe.every((d) => porId.has(d)))) {
        problema("hay un ciclo entre los pasos");
      }
      return;
    }

    for (const paso of pasos) {
      const previos = ancestros(paso.id, porId);
      const requisitos = [
        ...paso.necesita,
        ...paso.variantes.flatMap((v) => v.necesita ?? []),
      ];
      for (const { unoDe } of requisitos) {
        for (const id of unoDe) {
          const documento = documentoPorId.get(id);
          if (documento === undefined) {
            problema(`${paso.id} necesita un documento inexistente: ${id}`);
          } else if (
            documento.origen === "tramite" &&
            ![...previos].some((p) => porId.get(p)?.produce.includes(id))
          ) {
            problema(
              `${paso.id} necesita ${id}, que no produce ningún paso previo`,
            );
          }
        }
      }
    }
  });

export type Itinerario = z.infer<typeof ItinerarioSchema>;
export type Paso = Itinerario["pasos"][number];
export type Variante = Paso["variantes"][number];
export type Documento = Itinerario["documentos"][number];

/** Solo se publica un itinerario con todos los pasos y sus respaldos estatales revisados. */
export function estaPublicable(itinerario: Itinerario): boolean {
  return itinerario.pasos.every(
    (paso) =>
      paso.revision.estado === "revisada" &&
      paso.variantes.some(
        (v) => v.ambito.nivel === "estatal" && v.revision.estado === "revisada",
      ),
  );
}

/** Lista qué contenido revisado lleva más de `maxDias` sin revisar. */
export function revisionesCaducadas(
  itinerario: Itinerario,
  hoy: string,
  maxDias: number,
): string[] {
  const caducada = (revision: Paso["revision"]) =>
    revision.estado === "revisada" &&
    diasEntre(revision.revisadoEl, hoy) > maxDias;

  return itinerario.pasos.flatMap((paso) => [
    ...(caducada(paso.revision) ? [paso.id] : []),
    ...paso.variantes
      .filter((v) => caducada(v.revision))
      .map((v) => `${paso.id}/${v.ambito.nivel}`),
  ]);
}
