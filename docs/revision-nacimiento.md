# Revisión del itinerario de nacimiento

Comprobado el 2026-11-02. Todo sigue como `borrador` en `packages/contenido/src/nacimiento.ts`: la app no lo muestra hasta aprobarlo.

## Confirmado en fuente oficial

| Dato                                                                                             | Fuente                                                   |
| ------------------------------------------------------------------------------------------------ | -------------------------------------------------------- |
| 19 semanas (32 monoparental): 6 obligatorias, 11 (22) hasta los 12 meses, 2 (4) hasta los 8 años | Estatuto de los Trabajadores, art. 48.4 (BOE)            |
| Aviso a la empresa con al menos 15 días de antelación                                            | Estatuto de los Trabajadores, art. 48.4 (BOE)            |
| Solicitud del intervalo como máximo 15 días antes; certificado solo cuando ha empezado           | Preguntas frecuentes de la Seguridad Social              |
| Canales, documentos y efectos económicos de 3 meses                                              | Seguridad Social                                         |
| Autónomos: cese de actividad y requisitos de cotización                                          | Seguridad Social                                         |
| Inscripción: 72 h desde hospital; 10 días (30 con causa) en el registro                          | Ley 20/2011 y Seu Judicial de Catalunya                  |
| Registre Civil de Granollers: C. de Josep Umbert, 124; 93 693 45 02                              | Ajuntament de Granollers                                 |
| Padrón de Granollers: documentos, canales y OAC en C. de Sant Josep, 7                           | Ajuntament de Granollers (OAC actualizada el 15/09/2026) |
| TSI en Cataluña: INSS y padrón antes, canales y documentos                                       | CatSalut (actualizada el 27/11/2025)                     |
| Código de Granollers: INE 08096 (Idescat 080961, con dígito de control)                          | Idescat                                                  |

## A revisar con especial atención

1. **Orden.** CatSalut indica que el alta en el INSS y el padrón pueden hacerse en paralelo, así que no impongo padrón → Seguridad Social.
2. **Alta como beneficiario.** No pude abrir la página de la Revista de la Seguridad Social (error 403). Los datos de alta automática con menos de 3 meses y de documentos proceden del resumen de búsqueda. Comprobar antes de aprobar.
3. **Dirección del INSS en Granollers.** Se omite a propósito: C/ Josep Umbert, 84 solo aparece en webs no oficiales. Si la confirmas en la Seguridad Social, se añade.
4. **Solicitud de la baja antes del certificado.** El paso depende de la inscripción, pero los datos pueden constar ya en el Registro Civil.
5. **Avisar por escrito a la empresa.** Es un consejo mío, no un requisito legal.
6. **Tipo de días.** Los plazos del Registro Civil no se calculan, porque no he confirmado si son naturales. Los 15 días de los intervalos se calculan como naturales: el art. 48.4 no lo precisa, y conviene validarlo.
7. **Enlaces de seg-social.es.** Algunos rechazan las comprobaciones automáticas; abrirlos a mano.

## Limitación conocida

Solo Granollers tiene documentos del padrón verificados, y solo Cataluña los de la tarjeta sanitaria. En el resto se muestran como "Documentos habituales", con aviso de confirmarlos; esas listas generales proceden de administracion.gob.es.

## Para aprobar

Sustituir `borrador` por `{ estado: "revisada", revisadoEl: "AAAA-MM-DD" }` en cada paso y variante aprobados.
