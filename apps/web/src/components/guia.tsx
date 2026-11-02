"use client";

import { useState } from "react";
import {
  construirPlan,
  evaluarPlazo,
  type CampoId,
  type Itinerario,
  type PasoPlan,
  type Perfil,
} from "@tramites/core";
import {
  actualizarProgreso,
  borrarProgreso,
  useProgreso,
} from "@/lib/progreso";
import {
  GRANOLLERS,
  PROVINCIAS,
  territorioDeUbicacion,
} from "@/lib/ubicaciones";

type Opcion = { etiqueta: string; valor: string | boolean };

const PREGUNTAS: {
  campo: CampoId;
  texto: string;
  opciones: Opcion[];
}[] = [
  {
    campo: "situacionLaboral",
    texto: "¿Cuál es tu situación laboral?",
    opciones: [
      { etiqueta: "Trabajo para una empresa", valor: "asalariado" },
      { etiqueta: "Soy autónomo/a", valor: "autonomo" },
      { etiqueta: "En desempleo", valor: "desempleado" },
      { etiqueta: "Estudio", valor: "estudiante" },
      { etiqueta: "Jubilado/a", valor: "jubilado" },
    ],
  },
  {
    campo: "inscripcionDesdeHospital",
    texto: "¿Hace el hospital la inscripción en el Registro Civil?",
    opciones: [
      { etiqueta: "Sí", valor: true },
      { etiqueta: "No", valor: false },
    ],
  },
  {
    campo: "empadronamientoConAmbosProgenitores",
    texto: "¿Se empadronará el bebé con ambos progenitores?",
    opciones: [
      { etiqueta: "Sí", valor: true },
      { etiqueta: "No, solo con uno", valor: false },
    ],
  },
];

const ESTADOS: Record<
  Exclude<PasoPlan["estado"], "no_aplica">,
  { texto: string; clase: string }
> = {
  disponible: { texto: "Puedes hacerlo ya", clase: "bg-sky-100 text-sky-900" },
  bloqueado: {
    texto: "Primero, los pasos anteriores",
    clase: "bg-slate-100 text-slate-700",
  },
  falta_informacion: {
    texto: "Depende de una respuesta",
    clase: "bg-amber-100 text-amber-900",
  },
  completado: { texto: "Hecho", clase: "bg-emerald-100 text-emerald-900" },
};

const CANALES = {
  presencial: "En persona",
  en_linea: "Por internet",
  telefono: "Por teléfono",
  correo: "Por correo",
} as const;

