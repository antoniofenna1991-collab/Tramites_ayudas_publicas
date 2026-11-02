import type { Metadata } from "next";
import Link from "next/link";
import { Guia } from "@/components/guia";
import { esVistaPrevia, itinerarioVisible, nacimiento } from "@/lib/contenido";

const itinerario = itinerarioVisible(nacimiento);

export const metadata: Metadata = {
  title: "Trámites al tener un bebé, paso a paso",
  description:
    "Registro Civil, empadronamiento, Seguridad Social, tarjeta sanitaria y baja por nacimiento: qué hacer, en qué orden, con qué papeles y dónde.",
  // Nada se indexa hasta que el contenido esté revisado.
  robots: itinerario && !esVistaPrevia ? undefined : { index: false },
};

export default function PaginaNacimiento() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-6">
      <Link className="text-sm text-slate-600 underline" href="/">
        Volver al inicio
      </Link>
      <h1 className="mt-3 text-3xl font-bold">{nacimiento.titulo}</h1>
      <p className="mt-2 mb-6 text-slate-700">{nacimiento.resumen}</p>
      {itinerario ? (
        <Guia itinerario={itinerario} vistaPrevia={esVistaPrevia} />
      ) : (
        <p className="rounded-xl bg-slate-50 p-4 font-medium">
          Esta guía está en revisión. La publicaremos cuando hayamos comprobado
          cada dato con su fuente oficial.
        </p>
      )}
      <p className="mt-8 border-t border-slate-200 pt-4 text-xs text-slate-500">
        Guía orientativa, no asesoramiento legal. Comprueba siempre los
        requisitos en la fuente oficial antes de hacer un trámite. Lista de
        municipios: INE.
      </p>
    </main>
  );
}
