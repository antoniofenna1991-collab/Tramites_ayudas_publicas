import { ItinerarioSchema, type Itinerario } from "@tramites/core";

/**
 * Todo está en borrador: la app no lo muestra hasta que una persona lo revise
 * (ver docs/revision-nacimiento.md).
 */
const borrador = { estado: "borrador" } as const;

const GRANOLLERS = { nivel: "municipio", municipio: "08096" } as const;
const CATALUNYA = { nivel: "comunidad", comunidad: "09" } as const;
const ESTATAL = { nivel: "estatal" } as const;

const fuentes = {
  tenerUnHijo: {
    titulo: "Tener un hijo (administracion.gob.es)",
    url: "https://administracion.gob.es/pagFront/tramites/miVidaEnTramites/listadoHechosVitales/previsualizacionHechoVital.htm?idHechoVital=21",
  },
  justicia: {
    titulo: "Inscripción de nacimiento (Ministerio de Justicia)",
    url: "https://sede.mjusticia.gob.es/tramites/inscripcion-nacimiento",
  },
  instruccionHospitales: {
    titulo: "Instrucción de 9 de octubre de 2015 (BOE)",
    url: "https://boe.es/buscar/pdf/2015/BOE-A-2015-11025-consolidado.pdf",
  },
  seuJudicial: {
    titulo: "Inscripción de nacimiento (Seu Judicial de Catalunya)",
    url: "https://seujudicial.gencat.cat/es/que-cal-fer-si/vull-fer-gestions-al-registre-civil/naixement/inscripcio-de-naixement",
  },
  registreGranollers: {
    titulo: "Registre Civil (Ajuntament de Granollers)",
    url: "https://seuelectronica.granollers.cat/portal/sede/se_contenedor1.jsp?seccion=s_floc_d4_v1.jsp&contenido=1141&tipo=1&nivel=1400&codResi=1&language=ca&codMenu=48&codMenuPN=21",
  },
  padroGranollers: {
    titulo: "Empadronament per naixement (Ajuntament de Granollers)",
    url: "https://seuelectronica.granollers.cat/portal/sede/se_contenedor2.jsp?seccion=s_ftra_d4_v1.jsp&contenido=523&tipo=4&nivel=1400&layout=se_contenedor2.jsp&codResi=1&language=ca",
  },
  beneficiario: {
    titulo: "Cómo dar de alta a un beneficiario (Revista Seguridad Social)",
    url: "https://revista.seg-social.es/-/como-dar-de-alta-a-un-beneficiario-en-la-seguridad-social",
  },
  tsi: {
    titulo: "Obtención de la primera TSI (CatSalut)",
    url: "https://catsalut.gencat.cat/ca/coneix-catsalut/acces-sistema-salut/la-tsi/obtencio-tsi/",
  },
  prestacion: {
    titulo:
      "Nacimiento y cuidado de menor: cómo solicitarla (Seguridad Social)",
    url: "https://www.seg-social.es/wps/portal/wss/internet/InformacionUtil/44539/de513c99-5885-48bd-8c66-45d2c97ad947/41021nycm",
  },
  requisitos: {
    titulo: "Nacimiento y cuidado de menor: requisitos (Seguridad Social)",
    url: "https://www.seg-social.es/wps/portal/wss/internet/Trabajadores/PrestacionesPensionesTrabajadores/6b96a085-4dc0-47af-b2cb-97e00716791e/requisitos+19-c021",
  },
  periodos: {
    titulo:
      "Preguntas frecuentes sobre nacimiento y cuidado de menor (Seguridad Social)",
    url: "https://www.seg-social.es/wps/portal/wss/internet/FAQ/48581/3a6243be-9024-451b-afd8-90c0450edba9",
  },
  estatuto: {
    titulo: "Estatuto de los Trabajadores, art. 48.4 (BOE)",
    url: "https://www.boe.es/buscar/act.php?id=BOE-A-2015-11430",
  },
} as const;

const OAC_GRANOLLERS = "C. de Sant Josep, 7, 08401 Granollers";
const TU_SEGURIDAD_SOCIAL =
  "https://portal.seg-social.gob.es/wps/portal/importass/importass";
const SOLICITUD_PRESTACION =
  "https://prestaciones.seg-social.es/servicio/prestacion-nacimiento-adopcion-cuidado-menor.html";

