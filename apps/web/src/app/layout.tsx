import type { Metadata } from "next";
import type { ReactNode } from "react";
import { NOMBRE_PRODUCTO } from "@tramites/core";
import "./globals.css";

export const metadata: Metadata = {
  title: NOMBRE_PRODUCTO,
  description: "Qué hacer, en qué orden, con qué papeles y dónde.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es">
      <body className="bg-white text-slate-900 antialiased">{children}</body>
    </html>
  );
}
