import { estaPublicable, type Itinerario } from "@tramites/core";
import { nacimiento } from "@tramites/contenido";

/** La vista previa muestra borradores para revisarlos; nunca se activa en producción por defecto. */
export const esVistaPrevia =
  process.env.NODE_ENV === "development" ||
  process.env.NEXT_PUBLIC_VISTA_PREVIA === "1";

function comoRevisado(itinerario: Itinerario): Itinerario {
  const revisada = { estado: "revisada", revisadoEl: "2000-01-01" } as const;
  return {
    ...itinerario,
    pasos: itinerario.pasos.map((paso) => ({
      ...paso,
      revision: revisada,
      variantes: paso.variantes.map((v) => ({ ...v, revision: revisada })),
    })),
  };
}

/** Devuelve el itinerario que se puede mostrar, o null si aún está en revisión. */
export function itinerarioVisible(itinerario: Itinerario): Itinerario | null {
  if (estaPublicable(itinerario)) return itinerario;
  return esVistaPrevia ? comoRevisado(itinerario) : null;
}

export { nacimiento };
