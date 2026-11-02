import { z } from "zod";

export const FechaSchema = z.iso.date();

const DesplazamientoSchema = z.strictObject({
  valor: z.number().int(),
  unidad: z.enum(["dias", "meses", "anios"]),
});

export type Desplazamiento = z.infer<typeof DesplazamientoSchema>;

export const EVENTOS_PLAZO = ["nacimiento", "inicio_periodo"] as const;
export type EventoPlazo = (typeof EVENTOS_PLAZO)[number];

/**
 * Los días son naturales. Un plazo en días hábiles no se puede calcular sin un
 * calendario de festivos: se describe en texto y se modela como `sin_calculo`.
 */
export const PlazoSchema = z.discriminatedUnion("tipo", [
  z.strictObject({ tipo: z.literal("sin_plazo") }),
  z.strictObject({
    tipo: z.literal("sin_calculo"),
    descripcion: z.string().min(1),
  }),
  z
    .strictObject({
      tipo: z.literal("relativo"),
      referencia: z.enum(EVENTOS_PLAZO),
      desde: DesplazamientoSchema.optional(),
      hasta: DesplazamientoSchema.optional(),
      descripcion: z.string().min(1),
    })
    .refine((p) => p.desde !== undefined || p.hasta !== undefined, {
      message: "un plazo relativo necesita desde o hasta",
    }),
]);

export type Plazo = z.infer<typeof PlazoSchema>;

export type EstadoPlazo =
  | { estado: "sin_plazo" }
  /** Hay plazo, pero falta la fecha de la que depende o no se puede calcular. */
  | { estado: "sin_fecha" }
  | {
      estado: "pendiente" | "abierto" | "vencido";
      desde?: string;
      hasta?: string;
    };

function aFecha(iso: string): Date {
  return new Date(`${iso}T00:00:00Z`);
}

/** Suma un desplazamiento. Si el día no existe en el mes destino, usa el último del mes. */
export function sumarAFecha(
  iso: string,
  { valor, unidad }: Desplazamiento,
): string {
  const fecha = aFecha(iso);
  if (unidad === "dias") {
    fecha.setUTCDate(fecha.getUTCDate() + valor);
  } else {
    const dia = fecha.getUTCDate();
    fecha.setUTCDate(1);
    fecha.setUTCMonth(
      fecha.getUTCMonth() + (unidad === "meses" ? valor : valor * 12),
    );
    const ultimoDia = new Date(
      Date.UTC(fecha.getUTCFullYear(), fecha.getUTCMonth() + 1, 0),
    ).getUTCDate();
    fecha.setUTCDate(Math.min(dia, ultimoDia));
  }
  return fecha.toISOString().slice(0, 10);
}

/** Días naturales transcurridos de `desde` a `hasta`. */
export function diasEntre(desde: string, hasta: string): number {
  return Math.round(
    (aFecha(hasta).getTime() - aFecha(desde).getTime()) / 86_400_000,
  );
}

/** Ambos límites son inclusivos. `hoy` y los eventos son fechas ISO. */
export function evaluarPlazo(
  plazo: Plazo,
  eventos: Partial<Record<EventoPlazo, string>>,
  hoy: string,
): EstadoPlazo {
  if (plazo.tipo === "sin_plazo") {
    return { estado: "sin_plazo" };
  }
  if (plazo.tipo === "sin_calculo") {
    return { estado: "sin_fecha" };
  }
  const referencia = eventos[plazo.referencia];
  if (referencia === undefined) {
    return { estado: "sin_fecha" };
  }

  const desde = plazo.desde && sumarAFecha(referencia, plazo.desde);
  const hasta = plazo.hasta && sumarAFecha(referencia, plazo.hasta);
  const limites = {
    ...(desde !== undefined && { desde }),
    ...(hasta !== undefined && { hasta }),
  };

  if (desde !== undefined && hoy < desde) {
    return { estado: "pendiente", ...limites };
  }
  if (hasta !== undefined && hoy > hasta) {
    return { estado: "vencido", ...limites };
  }
  return { estado: "abierto", ...limites };
}
