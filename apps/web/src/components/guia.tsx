"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import {
  construirPlan,
  evaluarPlazo,
  territorioDesdeMunicipio,
  type CampoId,
  type Itinerario,
  type PasoPlan,
  type Perfil,
} from "@tramites/core";
import { BuscadorMunicipio } from "@/components/buscador-municipio";
import {
  actualizarProgreso,
  borrarProgreso,
  useProgreso,
  type Progreso,
} from "@/lib/progreso";

const PREGUNTAS: {
  campo: CampoId;
  texto: string;
  ayuda?: string;
  opciones: { etiqueta: string; valor: string | boolean }[];
}[] = [
  {
    campo: "situacionLaboral",
    texto: "¿Cuál es tu situación laboral?",
    ayuda: "Decide cómo se pide la baja y quién interviene.",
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
    ayuda: "Si aún no lo sabes, pregúntalo allí o salta esta pregunta.",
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

const MUNICIPIO = "municipio";

const ESTADOS: Record<
  Exclude<PasoPlan["estado"], "no_aplica">,
  { texto: string; clase: string }
> = {
  disponible: { texto: "Puedes hacerlo ya", clase: "bg-sky-100 text-sky-900" },
  bloqueado: {
    texto: "Primero, los pasos anteriores",
    clase: "bg-slate-200 text-slate-700",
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

function AvisoVistaPrevia() {
  return (
    <p
      role="status"
      className="bg-amber-100 px-4 py-2 text-center text-sm font-semibold text-amber-950"
    >
      Vista previa: contenido pendiente de revisión. No debe usarse como guía.
    </p>
  );
}

/** Preguntas ya contestadas o saltadas, en orden, para poder volver atrás. */
function respondidas(progreso: Progreso): string[] {
  const contestada = (id: string) =>
    progreso.saltadas.includes(id) ||
    (id === MUNICIPIO
      ? progreso.municipio !== ""
      : progreso.perfil[id as CampoId] !== undefined);
  return [MUNICIPIO, ...PREGUNTAS.map((p) => p.campo)].filter(contestada);
}

function Asistente({
  titulo,
  actual,
  progreso,
}: {
  titulo: string;
  actual: string;
  progreso: Progreso;
}) {
  const hechas = respondidas(progreso);
  const pregunta = PREGUNTAS.find((p) => p.campo === actual);

  const saltar = () =>
    actualizarProgreso({ saltadas: [...progreso.saltadas, actual] });
  const atras = () => {
    const ultima = hechas.at(-1);
    actualizarProgreso({
      saltadas: progreso.saltadas.filter((id) => id !== ultima),
      ...(ultima === MUNICIPIO
        ? { municipio: "", municipioNombre: "" }
        : {
            perfil: { ...progreso.perfil, [ultima as CampoId]: undefined },
          }),
    });
  };

  return (
    <main className="flex flex-1 flex-col items-center justify-center bg-slate-50 px-4 py-10">
      <div className="w-full max-w-3xl">
        <p className="font-semibold text-slate-600">
          <span>{titulo}</span> · Pregunta {hechas.length + 1}
        </p>

        {pregunta ? (
          <fieldset className="mt-3">
            <legend className="text-3xl font-bold tracking-tight sm:text-4xl">
              {pregunta.texto}
            </legend>
            {pregunta.ayuda && (
              <p className="mt-3 text-lg text-slate-600">{pregunta.ayuda}</p>
            )}
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {pregunta.opciones.map(({ etiqueta, valor }) => (
                <button
                  key={etiqueta}
                  type="button"
                  className="min-h-14 rounded-xl border border-slate-300 bg-white px-4 text-left text-lg font-medium hover:border-slate-900"
                  onClick={() =>
                    actualizarProgreso({
                      perfil: {
                        ...progreso.perfil,
                        [pregunta.campo]: valor,
                      } as Perfil,
                    })
                  }
                >
                  {etiqueta}
                </button>
              ))}
            </div>
          </fieldset>
        ) : (
          <div className="mt-3">
            <label
              className="text-3xl font-bold tracking-tight sm:text-4xl"
              htmlFor="municipio"
            >
              ¿En qué municipio vives?
            </label>
            <p className="mt-3 mb-5 text-lg text-slate-600">
              Las oficinas y algunos requisitos dependen de dónde vives.
            </p>
            <BuscadorMunicipio
              seleccionado=""
              alElegir={(municipio, municipioNombre) =>
                actualizarProgreso({ municipio, municipioNombre })
              }
            />
          </div>
        )}

        <div className="mt-6 flex flex-wrap items-center gap-5 text-slate-600">
          {hechas.length > 0 && (
            <button
              type="button"
              className="min-h-11 underline"
              onClick={atras}
            >
              Atrás
            </button>
          )}
          <button type="button" className="min-h-11 underline" onClick={saltar}>
            Saltar esta pregunta
          </button>
          <span className="text-sm">
            Tus respuestas se quedan en este dispositivo.
          </span>
        </div>
      </div>
    </main>
  );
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
      className={`mt-2 rounded-lg p-3 font-medium ${ventana.estado === "vencido" ? "bg-red-100 text-red-900" : "bg-sky-100 text-sky-900"}`}
    >
      {textos[ventana.estado]}
    </p>
  );
}

function DetallePaso({
  item,
  numero,
  progreso,
  hoy,
  alCambiar,
}: {
  item: PasoPlan;
  numero: number;
  progreso: Progreso;
  hoy: string;
  alCambiar: (hecho: boolean) => void;
}) {
  const { paso, estado, variante, documentos, documentosOrientativos } = item;
  if (estado === "no_aplica") return null;
  const insignia = ESTADOS[estado];
  const fuentes = variante?.fuentes ?? paso.fuentes;
  const completado = estado === "completado";

  return (
    <article data-paso={paso.id} data-estado={estado}>
      <p className="font-semibold text-slate-500">Paso {numero}</p>
      <h2 className="mt-1 text-3xl font-bold tracking-tight lg:text-4xl">
        {paso.titulo}
      </h2>
      <span
        className={`mt-3 inline-block rounded-full px-3 py-1 text-sm font-medium ${insignia.clase}`}
      >
        {insignia.texto}
      </span>
      <p className="mt-4 max-w-4xl text-lg text-slate-700">
        {paso.descripcion}
      </p>

      <div className="mt-8 grid gap-8 xl:grid-cols-2">
        <div className="space-y-8">
          {documentos.length > 0 && (
            <section>
              <h3 className="text-xl font-semibold">
                {documentosOrientativos
                  ? "Documentos habituales"
                  : "Qué necesitas"}
              </h3>
              {documentosOrientativos && (
                <p className="mt-1 rounded-lg bg-amber-50 p-3 text-amber-950">
                  Aún no hemos verificado los requisitos de tu zona: confírmalos
                  antes de ir.
                </p>
              )}
              <ul className="mt-2 list-disc space-y-2 pl-5 text-slate-700">
                {documentos.map((documento) => (
                  <li key={documento.opciones.map((o) => o.id).join()}>
                    {documento.opciones.map((o) => o.nombre).join(" o ")}
                    {documento.aplica === "faltan_datos" &&
                      " (quizá lo necesites)"}
                    {documento.nota && (
                      <span className="block text-sm text-slate-500">
                        {documento.nota}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {paso.plazo.tipo !== "sin_plazo" && (
            <section>
              <h3 className="text-xl font-semibold">Plazo</h3>
              <p className="mt-1 text-slate-700">{paso.plazo.descripcion}</p>
              {paso.repetible && (
                <div className="mt-3">
                  <label className="font-medium" htmlFor="inicio-intervalo">
                    ¿Cuándo empieza el intervalo?
                  </label>
                  <input
                    id="inicio-intervalo"
                    type="date"
                    className="mt-1 block min-h-11 w-full max-w-xs rounded-lg border border-slate-300 bg-white px-3"
                    value={progreso.inicioIntervalo}
                    onChange={(evento) =>
                      actualizarProgreso({
                        inicioIntervalo: evento.target.value,
                      })
                    }
                  />
                </div>
              )}
              {paso.plazo.tipo === "relativo" && (
                <Ventana
                  paso={paso}
                  inicio={progreso.inicioIntervalo}
                  hoy={hoy}
                />
              )}
            </section>
          )}
        </div>

        <div className="space-y-8">
          {variante && (
            <section>
              <h3 className="text-xl font-semibold">
                Dónde: {variante.organismo}
              </h3>
              <ul className="mt-2 space-y-3 text-slate-700">
                {variante.canales.map((canal) => (
                  <li key={`${canal.tipo}-${canal.descripcion}`}>
                    <strong className="font-medium">
                      {CANALES[canal.tipo]}
                      {canal.requiereCita && " (con cita)"}:
                    </strong>{" "}
                    {canal.descripcion}
                    {canal.direccion && (
                      <span className="block font-medium">
                        {canal.direccion}
                      </span>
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

          {paso.avisos && (
            <ul className="space-y-2 rounded-xl bg-amber-50 p-4 text-amber-950">
              {paso.avisos.map((aviso) => (
                <li key={aviso}>{aviso}</li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <label className="mt-8 flex min-h-14 max-w-xl cursor-pointer items-center gap-3 rounded-xl bg-slate-100 px-4 text-lg font-medium has-disabled:cursor-not-allowed has-disabled:text-slate-400">
        <input
          type="checkbox"
          className="h-6 w-6 accent-emerald-700"
          checked={completado}
          disabled={!completado && estado !== "disponible"}
          onChange={(evento) => alCambiar(evento.target.checked)}
        />
        {paso.repetible ? "Hecho para este intervalo" : "Ya lo he hecho"}
      </label>

      <p className="mt-6 text-sm text-slate-500">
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
    </article>
  );
}

function Resultado({
  itinerario,
  visibles,
  progreso,
  tieneOficinasLocales,
}: {
  itinerario: Itinerario;
  visibles: PasoPlan[];
  progreso: Progreso;
  tieneOficinasLocales: boolean;
}) {
  const [hoy] = useState(hoyLocal);
  const [elegido, setElegido] = useState<string | null>(null);
  const detalle = useRef<HTMLElement>(null);

  const hechos = visibles.filter((p) => p.estado === "completado").length;
  const actual =
    visibles.find((p) => p.paso.id === elegido) ??
    visibles.find((p) => p.estado === "disponible") ??
    visibles.find((p) => p.estado !== "completado") ??
    visibles[0];

  const elegir = (id: string) => {
    setElegido(id);
    detalle.current?.scrollIntoView({ block: "start" });
  };

  const cambiarRespuestas = () =>
    actualizarProgreso({
      municipio: "",
      municipioNombre: "",
      perfil: {},
      saltadas: [],
    });

  return (
    <div
      className="grid flex-1 lg:grid-cols-[minmax(20rem,26rem)_1fr]"
      data-testid="resultado"
    >
      <aside className="order-2 border-t border-slate-200 bg-slate-50 p-4 lg:order-1 lg:border-t-0 lg:border-r lg:p-6">
        <Link className="text-sm text-slate-600 underline" href="/">
          Inicio
        </Link>
        <h1 className="mt-2 text-2xl font-bold">{itinerario.titulo}</h1>
        <p className="mt-1 text-slate-600">
          {progreso.municipioNombre || "Sin municipio indicado"}
        </p>
        {progreso.municipio && !tieneOficinasLocales && (
          <p className="mt-2 text-sm text-slate-600">
            Aún no tenemos las oficinas de tu municipio: te indicamos a qué
            organismo acudir.
          </p>
        )}
        <button
          type="button"
          className="mt-1 min-h-11 text-sm text-slate-600 underline"
          onClick={cambiarRespuestas}
        >
          Cambiar mis respuestas
        </button>

        <div className="mt-3 flex items-baseline justify-between">
          <h2 className="font-semibold">Tus pasos</h2>
          <p className="text-sm text-slate-600" data-testid="avance">
            {hechos} de {visibles.length} hechos
          </p>
        </div>
        <ol className="mt-2 space-y-1">
          {visibles.map((item, i) => {
            const activo = item === actual;
            const hecho = item.estado === "completado";
            return (
              <li key={item.paso.id}>
                <button
                  type="button"
                  aria-current={activo ? "step" : undefined}
                  data-estado={item.estado}
                  className={`flex min-h-12 w-full items-center gap-3 rounded-xl px-3 py-2 text-left ${activo ? "bg-slate-900 text-white" : "hover:bg-slate-200"}`}
                  onClick={() => elegir(item.paso.id)}
                >
                  <span
                    aria-hidden
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-bold ${hecho ? "bg-emerald-600 text-white" : activo ? "bg-white text-slate-900" : "bg-slate-300 text-slate-800"}`}
                  >
                    {hecho ? "✓" : i + 1}
                  </span>
                  <span className="font-medium">{item.paso.titulo}</span>
                </button>
              </li>
            );
          })}
        </ol>

        <details className="mt-6 text-sm text-slate-700">
          <summary className="min-h-11 cursor-pointer font-medium">
            Casos que esta guía no cubre
          </summary>
          <ul className="list-disc space-y-1 pl-5">
            {itinerario.fueraDeAlcance.map((caso) => (
              <li key={caso}>{caso}</li>
            ))}
          </ul>
        </details>
        <button
          type="button"
          className="mt-3 min-h-11 text-sm font-medium text-red-800 underline"
          onClick={borrarProgreso}
        >
          Borrar mis datos de este dispositivo
        </button>
        <p className="mt-4 text-xs text-slate-500">
          Guía orientativa, no asesoramiento legal. Comprueba siempre los
          requisitos en la fuente oficial. Lista de municipios: INE.
        </p>
      </aside>

      <main
        ref={detalle}
        className="order-1 scroll-mt-0 bg-white p-4 sm:p-8 lg:order-2 lg:p-12"
      >
        {actual && (
          <DetallePaso
            item={actual}
            numero={visibles.indexOf(actual) + 1}
            progreso={progreso}
            hoy={hoy}
            alCambiar={(hecho) => {
              setElegido(null);
              detalle.current?.scrollIntoView({ block: "start" });
              actualizarProgreso({
                completados: hecho
                  ? [...progreso.completados, actual.paso.id]
                  : progreso.completados.filter((id) => id !== actual.paso.id),
              });
            }}
          />
        )}
      </main>
    </div>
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
  const plan = construirPlan(itinerario, {
    perfil: progreso.perfil,
    territorio: territorioDesdeMunicipio(progreso.municipio),
    pasosCompletados: progreso.completados,
  });
  const visibles = plan.pasos.filter((p) => p.estado !== "no_aplica");
  const tieneOficinasLocales = itinerario.pasos.some((paso) =>
    paso.variantes.some(
      ({ ambito }) =>
        ambito.nivel === "municipio" && ambito.municipio === progreso.municipio,
    ),
  );

  const pendientes = new Set(plan.preguntas.map((p) => p.campo));
  const faltaMunicipio =
    !progreso.municipio && !progreso.saltadas.includes(MUNICIPIO);
  const actual = faltaMunicipio
    ? MUNICIPIO
    : PREGUNTAS.find(
        ({ campo }) =>
          pendientes.has(campo) && !progreso.saltadas.includes(campo),
      )?.campo;

  return (
    <div className="flex min-h-dvh flex-col">
      {vistaPrevia && <AvisoVistaPrevia />}
      {actual ? (
        <Asistente
          titulo={itinerario.titulo}
          actual={actual}
          progreso={progreso}
        />
      ) : (
        <Resultado
          itinerario={itinerario}
          visibles={visibles}
          progreso={progreso}
          tieneOficinasLocales={tieneOficinasLocales}
        />
      )}
    </div>
  );
}
