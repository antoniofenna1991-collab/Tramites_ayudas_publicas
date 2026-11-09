/** Quita acentos, mayúsculas y puntuación para poder comparar lo que escribe una persona. */
export function normalizarTexto(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/['’·.]/g, "")
    .replace(/[-/,]/g, " ")
    .replace(/\s+/g, " ")
    .toLowerCase()
    .trim();
}
