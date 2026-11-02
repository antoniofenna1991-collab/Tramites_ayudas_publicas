export const NOMBRE_PROVINCIA: Readonly<Record<string, string>> = {
  "01": "Álava",
  "02": "Albacete",
  "03": "Alicante",
  "04": "Almería",
  "05": "Ávila",
  "06": "Badajoz",
  "07": "Baleares",
  "08": "Barcelona",
  "09": "Burgos",
  "10": "Cáceres",
  "11": "Cádiz",
  "12": "Castellón",
  "13": "Ciudad Real",
  "14": "Córdoba",
  "15": "A Coruña",
  "16": "Cuenca",
  "17": "Girona",
  "18": "Granada",
  "19": "Guadalajara",
  "20": "Gipuzkoa",
  "21": "Huelva",
  "22": "Huesca",
  "23": "Jaén",
  "24": "León",
  "25": "Lleida",
  "26": "La Rioja",
  "27": "Lugo",
  "28": "Madrid",
  "29": "Málaga",
  "30": "Murcia",
  "31": "Navarra",
  "32": "Ourense",
  "33": "Asturias",
  "34": "Palencia",
  "35": "Las Palmas",
  "36": "Pontevedra",
  "37": "Salamanca",
  "38": "Santa Cruz de Tenerife",
  "39": "Cantabria",
  "40": "Segovia",
  "41": "Sevilla",
  "42": "Soria",
  "43": "Tarragona",
  "44": "Teruel",
  "45": "Toledo",
  "46": "Valencia",
  "47": "Valladolid",
  "48": "Bizkaia",
  "49": "Zamora",
  "50": "Zaragoza",
  "51": "Ceuta",
  "52": "Melilla",
};

export type Municipio = readonly [codigo: string, nombre: string];

const MAXIMO_RESULTADOS = 8;

export function normalizar(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/['’·.]/g, "")
    .replace(/[-/,]/g, " ")
    .replace(/\s+/g, " ")
    .toLowerCase()
    .trim();
}

export function nombreCompleto([codigo, nombre]: Municipio): string {
  return `${nombre} (${NOMBRE_PROVINCIA[codigo.slice(0, 2)] ?? ""})`;
}

/** Primero los que empiezan por el texto buscado; después, los que lo contienen. */
export function buscarMunicipios(
  municipios: readonly Municipio[],
  texto: string,
): Municipio[] {
  const consulta = normalizar(texto);
  if (consulta.length < 2) return [];
  const alInicio: Municipio[] = [];
  const dentro: Municipio[] = [];
  for (const municipio of municipios) {
    const nombre = normalizar(municipio[1]);
    if (nombre.startsWith(consulta)) alInicio.push(municipio);
    else if (nombre.includes(consulta)) dentro.push(municipio);
  }
  return [...alInicio, ...dentro].slice(0, MAXIMO_RESULTADOS);
}
