# GPS burocrático

## Producto

Guía de trámites para España. El usuario indica su situación vital y su municipio, y la app le dice qué hacer, en qué orden, qué documentos necesita y dónde hacerlo, derivándole a la fuente oficial.

- **Piloto:** itinerario de nacimiento en Granollers (asalariado y autónomo). Fuera de ahí, solo pasos estatales y catalanes, con enlace al organismo.
- **Fuera del piloto:** adopción, partos múltiples y hospitalización del bebé (se muestra un aviso que remite a la Seguridad Social).
- **Más adelante:** cuentas con Supabase, radar de ayudas y BDNS, notificaciones, app móvil, catalán.

## Principios

- Nunca afirmar algo que no se pueda sostener: si falta un dato, se pregunta; no se supone. Las condiciones se evalúan en tres estados: `cumple`, `no_cumple`, `faltan_datos`.
- Todo dato publicado lleva fuente oficial y fecha de revisión. No se inventan direcciones ni plazos.
- Sin cuentas en el piloto: el progreso vive en el navegador y no se guardan datos personales en servidor.

## Stack

Monorepo con pnpm y Turborepo, TypeScript estricto, Node 24.

```
apps/web        Next.js (App Router) y Tailwind, mobile-first
apps/mobile     Hueco reservado para Expo, fuera del workspace
packages/core   Dominio y lógica, sin dependencias de UI ni de framework
packages/contenido  Itinerarios verificados; se validan con core. Revisión en docs/revision-*.md
```

TypeScript está fijado en 6.0.x porque `typescript-eslint` aún no admite la 7, y ESLint en 9 porque los plugins de `eslint-config-next` aún no admiten la 10.

## Dominio (`packages/core`)

- `perfil`: datos opcionales del usuario. Para añadir un dato, se declara en `CAMPOS` y `PerfilSchema`.
- `condicion` y `evaluar`: reglas JSON y motor de tres estados. Un rango que no permite decidir da `faltan_datos` con motivo `impreciso`.
- `territorio`: códigos INE y qué ámbito cubre cada territorio.
- `plazo`: plazos relativos en días naturales. Los días hábiles se modelan como `sin_calculo`, no se calculan.
- `itinerario`: pasos, documentos y validación del grafo. Todo paso necesita una variante estatal y todo documento de trámite, un paso previo que lo produzca.
- `plan`: combina itinerario, perfil, territorio y avance. Nunca muestra variantes en borrador.

Exigimos un 100 % de cobertura en `core`, y `src/__fixtures__` solo contiene datos de prueba, no contenido publicable.

## Comandos

```
pnpm install
pnpm dev
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm format
```

Turbo necesita `pnpm` en el PATH. En Windows, si Node está en `C:\Program Files`, `corepack enable pnpm` requiere una terminal de administrador; `corepack pnpm <comando>` no basta para las tareas de Turbo.

## Convenciones

- El dominio se nombra en castellano (`itinerario`, `paso`, `territorio`).
- `packages/core` solo contiene funciones puras; la fecha actual se pasa como parámetro.
- Una rama y un PR por fase, siempre hacia `development`. Antes de cerrar una fase deben pasar lint, typecheck, tests y build.
- Las acciones de GitHub se fijan a un commit exacto, con la versión en un comentario.
- Mantener este archivo al día.

## Ramas y lanzamientos

- `development` integra el trabajo; `master` contiene solo lo que se lanza.
- Para lanzar: PR de `development` a `master` y, tras fusionarlo, ejecutar el workflow **Lanzamiento** sobre `master` eligiendo patch, minor o major. Repite CI y seguridad, crea la etiqueta `vX.Y.Z` y el GitHub Release con notas generadas.

## Pipeline

- `ci.yml`: formato, lint, tipos, tests y build.
- `seguridad.yml`: OSV-Scanner (vulnerabilidades y paquetes maliciosos), Gitleaks (secretos), Semgrep (código) y ClamAV (malware). Se ejecuta también cada lunes.
- `osv-scanner.toml`: excepciones de vulnerabilidades, siempre con motivo y caducidad.
- `dependabot.yml`: actualizaciones semanales hacia `development`, y pnpm no instala versiones con menos de 7 días.
- El repo es privado: CodeQL y dependency-review requieren GitHub Advanced Security, por eso no se usan.

## Fases

0. Scaffolding, tooling y CI.
1. `core`: territorio, itinerarios, dependencias entre pasos y condiciones de tres estados.
2. Contenido: itinerario de nacimiento en Granollers, con los datos pendientes confirmados.
3. Web: situación y municipio, preguntas mínimas, itinerario, checklist, SEO y e2e con Playwright.
4. Más itinerarios y municipios.
5. Despliegue en Vercel, al final; hasta entonces se trabaja en local.

## Experiencia

Inicio con una sola pregunta en texto libre, interpretada en el dispositivo por `encaminar` y siempre confirmada. Después, preguntas de una en una, solo las que afectan al caso. Por último, resultado a todo el ancho: lista de pasos y detalle del paso actual. No volver a mostrar todo el contenido de golpe.

## Municipios

La ubicación siempre se pide por municipio, nunca por provincia. `apps/web/public/municipios.json` se genera con `scripts/generar-municipios.py` a partir del diccionario anual del INE, y conviene regenerarlo cada año.

## Vista previa del contenido

Con `pnpm dev` (o `NEXT_PUBLIC_VISTA_PREVIA=1` en la compilación) la web muestra los borradores con un aviso, para poder revisarlos. Una compilación normal no los muestra ni los indexa hasta que todo el itinerario esté `revisada`. No activar esa variable en producción.