function fechaLegible(iso: string): string {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("es-ES", {
    timeZone: "UTC",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function hoyLocal(): string {
  return new Date().toLocaleDateString("en-CA");
}

function Ventana({
  paso,
  inicio,
  hoy,
}: {
  paso: PasoPlan["paso"];
  inicio: string;
  hoy: string;
}) {
  if (!inicio) return null;
  const ventana = evaluarPlazo(paso.plazo, { inicio_periodo: inicio }, hoy);
  if (ventana.estado === "sin_plazo" || ventana.estado === "sin_fecha") {
    return null;
  }
  const textos = {
    pendiente: `Podrás hacerlo desde el ${ventana.desde ? fechaLegible(ventana.desde) : ""}.`,
    abierto: ventana.hasta
      ? `Tienes hasta el ${fechaLegible(ventana.hasta)}.`
      : `Ya puedes hacerlo: se abrió el ${ventana.desde ? fechaLegible(ventana.desde) : ""}.`,
    vencido: `El plazo terminó el ${ventana.hasta ? fechaLegible(ventana.hasta) : ""}. Consulta qué opciones tienes.`,
  };
  return (
    <p
      className={`mt-2 rounded-lg p-2 text-sm font-medium ${ventana.estado === "vencido" ? "bg-red-100 text-red-900" : "bg-sky-50 text-sky-900"}`}
    >
      {textos[ventana.estado]}
    </p>
  );
}

function TarjetaPaso({
  item,
  numero,
  inicio,
  hoy,
  completado,
  alCambiar,
}: {
  item: PasoPlan;
  numero: number;
  inicio: string;
  hoy: string;
  completado: boolean;
  alCambiar: (hecho: boolean) => void;
}) {
  const { paso, estado, variante, documentos } = item;
  if (estado === "no_aplica") return null;
  const insignia = ESTADOS[estado];
  const fuentes = variante?.fuentes ?? paso.fuentes;

  return (
    <li
      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
      data-paso={paso.id}
      data-estado={estado}
    >
      <div className="flex items-start gap-3">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-900 text-sm font-bold text-white">
          {numero}
        </span>
        <div className="min-w-0">
          <h3 className="text-lg leading-snug font-semibold">{paso.titulo}</h3>
          <span
            className={`mt-1 inline-block rounded-full px-2 py-0.5 text-xs font-medium ${insignia.clase}`}
          >
            {insignia.texto}
          </span>
        </div>
      </div>

      <p className="mt-3 text-slate-700">{paso.descripcion}</p>

      {documentos.length > 0 && (
        <section className="mt-4">
          <h4 className="text-sm font-semibold">Qué necesitas</h4>
          <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-slate-700">
            {documentos.map((documento) => (
              <li key={documento.opciones.map((o) => o.id).join()}>
                {documento.opciones.map((o) => o.nombre).join(" o ")}
                {documento.aplica === "faltan_datos" && " (quizá lo necesites)"}
                {documento.nota && (
                  <span className="text-slate-500"> — {documento.nota}</span>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      {variante && (
        <section className="mt-4">
          <h4 className="text-sm font-semibold">Dónde: {variante.organismo}</h4>
          <ul className="mt-1 space-y-2 text-sm text-slate-700">
            {variante.canales.map((canal) => (
              <li key={`${canal.tipo}-${canal.descripcion}`}>
                <strong className="font-medium">
                  {CANALES[canal.tipo]}
                  {canal.requiereCita && " (con cita)"}:
                </strong>{" "}
                {canal.descripcion}
                {canal.direccion && (
                  <span className="block">{canal.direccion}</span>
                )}
                {canal.url && (
                  <a
                    className="block font-medium text-sky-800 underline"
                    href={canal.url}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Ir al trámite oficial
                  </a>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      {paso.plazo.tipo !== "sin_plazo" && (
        <section className="mt-4">
          <h4 className="text-sm font-semibold">Plazo</h4>
          <p className="text-sm text-slate-700">{paso.plazo.descripcion}</p>
          {paso.plazo.tipo === "relativo" && (
            <Ventana paso={paso} inicio={inicio} hoy={hoy} />
          )}
        </section>
      )}

      {paso.avisos && (
        <ul className="mt-4 space-y-1 rounded-lg bg-amber-50 p-3 text-sm text-amber-950">
          {paso.avisos.map((aviso) => (
            <li key={aviso}>{aviso}</li>
          ))}
        </ul>
      )}

      <p className="mt-4 text-xs text-slate-500">
        Fuente:{" "}
        {fuentes.map((fuente, i) => (
          <span key={fuente.url}>
            {i > 0 && " · "}
            <a
              className="underline"
              href={fuente.url}
              target="_blank"
              rel="noreferrer"
            >
              {fuente.titulo}
            </a>
          </span>
        ))}
      </p>

      <label className="mt-4 flex min-h-11 cursor-pointer items-center gap-3 rounded-lg bg-slate-50 px-3 font-medium has-disabled:cursor-not-allowed has-disabled:text-slate-400">
        <input
          type="checkbox"
          className="h-5 w-5 accent-emerald-700"
          checked={completado}
          disabled={!completado && estado !== "disponible"}
          onChange={(evento) => alCambiar(evento.target.checked)}
        />
        {paso.repetible ? "Hecho para este intervalo" : "Ya lo he hecho"}
      </label>
    </li>
  );
}

export function Guia({
  itinerario,
  vistaPrevia,
}: {
  itinerario: Itinerario;
  vistaPrevia: boolean;
}) {
  const progreso = useProgreso();
  const [hoy] = useState(hoyLocal);
  const territorio = territorioDeUbicacion(progreso.ubicacion);
  const plan = construirPlan(itinerario, {
    perfil: progreso.perfil,
    territorio,
    pasosCompletados: progreso.completados,
  });
  const visibles = plan.pasos.filter((p) => p.estado !== "no_aplica");
  const hechos = visibles.filter((p) => p.estado === "completado").length;
  const hayIntervalos = visibles.some((p) => p.paso.repetible);
  const pendientes = new Set(plan.preguntas.map((p) => p.campo));

  const responder = (campo: CampoId, valor: string | boolean | undefined) =>
    actualizarProgreso({
      perfil: { ...progreso.perfil, [campo]: valor } as Perfil,
    });

  return (
    <div className="space-y-6">
      {vistaPrevia && (
        <p
          role="status"
          className="rounded-xl border-2 border-amber-500 bg-amber-50 p-3 text-sm font-semibold text-amber-950"
        >
          Vista previa: este contenido está pendiente de revisión y no debe
          usarse como guía.
        </p>
      )}

      <section className="space-y-4 rounded-2xl bg-slate-50 p-4">
        <h2 className="text-xl font-bold">Cuéntanos tu caso</h2>
        <p className="text-sm text-slate-600">
          Puedes saltarte cualquier pregunta. Tus respuestas se quedan en este
          dispositivo.
        </p>

        <div>
          <label className="font-medium" htmlFor="ubicacion">
            ¿Dónde vives?
          </label>
          <select
            id="ubicacion"
            className="mt-1 min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3"
            value={progreso.ubicacion}
            onChange={(evento) =>
              actualizarProgreso({ ubicacion: evento.target.value })
            }
          >
            <option value="">Sin indicar</option>
            <option value={GRANOLLERS}>Granollers</option>
            {PROVINCIAS.map(([codigo, nombre]) => (
              <option key={codigo} value={codigo}>
                {nombre}
              </option>
            ))}
          </select>
          {progreso.ubicacion && progreso.ubicacion !== GRANOLLERS && (
            <p className="mt-1 text-sm text-slate-600">
              De momento solo detallamos las oficinas de Granollers. Para tu
              zona te indicamos a qué organismo acudir.
            </p>
          )}
        </div>

        {PREGUNTAS.map(({ campo, texto, opciones }) => {
          const respuesta = progreso.perfil[campo];
          return (
            <fieldset key={campo}>
              <legend className="font-medium">
                {texto}
                {pendientes.has(campo) && (
                  <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-900">
                    Afecta a tus pasos
                  </span>
                )}
              </legend>
              <div className="mt-1 flex flex-wrap gap-2">
                {opciones.map(({ etiqueta, valor }) => (
                  <label
                    key={etiqueta}
                    className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 has-checked:border-slate-900 has-checked:bg-slate-900 has-checked:text-white"
                  >
                    <input
                      type="radio"
                      className="sr-only"
                      name={campo}
                      checked={respuesta === valor}
                      onChange={() => responder(campo, valor)}
                    />
                    {etiqueta}
                  </label>
                ))}
                {respuesta !== undefined && (
                  <button
                    type="button"
                    className="min-h-11 px-2 text-sm text-slate-600 underline"
                    onClick={() => responder(campo, undefined)}
                  >
                    Quitar respuesta
                  </button>
                )}
              </div>
            </fieldset>
          );
        })}

        {hayIntervalos && (
          <div>
            <label className="font-medium" htmlFor="inicio-intervalo">
              Si vas a pedir un intervalo de baja, ¿cuándo empieza?
            </label>
            <input
              id="inicio-intervalo"
              type="date"
              className="mt-1 block min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3"
              value={progreso.inicioIntervalo}
              onChange={(evento) =>
                actualizarProgreso({ inicioIntervalo: evento.target.value })
              }
            />
          </div>
        )}
      </section>

      <section>
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="text-xl font-bold">Tus pasos</h2>
          <p className="text-sm text-slate-600" data-testid="avance">
            {hechos} de {visibles.length} hechos
          </p>
        </div>
        <ol className="mt-3 space-y-4">
          {visibles.map((item, i) => (
            <TarjetaPaso
              key={item.paso.id}
              item={item}
              numero={i + 1}
              inicio={progreso.inicioIntervalo}
              hoy={hoy}
              completado={item.estado === "completado"}
              alCambiar={(hecho) =>
                actualizarProgreso({
                  completados: hecho
                    ? [...progreso.completados, item.paso.id]
                    : progreso.completados.filter((id) => id !== item.paso.id),
                })
              }
            />
          ))}
        </ol>
      </section>

      <section className="rounded-2xl bg-slate-50 p-4 text-sm text-slate-700">
        <h2 className="font-semibold">Casos que esta guía no cubre</h2>
        <ul className="mt-1 list-disc space-y-1 pl-5">
          {itinerario.fueraDeAlcance.map((caso) => (
            <li key={caso}>{caso}</li>
          ))}
        </ul>
      </section>

      <button
        type="button"
        className="min-h-11 text-sm font-medium text-red-800 underline"
        onClick={borrarProgreso}
      >
        Borrar mis respuestas de este dispositivo
      </button>
    </div>
  );
}
