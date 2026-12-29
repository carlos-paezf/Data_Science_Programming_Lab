# Registro de continuidad

- **Objetivo:** DSP-1, cerrado con GO el 2026-12-22 (`docs/veredicto.md`). Candidato 4, huella `a89184535cbf`. Verificado sin Git; repositorio local creado después, a petición del docente.
- **Decisiones:** `docs/diseno.md`, apartado 7. **Hallazgos:** `docs/hallazgos.md`. **Pruebas:** `docs/resultados.md`.
- **Pendientes bajos:** O1, O2 y D-1 en `docs/hallazgos.md`; riesgos en `docs/resultados.md`.
- **Próxima acción:** DSP-2 (`coordenadas`, `demoras`, `promedio`) solo si el docente lo pide. Antes, repetir `npm test`, `npm run verify:python` y `npm run e2e`.

## DSP-1.1

- **Estado:** GO en local el 2026-12-23 (`docs/informe-1.1.md`). Candidata 6, huella `8f042a1847cf`, sobre `7effb3a`. Sin commit ni publicación.
- **Contrato:** `docs/diseno-1.1.md`; donde difiere, prevalece sobre `docs/diseno.md`. **Pruebas:** `docs/pruebas-1.1.md`.
- **Próxima acción:** commit y push solo si el docente lo pide; el push a `main` publica. Después, comprobar el flujo de GitHub y el sitio.

## DSP-1.2

- **Estado:** GO en local el 2026-12-23 (`docs/informe-1.2.md`). Candidata 5, huella `f7ee8e18f427`, sobre `d37c372`. Publicado el 2026-12-23 con `8518669` (informe, «Publicación»).
- **Contrato:** `docs/diseno-1.2.md` (prevalece §9). **Reglas de interfaz:** `DESIGN.md`. **Pruebas:** `docs/pruebas-1.2.md`. **Casos nuevos:** `docs/guia-caso.md`.
- **Próxima acción:** ninguna pendiente de 1.2.

## DSP-2

- **Estado:** GO CONDICIONAL en local el 2026-12-27 (`docs/informe-2.md`); abierta la intermitencia de R1-10 en Windows. Candidata 12, huella `4c453a0a0d33`, sobre `8518669`. Publicado el 2026-12-27 con `861b2ff`; flujo de GitHub correcto, sitio sin revisar en navegador.
- **Contrato:** `docs/diseno-2.md` (prevalece §9, hasta R17). **Pruebas:** `docs/pruebas-2.md`. **Casos nuevos:** `docs/guia-caso.md`. **Clase:** `docs/guia-docente.md`.
- **Próxima acción:** observar en teléfono si los estudiantes despliegan el código en la pausa.

## DSP-2.1

- **Estado:** GO CONDICIONAL en local, 2026-12-28, candidata k (`d506f8f490d5`), sobre `861b2ff`. Sin commit ni publicación.
- **Contrato:** `docs/diseno-2.1.md`. **Pruebas:** `docs/pruebas-2.1.md`. **Informe:** `docs/informe-2.1.md`.
- **Condición abierta:** R1-10 en Windows, un problema de captura heredado de DSP-2.
- **Próxima acción:** decidir el commit y la publicación, y si `playwright.config.ts` baja de 5 a 3 procesos.
