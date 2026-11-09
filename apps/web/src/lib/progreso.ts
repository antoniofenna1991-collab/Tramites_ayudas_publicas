import { useSyncExternalStore } from "react";
import { FechaSchema, PerfilSchema, type Perfil } from "@tramites/core";

/** Todo se guarda solo en este navegador: no sale de aquí ni llega a un servidor. */
export interface Progreso {
  /** Código INE del municipio y su nombre para mostrarlo. */
  municipio: string;
  municipioNombre: string;
  perfil: Perfil;
  completados: string[];
  inicioIntervalo: string;
  /** Preguntas que la persona ha preferido no responder. */
  saltadas: string[];
}

const CLAVE = "gps-burocratico:nacimiento:v1";
const VACIO: Progreso = {
  municipio: "",
  municipioNombre: "",
  perfil: {},
  completados: [],
  inicioIntervalo: "",
  saltadas: [],
};

let enMemoria: Progreso | null = null;
const oyentes = new Set<() => void>();

function interpretar(texto: string | null): Progreso {
  if (texto === null) return VACIO;
  try {
    const datos = JSON.parse(texto) as Partial<Progreso>;
    const perfil = PerfilSchema.safeParse(datos.perfil);
    const fecha = FechaSchema.safeParse(datos.inicioIntervalo);
    const municipioValido =
      typeof datos.municipio === "string" &&
      /^\d{5}$/.test(datos.municipio) &&
      typeof datos.municipioNombre === "string";
    return {
      municipio: municipioValido ? (datos.municipio as string) : "",
      municipioNombre: municipioValido ? (datos.municipioNombre as string) : "",
      perfil: perfil.success ? perfil.data : {},
      completados: Array.isArray(datos.completados)
        ? datos.completados.filter((id) => typeof id === "string")
        : [],
      inicioIntervalo: fecha.success ? fecha.data : "",
      saltadas: Array.isArray(datos.saltadas)
        ? datos.saltadas.filter((id) => typeof id === "string")
        : [],
    };
  } catch {
    return VACIO;
  }
}

function leer(): Progreso {
  if (enMemoria === null) {
    try {
      enMemoria = interpretar(window.localStorage.getItem(CLAVE));
    } catch {
      enMemoria = VACIO;
    }
  }
  return enMemoria;
}

function suscribir(oyente: () => void) {
  const alCambiarOtraPestana = () => {
    enMemoria = null;
    oyente();
  };
  oyentes.add(oyente);
  window.addEventListener("storage", alCambiarOtraPestana);
  return () => {
    oyentes.delete(oyente);
    window.removeEventListener("storage", alCambiarOtraPestana);
  };
}

function escribir(progreso: Progreso) {
  enMemoria = progreso;
  try {
    window.localStorage.setItem(CLAVE, JSON.stringify(progreso));
  } catch {
    // Sin almacenamiento, el progreso dura hasta recargar la página.
  }
  oyentes.forEach((oyente) => oyente());
}

export function actualizarProgreso(cambios: Partial<Progreso>) {
  escribir({ ...leer(), ...cambios });
}

export function borrarProgreso() {
  enMemoria = VACIO;
  try {
    window.localStorage.removeItem(CLAVE);
  } catch {
    // Nada que borrar.
  }
  oyentes.forEach((oyente) => oyente());
}

export function useProgreso(): Progreso {
  return useSyncExternalStore(suscribir, leer, () => VACIO);
}
