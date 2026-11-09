"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { encaminar, type Encaminamiento } from "@tramites/contenido";

const BOTON =
  "inline-flex min-h-12 items-center justify-center rounded-xl bg-slate-900 px-5 font-semibold text-white hover:bg-slate-700";
const BOTON_SECUNDARIO =
  "inline-flex min-h-12 items-center justify-center rounded-xl border border-slate-300 bg-white px-5 font-semibold hover:bg-slate-100";

export function Inicio({ nombre }: { nombre: string }) {
  const [texto, setTexto] = useState("");
  const [resultado, setResultado] = useState<Encaminamiento | null>(null);

  const enviar = (evento: FormEvent) => {
    evento.preventDefault();
    if (texto.trim()) setResultado(encaminar(texto));
  };
  const reiniciar = () => setResultado(null);

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-slate-50 px-4 py-10">
      <div className="w-full max-w-3xl">
        <p className="font-semibold text-slate-600">{nombre}</p>

        {resultado === null && (
          <form onSubmit={enviar}>
            <h1 className="mt-2 text-4xl font-bold tracking-tight sm:text-5xl">
              <label htmlFor="situacion">¿Qué te ha pasado?</label>
            </h1>
            <p className="mt-3 text-lg text-slate-600">
              Cuéntalo con tus palabras y te decimos qué hacer, en qué orden y
              dónde.
            </p>
            <textarea
              id="situacion"
              rows={3}
              autoFocus
              placeholder="Por ejemplo: acabo de tener un bebé"
              className="mt-6 w-full rounded-xl border border-slate-300 bg-white p-4 text-lg"
              value={texto}
              onChange={(evento) => setTexto(evento.target.value)}
            />
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <button type="submit" className={BOTON} disabled={!texto.trim()}>
                Continuar
              </button>
              <p className="text-sm text-slate-500">
                Lo que escribes no sale de este dispositivo.
              </p>
            </div>
            <p className="mt-8 text-sm font-medium text-slate-600">
              O elige directamente:
            </p>
            <Link href="/nacimiento" className={`mt-2 ${BOTON_SECUNDARIO}`}>
              He tenido un bebé
            </Link>
          </form>
        )}

        {resultado?.tipo === "itinerario" && (
          <section>
            <h1 className="mt-2 text-3xl font-bold sm:text-4xl">
              Creemos que hablas de esto:
            </h1>
            <p className="mt-4 text-2xl text-slate-800">{resultado.titulo}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href={resultado.ruta} className={BOTON}>
                Sí, es esto
              </Link>
              <button
                type="button"
                className={BOTON_SECUNDARIO}
                onClick={() => setResultado({ tipo: "desconocido" })}
              >
                No, es otra cosa
              </button>
            </div>
          </section>
        )}

        {resultado?.tipo === "fuera_de_alcance" && (
          <section>
            <h1 className="mt-2 text-3xl font-bold sm:text-4xl">
              Aún no podemos guiarte en esto
            </h1>
            <p className="mt-4 text-lg text-slate-700">{resultado.motivo}</p>
            <button
              type="button"
              className={`mt-6 ${BOTON_SECUNDARIO}`}
              onClick={reiniciar}
            >
              Contar otra cosa
            </button>
          </section>
        )}

        {resultado?.tipo === "desconocido" && (
          <section>
            <h1 className="mt-2 text-3xl font-bold sm:text-4xl">
              Todavía no tenemos una guía para esto
            </h1>
            <p className="mt-4 text-lg text-slate-700">
              De momento solo cubrimos los trámites tras un nacimiento. Puedes
              buscar tu trámite en el Punto de Acceso General de la
              Administración.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a
                className={BOTON}
                href="https://administracion.gob.es"
                target="_blank"
                rel="noreferrer"
              >
                Ir a administracion.gob.es
              </a>
              <button
                type="button"
                className={BOTON_SECUNDARIO}
                onClick={reiniciar}
              >
                Contar otra cosa
              </button>
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
