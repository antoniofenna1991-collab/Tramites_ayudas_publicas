import { ItinerarioSchema, type Itinerario } from "../itinerario";

/**
 * Solo para tests: comprueba que el modelo puede expresar el flujo real de
 * nacimiento. No es contenido publicable; el contenido verificado llega en la Fase 2.
 */
const fuente = {
  titulo: "Fuente de prueba",
  url: "https://example.org/fuente",
};
const revisada = { estado: "revisada", revisadoEl: "2026-11-01" } as const;
const GRANOLLERS = "08096";

const estatal = (organismo: string) => ({
  ambito: { nivel: "estatal" as const },
  organismo,
  canales: [
    { tipo: "presencial" as const, descripcion: `Acude a ${organismo}` },
  ],
  fuentes: [fuente],
  revision: revisada,
});

export const itinerarioNacimiento: Itinerario = ItinerarioSchema.parse({
  id: "nacimiento",
  titulo: "He tenido un bebé",
  resumen: "Trámites tras un nacimiento.",
  fueraDeAlcance: ["Adopción: consulta a la Seguridad Social."],
  documentos: [
    { id: "dni", nombre: "DNI o NIE", origen: "externo" },
    { id: "parte-medico", nombre: "Parte médico", origen: "externo" },
    {
      id: "autorizacion",
      nombre: "Autorización del otro progenitor",
      origen: "externo",
    },
    {
      id: "certificado-nacimiento",
      nombre: "Certificado de nacimiento",
      origen: "tramite",
    },
    { id: "libro-familia", nombre: "Libro de familia", origen: "externo" },
    { id: "empadronamiento", nombre: "Empadronamiento", origen: "tramite" },
    {
      id: "documento-inss",
      nombre: "Reconocimiento del INSS",
      origen: "tramite",
    },
    {
      id: "certificado-empresa",
      nombre: "Certificado de empresa",
      origen: "externo",
    },
  ],
  pasos: [
    {
      id: "registro-civil",
      titulo: "Inscribir en el Registro Civil",
      descripcion: "Desde el hospital o en el registro.",
      dependeDe: [],
      necesita: [{ unoDe: ["parte-medico"] }, { unoDe: ["dni"] }],
      produce: ["certificado-nacimiento"],
      plazo: {
        tipo: "relativo",
        referencia: "nacimiento",
        hasta: { valor: 10, unidad: "dias" },
        descripcion: "10 días desde el nacimiento",
      },
      fuentes: [fuente],
      revision: revisada,
      variantes: [estatal("Registro Civil")],
    },
    {
      id: "padron",
      titulo: "Empadronar",
      descripcion: "Alta en el padrón municipal.",
      dependeDe: ["registro-civil"],
      necesita: [
        { unoDe: ["libro-familia", "certificado-nacimiento"] },
        { unoDe: ["dni"] },
        {
          unoDe: ["autorizacion"],
          aplicaSi: {
            campo: "empadronamientoConAmbosProgenitores",
            op: "eq",
            valor: false,
          },
          nota: "Si se empadrona con un solo progenitor.",
        },
      ],
      produce: ["empadronamiento"],
      plazo: { tipo: "sin_plazo" },
      fuentes: [fuente],
      revision: revisada,
      variantes: [
        estatal("tu ayuntamiento"),
        {
          ambito: { nivel: "comunidad", comunidad: "09" },
          organismo: "Ajuntament",
          canales: [{ tipo: "en_linea", descripcion: "Sede del ayuntamiento" }],
          fuentes: [fuente],
          revision: revisada,
        },
        {
          ambito: { nivel: "municipio", municipio: GRANOLLERS },
          organismo: "Ajuntament de Granollers",
          canales: [
            { tipo: "presencial", descripcion: "OAC", requiereCita: true },
          ],
          fuentes: [fuente],
          revision: revisada,
        },
        {
          ambito: { nivel: "provincia", provincia: "17" },
          organismo: "Borrador sin revisar de Girona",
          canales: [{ tipo: "presencial", descripcion: "Oficina" }],
          fuentes: [fuente],
          revision: { estado: "borrador" },
        },
      ],
    },
    {
      id: "beneficiario-inss",
      titulo: "Alta como beneficiario",
      descripcion: "En la Seguridad Social.",
      dependeDe: ["padron"],
      necesita: [
        { unoDe: ["certificado-nacimiento"] },
        { unoDe: ["empadronamiento"] },
      ],
      produce: ["documento-inss"],
      plazo: { tipo: "sin_plazo" },
      fuentes: [fuente],
      revision: revisada,
      variantes: [estatal("INSS")],
    },
    {
      id: "tarjeta-sanitaria",
      titulo: "Pediatra y tarjeta sanitaria",
      descripcion: "En el centro de salud.",
      dependeDe: ["beneficiario-inss"],
      necesita: [{ unoDe: ["documento-inss"] }, { unoDe: ["empadronamiento"] }],
      produce: [],
      plazo: { tipo: "sin_plazo" },
      fuentes: [fuente],
      revision: revisada,
      variantes: [estatal("centro de salud")],
    },
    {
      id: "baja-asalariado",
      titulo: "Pedir la baja por nacimiento",
      descripcion: "La empresa envía el certificado a la Seguridad Social.",
      aplicaSi: { campo: "situacionLaboral", op: "eq", valor: "asalariado" },
      dependeDe: ["registro-civil"],
      necesita: [
        { unoDe: ["certificado-nacimiento"] },
        { unoDe: ["certificado-empresa"] },
      ],
      produce: [],
      plazo: { tipo: "sin_plazo" },
      fuentes: [fuente],
      revision: revisada,
      variantes: [estatal("Seguridad Social")],
    },
    {
      id: "periodo-sucesivo",
      titulo: "Pedir un intervalo de baja",
      descripcion: "Cada intervalo se comunica y se solicita por separado.",
      aplicaSi: { campo: "situacionLaboral", op: "eq", valor: "asalariado" },
      dependeDe: ["baja-asalariado"],
      necesita: [],
      produce: [],
      repetible: true,
      plazo: {
        tipo: "relativo",
        referencia: "inicio_periodo",
        desde: { valor: -15, unidad: "dias" },
        descripcion: "Como máximo 15 días antes del inicio",
      },
      fuentes: [fuente],
      revision: revisada,
      variantes: [estatal("Seguridad Social")],
    },
  ],
});

export const GRANOLLERS_TERRITORIO = {
  comunidad: "09",
  provincia: "08",
  municipio: GRANOLLERS,
};