const SOLICITANTES_BAJA = {
  campo: "situacionLaboral",
  op: "in",
  valor: ["asalariado", "autonomo"],
} as const;
const ES_ASALARIADO = {
  campo: "situacionLaboral",
  op: "eq",
  valor: "asalariado",
} as const;
const INSCRIPCION = ["inscripcion-hospital", "inscripcion-registro"];
const VIA_SEGURIDAD_SOCIAL = {
  ambito: ESTATAL,
  organismo: "Seguridad Social (INSS)",
  fuentes: [fuentes.prestacion],
  revision: borrador,
} as const;

export const nacimiento: Itinerario = ItinerarioSchema.parse({
  id: "nacimiento",
  titulo: "He tenido un bebé",
  resumen:
    "Inscribir al bebé, empadronarlo, darle cobertura sanitaria y pedir la baja por nacimiento y cuidado de menor (la antigua baja por maternidad o paternidad).",
  fueraDeAlcance: [
    "Adopción, guarda o acogimiento: consulta a la Seguridad Social.",
    "Parto múltiple o discapacidad del bebé: hay semanas adicionales; consulta a la Seguridad Social.",
    "Bebé prematuro u hospitalizado: el permiso puede ampliarse; consulta a la Seguridad Social.",
    "Si cobras una prestación por desempleo, no estás en alta o tu régimen no es el general ni el de autónomos: consulta a la Seguridad Social o a tu mutualidad.",
    "Bebé nacido fuera de España: la inscripción es distinta; consulta al Registro Civil.",
  ],
  documentos: [
    { id: "identidad", nombre: "DNI, NIE o pasaporte", origen: "externo" },
    {
      id: "parte-medico",
      nombre: "Parte médico de nacimiento",
      descripcion:
        "Te lo entrega el hospital, firmado por quien atendió el parto.",
      origen: "externo",
    },
    {
      id: "cuestionarios-hospital",
      nombre: "Comunicado médico (amarillo) y boletín estadístico (rojo)",
      descripcion:
        "Te los entrega el hospital. Rellénalos en mayúsculas y revisa los datos.",
      origen: "externo",
    },
    {
      id: "certificado-nacimiento",
      nombre: "Certificado de nacimiento",
      descripcion: "El Registro Civil lo envía tras la inscripción.",
      origen: "tramite",
    },
    { id: "libro-familia", nombre: "Libro de familia", origen: "externo" },
    {
      id: "autorizacion-otro-progenitor",
      nombre:
        "Autorización firmada del otro progenitor y copia de su documento de identidad",
      origen: "externo",
    },
    {
      id: "certificado-empadronamiento",
      nombre: "Certificado de empadronamiento",
      origen: "tramite",
    },
    {
      id: "certificado-empresa",
      nombre: "Certificado de empresa",
      descripcion: "Lo emite tu empresa, normalmente por vía electrónica.",
      origen: "externo",
    },
  ],
  pasos: [
    {
      id: "inscripcion-hospital",
      titulo: "Inscribir al bebé desde el hospital",
      descripcion:
        "Si el hospital ofrece este servicio, comunica el nacimiento al Registro Civil sin que tengas que desplazarte. Es gratuito.",
      aplicaSi: { campo: "inscripcionDesdeHospital", op: "eq", valor: true },
      dependeDe: [],
      necesita: [{ unoDe: ["parte-medico"] }, { unoDe: ["identidad"] }],
      produce: ["certificado-nacimiento"],
      plazo: {
        tipo: "sin_calculo",
        descripcion:
          "El hospital tiene 72 horas para comunicarlo. Si no llega a hacerlo, tendrás que acudir al Registro Civil.",
      },
      avisos: [
        "Los progenitores firman el formulario de declaración; en general deben hacerlo ambos.",
        "Pregunta en el hospital si puede tramitar también el alta del bebé en la Seguridad Social.",
      ],
      fuentes: [fuentes.justicia, fuentes.instruccionHospitales],
      revision: borrador,
      variantes: [
        {
          ambito: ESTATAL,
          organismo: "El hospital donde ha nacido",
          canales: [
            {
              tipo: "presencial",
              descripcion: "Pregunta por el trámite en el propio hospital.",
            },
          ],
          fuentes: [fuentes.instruccionHospitales],
          revision: borrador,
        },
      ],
    },
    {
      id: "inscripcion-registro",
      titulo: "Inscribir al bebé en el Registro Civil",
      descripcion: "Hazlo aquí si el hospital no ha comunicado el nacimiento.",
      aplicaSi: { campo: "inscripcionDesdeHospital", op: "eq", valor: false },
      dependeDe: [],
      necesita: [
        { unoDe: ["cuestionarios-hospital"] },
        {
          unoDe: ["identidad"],
          nota: "De ambos progenitores: original y copia.",
        },
      ],
      produce: ["certificado-nacimiento"],
      plazo: {
        tipo: "sin_calculo",
        descripcion:
          "10 días desde el nacimiento, ampliables a 30 si hay una causa justificada.",
      },
      avisos: [
        "Si no estáis casados, deben acudir ambos progenitores. Si lo estáis, puede ir uno acreditando el matrimonio.",
        "Si es el primer hijo común con nacionalidad española, ambos firmáis la declaración del orden de apellidos.",
        "Hay documentos adicionales si la madre está separada, divorciada o viuda desde hace menos de 300 días: consulta la fuente oficial.",
      ],
      fuentes: [fuentes.justicia, fuentes.seuJudicial],
      revision: borrador,
      variantes: [
        {
          ambito: ESTATAL,
          organismo: "Registro Civil",
          canales: [
            {
              tipo: "presencial",
              descripcion: "Pide cita en tu oficina del Registro Civil.",
              requiereCita: true,
            },
          ],
          fuentes: [fuentes.justicia],
          revision: borrador,
        },
        {
          ambito: CATALUNYA,
          organismo: "Registre Civil",
          canales: [
            {
              tipo: "presencial",
              descripcion:
                "Cualquier oficina del Registre Civil, con cita previa.",
              requiereCita: true,
            },
          ],
          fuentes: [fuentes.seuJudicial],
          revision: borrador,
        },
        {
          ambito: GRANOLLERS,
          organismo: "Registre Civil de Granollers",
          canales: [
            {
              tipo: "presencial",
              descripcion: "Con cita previa. Teléfono: 93 693 45 02.",
              direccion: "C. de Josep Umbert, 124, Granollers",
              requiereCita: true,
            },
          ],
          fuentes: [fuentes.registreGranollers, fuentes.seuJudicial],
          revision: borrador,
        },
      ],
    },
    {
      id: "empadronamiento",
      titulo: "Empadronar al bebé",
      descripcion: "Da de alta al bebé en el padrón del municipio donde vive.",
      dependeDe: INSCRIPCION,
      necesita: [
        { unoDe: ["libro-familia", "certificado-nacimiento"] },
        { unoDe: ["identidad"] },
      ],
      documentosLocales: true,
      produce: ["certificado-empadronamiento"],
      plazo: { tipo: "sin_plazo" },
      avisos: [
        "En algunos ayuntamientos el alta se hace de oficio a partir del Registro Civil: pregúntalo antes de ir.",
      ],
      fuentes: [fuentes.padroGranollers, fuentes.tenerUnHijo],
      revision: borrador,
      variantes: [
        {
          ambito: ESTATAL,
          organismo: "Tu ayuntamiento",
          canales: [
            {
              tipo: "presencial",
              descripcion:
                "Consulta en tu ayuntamiento cómo tramitarlo y qué documentos pide.",
            },
          ],
          fuentes: [fuentes.tenerUnHijo],
          revision: borrador,
        },
        {
          ambito: GRANOLLERS,
          organismo: "Ajuntament de Granollers",
          necesita: [
            { unoDe: ["libro-familia", "certificado-nacimiento"] },
            {
              unoDe: ["identidad"],
              nota: "De la madre, el padre o el tutor legal que lo solicita.",
            },
            {
              unoDe: ["autorizacion-otro-progenitor"],
              aplicaSi: {
                campo: "empadronamientoConAmbosProgenitores",
                op: "eq",
                valor: false,
              },
              nota: "Si se empadrona solo con uno de los progenitores.",
            },
          ],
          canales: [
            {
              tipo: "en_linea",
              descripcion:
                "Con idCAT Mòbil, Cl@ve o certificado digital. Recibirás el certificado por correo electrónico.",
              url: fuentes.padroGranollers.url,
            },
            {
              tipo: "presencial",
              descripcion:
                "Oficina d'Atenció a la Ciutadania (OAC). Teléfono: 010, o 93 842 66 10 desde fuera de Granollers.",
              direccion: OAC_GRANOLLERS,
              requiereCita: true,
            },
          ],
          fuentes: [fuentes.padroGranollers],
          revision: borrador,
        },
      ],
    },
    {
      id: "alta-beneficiario",
      titulo: "Dar de alta al bebé en la Seguridad Social",
      descripcion:
        "Inscribe al bebé como beneficiario de la asistencia sanitaria de uno de los progenitores.",
      dependeDe: INSCRIPCION,
      necesita: [{ unoDe: ["libro-familia", "certificado-nacimiento"] }],
      produce: [],
      plazo: { tipo: "sin_plazo" },
      avisos: [
        "Puede tramitarse desde el hospital si das tu consentimiento: compruébalo antes de repetirlo.",
        "Con un bebé de nacionalidad española menor de 3 meses, el alta puede ser automática y sin documentos.",
      ],
      fuentes: [fuentes.beneficiario, fuentes.tsi],
      revision: borrador,
      variantes: [
        {
          ambito: ESTATAL,
          organismo: "Seguridad Social (INSS)",
          canales: [
            {
              tipo: "en_linea",
              descripcion:
                "En Tu Seguridad Social o Import@ss, con identificación electrónica.",
              url: TU_SEGURIDAD_SOCIAL,
            },
            {
              tipo: "presencial",
              descripcion:
                "En un centro de atención del INSS, con cita previa.",
              requiereCita: true,
            },
          ],
          fuentes: [fuentes.beneficiario, fuentes.tsi],
          revision: borrador,
        },
      ],
    },
    {
      id: "tarjeta-sanitaria",
      titulo: "Pedir la tarjeta sanitaria",
      descripcion:
        "Solicítala cuando el bebé esté dado de alta en la Seguridad Social y empadronado.",
      dependeDe: ["empadronamiento", "alta-beneficiario"],
      necesita: [
        { unoDe: ["libro-familia", "certificado-nacimiento"] },
        { unoDe: ["identidad"] },
      ],
      documentosLocales: true,
      produce: [],
      plazo: { tipo: "sin_plazo" },
      avisos: [
        "Pregunta también en el centro de salud por la asignación de pediatra.",
      ],
      fuentes: [fuentes.tsi, fuentes.tenerUnHijo],
      revision: borrador,
      variantes: [
        {
          ambito: ESTATAL,
          organismo: "El servicio de salud de tu comunidad autónoma",
          canales: [
            {
              tipo: "presencial",
              descripcion:
                "En tu centro de salud. Algunas comunidades también lo ofrecen por internet.",
            },
          ],
          fuentes: [fuentes.tenerUnHijo],
          revision: borrador,
        },
        {
          ambito: CATALUNYA,
          organismo: "CatSalut",
          necesita: [
            {
              unoDe: ["identidad"],
              nota: "Solo en persona: de quien lo tramita.",
            },
            {
              unoDe: ["certificado-empadronamiento"],
              nota: "Solo en persona: con menos de 3 meses, salvo que el ayuntamiento permita consultarlo en línea.",
            },
            {
              unoDe: ["certificado-nacimiento", "libro-familia"],
              nota: "Solo en persona: acredita que representas al bebé.",
            },
          ],
          canales: [
            {
              tipo: "en_linea",
              descripcion:
                "Si los datos se validan, recibirás por correo un resguardo con el CIP que sirve hasta que llegue la tarjeta.",
              url: "https://salut.gencat.cat/pls/rca/RCAPKTSI.SOLICITAR_TSI",
            },
            {
              tipo: "presencial",
              descripcion:
                "En el CAP que os corresponda. La tarjeta llega gratis por correo a casa.",
            },
          ],
          fuentes: [fuentes.tsi],
          revision: borrador,
        },
      ],
    },
    {
      id: "solicitar-baja",
      titulo: "Pedir la baja por nacimiento y cuidado de menor",
      descripcion:
        "Cada progenitor tiene 19 semanas (32 en familias monoparentales). Las 6 primeras tras el parto son obligatorias, seguidas y a jornada completa. La prestación es el 100 % de la base reguladora.",
      aplicaSi: SOLICITANTES_BAJA,
      dependeDe: INSCRIPCION,
      necesita: [
        { unoDe: ["identidad"] },
        {
          unoDe: ["libro-familia", "certificado-nacimiento"],
          nota: "Si los datos no constan ya en el Registro Civil.",
        },
        {
          unoDe: ["certificado-empresa"],
          aplicaSi: ES_ASALARIADO,
          nota: "No hace falta aportarlo si tu empresa ya lo ha enviado por vía electrónica.",
        },
      ],
      produce: [],
      plazo: {
        tipo: "sin_calculo",
        descripcion:
          "Pídela cuanto antes: los efectos económicos solo se retrotraen 3 meses desde la solicitud. El derecho prescribe a los 5 años.",
      },
      avisos: [
        "Si eres asalariado, avisa a tu empresa para que envíe el certificado.",
        "Si eres autónomo, debes cesar en la actividad durante el descanso, y estar al corriente de tus cuotas.",
        "Se exige un mínimo de días cotizados según tu edad; con menos de 21 años no hay mínimo.",
      ],
      fuentes: [fuentes.prestacion, fuentes.requisitos, fuentes.estatuto],
      revision: borrador,
      variantes: [
        {
          ...VIA_SEGURIDAD_SOCIAL,
          canales: [
            {
              tipo: "en_linea",
              descripcion:
                "En Tu Seguridad Social, con certificado digital o Cl@ve.",
              url: TU_SEGURIDAD_SOCIAL,
            },
            {
              tipo: "en_linea",
              descripcion:
                "Sin certificado ni Cl@ve, en la plataforma de solicitudes de prestaciones.",
              url: SOLICITUD_PRESTACION,
            },
            {
              tipo: "correo",
              descripcion: "Por correo ordinario a la Seguridad Social.",
            },
            {
              tipo: "presencial",
              descripcion:
                "En un centro de atención del INSS, con cita previa.",
              requiereCita: true,
            },
          ],
        },
      ],
    },
    {
      id: "avisar-empresa-intervalo",
      titulo: "Avisar a tu empresa de cada intervalo",
      descripcion:
        "Tras las 6 semanas obligatorias puedes repartir el resto en intervalos: 11 semanas hasta que el bebé cumpla 12 meses (22 en familias monoparentales) y 2 hasta que cumpla 8 años (4 en monoparentales). Comunica cada intervalo por separado.",
      aplicaSi: ES_ASALARIADO,
      dependeDe: ["solicitar-baja"],
      necesita: [],
      produce: [],
      repetible: true,
      plazo: {
        tipo: "relativo",
        referencia: "inicio_periodo",
        hasta: { valor: -15, unidad: "dias" },
        descripcion: "Al menos 15 días antes de que empiece el intervalo.",
      },
      avisos: ["Déjalo por escrito para poder acreditar la fecha del aviso."],
      fuentes: [fuentes.estatuto, fuentes.periodos],
      revision: borrador,
      variantes: [
        {
          ambito: ESTATAL,
          organismo: "Tu empresa",
          canales: [
            {
              tipo: "presencial",
              descripcion:
                "Comunícalo a tu empresa por el cauce que tenga establecido.",
            },
          ],
          fuentes: [fuentes.estatuto],
          revision: borrador,
        },
      ],
    },
    {
      id: "solicitar-intervalo",
      titulo: "Solicitar cada intervalo en la Seguridad Social",
      descripcion:
        "En Tu Seguridad Social, usa la opción «Solicitar periodos». Se disfrutan por semanas completas; una vez reconocidos, en principio no se pueden cambiar.",
      aplicaSi: SOLICITANTES_BAJA,
      dependeDe: ["avisar-empresa-intervalo", "solicitar-baja"],
      necesita: [],
      produce: [],
      repetible: true,
      plazo: {
        tipo: "relativo",
        referencia: "inicio_periodo",
        desde: { valor: -15, unidad: "dias" },
        descripcion: "Como máximo 15 días antes de que empiece el intervalo.",
      },
      avisos: [
        "Si eres asalariado, tu empresa no puede enviar el certificado de ese intervalo hasta que haya empezado.",
        "Disfrutar un intervalo a media jornada requiere acuerdo con la empresa.",
      ],
      fuentes: [fuentes.periodos],
      revision: borrador,
      variantes: [
        {
          ...VIA_SEGURIDAD_SOCIAL,
          fuentes: [fuentes.periodos],
          canales: [
            {
              tipo: "en_linea",
              descripcion:
                "En Tu Seguridad Social, con certificado digital o Cl@ve permanente.",
              url: TU_SEGURIDAD_SOCIAL,
            },
          ],
        },
      ],
    },
  ],
});
