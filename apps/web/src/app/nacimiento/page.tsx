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
  if (!itinerario) {
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center bg-slate-50 px-4">
        <div className="w-full max-w-2xl">
          <h1 className="text-3xl font-bold">{nacimiento.titulo}</h1>
          <p className="mt-4 text-lg">
            Esta guía está en revisión. La publicaremos cuando hayamos
            comprobado cada dato con su fuente oficial.
          </p>
          <Link className="mt-4 inline-block underline" href="/">
            Volver al inicio
          </Link>
        </div>
      </main>
    );
  }
  return <Guia itinerario={itinerario} vistaPrevia={esVistaPrevia} />;
}
