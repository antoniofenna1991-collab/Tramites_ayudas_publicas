import { NOMBRE_PRODUCTO } from "@tramites/core";

export default function Home() {
  return (
    <main className="mx-auto max-w-xl px-4 py-12">
      <h1 className="text-3xl font-bold">{NOMBRE_PRODUCTO}</h1>
      <p className="mt-3 text-slate-600">
        Qué hacer, en qué orden, con qué papeles y dónde.
      </p>
    </main>
  );
}
