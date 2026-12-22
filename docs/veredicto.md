# Veredicto · DSP-1

**GO.** 2026-12-22, candidato 4, huella `a89184535cbfea17b6608014d0e08ceb65f1401b0e209474a546cc986a906db6` (`node tools/inventario.mjs`, sin Git).
Después de esa huella solo se editaron `docs/resultados.md`, `docs/hallazgos.md`, `docs/registro.md` y este archivo.

| Requisito | Esperado | Observado | Evidencia | Estado |
|---|---|---|---|---|
| Alcance | 3 capítulos, 11 variantes | 3 y 11 | `resultados.md` | cumple |
| Semántica | 6 impresiones, 1 ValueError, 4 IndexError | Igual; 420 de 420 contra CPython 3.13.3 | `npm run verify:python` | cumple |
| Motor | Determinista, reversible, inmutable | 382 de 382 | `npm test` | cumple |
| Interfaz y navegación | Variantes, controles, enlaces, raíz y subruta | 278 de 278 en Chromium 159 | `npm run e2e` | cumple |
| Predicción bloqueada | Sin fugas ni salto de la confirmación | Fuga por la flecha y confirmación con Enter corregidas; sin otras | `hallazgos.md`, `e2e/ronda3.spec.ts` | cumple |
| Proyección | 5 resoluciones; Presentación sin desplazamiento a 1280×720 | Cumplido al 100 % de texto | `docs/evidencia/` | cumple |
| Instalación limpia | `npm ci` a e2e sin material previo | Todo pasa (con caché de npm y Chromium ya presente) | `resultados.md` | cumple |
| Sin servicios externos y CSP | 0 solicitudes, 0 infracciones | 0 y 0 | e2e | cumple |
| Revisiones R1, R2, R3 | Sin críticos ni altos | 0 críticos, 0 altos, 0 medios abiertos | `hallazgos.md` | cumple |

## Revisión y modelos

Una revisión del diseño (15 hallazgos) y cuatro rondas sobre candidatos integrados, con tres ciclos de corrección. Quedan tres detalles bajos en `hallazgos.md`.

Modelos observados en los registros de sesión, iguales a los solicitados: `claude-opus-5-6` (dirección y siete instancias revisoras), `claude-sonnet-5-6`
(motor, interfaz, pruebas, integración), `claude-haiku-5-5` (apoyo). En las rondas 3 y 4 repitieron los revisores de la ronda 2.

## Límites

Los de `resultados.md`: Firefox, WebKit, lector de pantalla real, proyector físico, macOS y Linux sin probar; 320 px con defectos; evaluación con texto ampliado requiere desplazarse.
