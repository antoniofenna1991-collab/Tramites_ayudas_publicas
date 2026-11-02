import Link from "next/link";
import { NOMBRE_PRODUCTO } from "@tramites/core";

export default function Home() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="text-3xl font-bold">{NOMBRE_PRODUCTO}</h1>
      <p className="mt-3 text-lg text-slate-700">
        Dinos qué te ha pasado y te decimos qué hacer, en qué orden, con qué
        papeles y dónde.
      </p>
      <h2 className="mt-8 text-xl font-bold">¿Qué te ha pasado?</h2>
      <Link
        href="/nacimiento"
        className="mt-3 block rounded-2xl border border-slate-200 p-4 shadow-sm hover:border-slate-400"
      >
        <span className="text-lg font-semibold">He tenido un bebé</span>
        <span className="mt-1 block text-slate-600">
          Registro Civil, padrón, tarjeta sanitaria y baja por nacimiento.
        </span>
      </Link>
    </main>
  );
}
