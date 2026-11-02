"use client";

import { useState } from "react";
import {
  buscarMunicipios,
  nombreCompleto,
  type Municipio,
} from "@/lib/ubicaciones";

export function BuscadorMunicipio({
  seleccionado,
  alElegir,
}: {
  seleccionado: string;
  alElegir: (codigo: string, nombre: string) => void;
}) {
  const [municipios, setMunicipios] = useState<readonly Municipio[] | null>(
    null,
  );
  const [error, setError] = useState(false);
  const [texto, setTexto] = useState("");
  const [cambiando, setCambiando] = useState(false);

  // La lista completa pesa unos 200 KB: solo se descarga si se va a buscar.
  const cargar = async () => {
    if (municipios !== null) return;
    setError(false);
    try {
      const respuesta = await fetch("/municipios.json");
      if (!respuesta.ok) throw new Error(String(respuesta.status));
      setMunicipios((await respuesta.json()) as Municipio[]);
    } catch {
      setError(true);
    }
  };

  if (seleccionado && !cambiando) {
    return (
      <div className="mt-1 flex min-h-11 flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2">
        <span className="font-medium" data-testid="municipio-elegido">
          {seleccionado}
        </span>
        <button
          type="button"
          className="min-h-8 text-sm text-slate-600 underline"
          onClick={() => {
            setTexto("");
            setCambiando(true);
          }}
        >
          Cambiar
        </button>
      </div>
    );
  }

  const resultados = municipios ? buscarMunicipios(municipios, texto) : [];
  const sinResultados =
    municipios !== null && texto.trim().length >= 2 && resultados.length === 0;

  return (
    <div>
      <input
        id="municipio"
        type="search"
        autoComplete="off"
        placeholder="Escribe tu municipio"
        className="mt-1 min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3"
        value={texto}
        onFocus={cargar}
        onChange={(evento) => setTexto(evento.target.value)}
      />
      {error && (
        <p className="mt-1 text-sm text-red-800" role="alert">
          No hemos podido cargar los municipios.{" "}
          <button type="button" className="underline" onClick={cargar}>
            Reintentar
          </button>
        </p>
      )}
      {sinResultados && (
        <p className="mt-1 text-sm text-slate-600">
          No encontramos ese municipio. Prueba con su nombre oficial.
        </p>
      )}
      {resultados.length > 0 && (
        <ul className="mt-1 divide-y divide-slate-200 rounded-lg border border-slate-300 bg-white">
          {resultados.map((municipio) => (
            <li key={municipio[0]}>
              <button
                type="button"
                className="min-h-11 w-full px-3 py-2 text-left hover:bg-slate-100"
                onClick={() => {
                  alElegir(municipio[0], nombreCompleto(municipio));
                  setCambiando(false);
                }}
              >
                {nombreCompleto(municipio)}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
