# Hallazgos de la revisión adversarial · DSP-1

Candidato 1: huella `f03a8c3f14e6…` (92 archivos aprox., `tools/inventario.mjs`). Revisores independientes R1, R2 y R3. Críticos: 0. Altos: 0.

| ID | Gravedad | Requisito | Escenario mínimo | Esperado | Observado | Evidencia | Responsable | Estado |
|---|---|---|---|---|---|---|---|---|
| R1-1 | Media | 4, tipos | `indices`, L2, «Por qué» | Razón cierta | «Un número sin comillas es un entero» (3.5 es float) | `narracion.ts` | motor | cerrado en candidato 3 (véase ronda 2) |
| R1-2 | Media | 4, vacia | Glosario o Ampliar con `vacia` | Regla condicionada a n ≥ 1 | «longitud − 1» daría -1 | `glosario.ts`, `capitulos.ts`, guía | motor, integración | cerrado en candidato 2 |
| R1-3 / R2-8 | Media | 3.2, 6.3.5 | Bloqueo en paso 0; alias en p3 | Texto acorde al estado | Evidencia y «Datos previstos» fijos | `VistaCaso.tsx` | interfaz | cerrado en candidato 2 |
| R1-4 | Baja | 6.3.3 | `tipos/invalido` p2, Historial | Fallo marcado | Se describe como realizado | `Paneles.tsx` | interfaz, motor | cerrado en candidato 2 |
| R1-5 / R2-1 | Media, obligatorio | 3.3 | `indices` bloqueada, árbol accesible | Índice negativo por celda | Solo posición positiva | `descripcion.ts` | interfaz | cerrado en candidato 2 |
| R1-6 | Baja | 4, copia | Presentación, pausa en L2 | Alcance superficial explicado | La pausa lo ocultaba | `VistaCaso.tsx` | interfaz | cerrado en candidato 3 (véase ronda 2) |
| R2-2 | Media, obligatorio | 3.3 | Enter mantenido en «Revelar respuesta» | Segundo gesto | Se confirma solo | `PanelPrediccion.tsx` | interfaz | cerrado en candidato 2 |
| R2-3 | Media | 3.3 | `alias-fuera` bloqueada | Opciones con distinto recuento | Todas dicen «una lista» | `capitulos.ts` | motor | cerrado en candidato 2 |
| R2-4 | Media | 3.3 | Revelar/Cancelar; Avanzar hasta el final | Foco lógico | Foco perdido; Espacio reinicia | `PanelPrediccion.tsx`, `VistaCaso.tsx` | interfaz | cerrado en candidato 3 (véase ronda 2) |
| R2-5 | Media-baja | 7.2.4 | Portapapeles rechazado | Alternativa que se cierra | Tapa los selectores | `VistaCaso.tsx` | interfaz | cerrado en candidato 3 (véase ronda 2) |
| R2-6 | Media-baja | 3.3 | Glosario abierto y Shift+Tab | Foco visible | Controles tapados | `estilos.css` | interfaz | cerrado en candidato 3 (véase ronda 2) |
| R2-7 / R3-4 | Baja | 3.3 | `setItem` lanza, `getItem` no | Sigue bloqueada | Bloqueo perdido | `almacen.ts` | integración | cerrado en candidato 2 |
| R2-9 | Baja | 3.3 | Índice ↔ caso con teclado | Foco en la vista nueva | Foco en `body` | `App.tsx` | integración | cerrado en candidato 2 |
| R3-1 | Media | 6.2 | Fallo puntual del fragmento diferido | Reintento | Error hasta recargar | `App.tsx` | integración | cerrado en candidato 2 |
| R3-2 | Media | 8.2 | Inventario antes y después de e2e | Misma huella | e2e reescribe evidencia | `visual.spec.ts` | pruebas | cerrado en candidato 2 |
| R3-3 | Media | 7.2.3 | Mutar solo `detalle` o el resaltado | Alguna prueba falla | Ninguna | `tests/`, `e2e/` | pruebas | cerrado en candidato 3 (véase ronda 2) |
| R3-5 | Baja | 7.2.4 | Velocidad y capítulo en marcha | Probado | Sin prueba | `controles.spec.ts` | pruebas | cerrado en candidato 2 |
| R3-6 | Baja | 7.1 | Equipo lento | Prueba estable | Espera frágil | `visual.spec.ts` | pruebas | cerrado en candidato 2 |
| R3-7 | Baja | 7.1 | `dist/` obsoleto | Aviso o fallo | Se prueba lo antiguo | `servidor.mjs` | pruebas | cerrado en candidato 3 (véase ronda 2) |
| R3-8 | Baja | 6.2 | Aviso fuera de evaluación | Sin código muerto | Rama inalcanzable | `VistaCaso.tsx` | interfaz | cerrado en candidato 2 |
| R3-9 | Entrega | 7.2.7 | — | Resultados y veredicto | Faltaban | `docs/` | director | cerrado en candidato 3 (véase ronda 2) |

## Ronda 2 · candidato 2, huella `e2918c973908…`

Tres revisores nuevos. Críticos: 0. Altos: 0. Los contraejemplos originales no se reproducen salvo lo indicado.

| ID | Gravedad | Requisito | Escenario mínimo | Esperado | Observado | Responsable | Estado |
|---|---|---|---|---|---|---|---|
| R1b-1 (de R1-6) | Media | diseño 4 | `alias`, Presentación, pausa en L2 | Solo la pregunta | «Por qué» contesta la mitad | interfaz, motor | cerrado en candidato 3 |
| R1b-2 (de R1-1) | Baja | 8.2 R1 | `indices` L2, «Por qué» | Razón cierta | `1e3` y `True` la contradicen | motor | cerrado en candidato 3 |
| R2b-1 | Media | 7.2.4 | `indices/fuera` 140 %, panel abierto | Escena completa | Lista recortada | interfaz | cerrado en candidato 3 |
| R2b-2 | Media | 3.2 | `copia` 115 %, panel abierto | Flecha de cupos solo a A | Cruza B | interfaz | cerrado en candidato 3 |
| R2b-3 (de R2-4) | Media-baja | 3.3 | Entrar en evaluación con → | Foco lógico | `body` | interfaz | cerrado en candidato 3 |
| R2b-4 | Baja | 3.3 | Evaluación, ↓ dos veces en Variante | Foco en el selector | Salta a la pregunta | interfaz | cerrado en candidato 3 |
| R2b-5 | Baja | 3.3 | Revelar, avanzar, retroceder | Anuncio del estado | Repite «Se reveló» | interfaz | cerrado en candidato 3 |
| R2b-6 | Baja | diseño 4 | Panel abierto a 1280×720 | Explicación visible | Queda fuera | interfaz | cerrado en candidato 3 |
| R2b-7 (de R2-5) | Baja | 7.2.4 | Copiar enlace | No tapa selectores | Aviso 4 s encima | interfaz | cerrado en candidato 3 |
| R3b-1 | Media-baja | 3.3 | ↓ dos veces en Capítulo | Llega al tercero | El foco salta al h1 | integración | cerrado en candidato 3 |
| R3b-2 (de R3-1) | Baja | 6.2 | Fallo de carga en segundo plano | Se reintenta | Muestra error sin intentar | integración | cerrado en candidato 3 |
| R3b-3 (de R3-7) | Baja | 7.1 | Borrar una fuente; fechas futuras | Sin `dist/` obsoleto ni falso bloqueo | Ambos ocurren | integración, pruebas | cerrado en candidato 3 |
| R3b-4 (de R3-3) | Baja | 7.2.3 | Mutar «copia de A», «mismo objeto», «lee» | Una prueba falla | Ninguna | pruebas | cerrado en candidato 3 |
| R3b-5 | Baja | 7.2.5 | CSP en las pruebas de reintento | Se detecta | Tolerado | pruebas | cerrado en candidato 3 |
| R3b-6 | Baja | 7.2.7 | `resultados.md` | Exacto | Exagera panel y CSP | pruebas | cerrado en candidato 3 |
| R3b-7 | Baja | 8.4 | `registro.md`, `diseno.md` | Vigentes | Desactualizados | director | cerrado en candidato 3 |

## Ronda 3 · candidato 3, huella `7fd86fee1afe…`

Los pendientes de la ronda 2 quedaron cerrados por los revisores. Críticos: 0. Altos: 0.

| ID | Gravedad | Requisito | Escenario mínimo | Esperado | Observado | Responsable | Estado |
|---|---|---|---|---|---|---|---|
| R1c-1 / R2c-1 | Media | diseño 4, 3.3 | `indices/ultimo` bloqueada, 1280×720 al 115 % o 390 px | La flecha no señala una celda | Termina bajo la celda -1, junto a `i` | interfaz | cerrado en candidato 4 |
| R2c-2 | Baja | diseño 5 | Enlace manual abierto y pantalla completa rechazada | Aviso visible | Solo texto accesible | interfaz | cerrado en candidato 4 |
| R2c-3 / R3c-1 | Baja | 3.3 | Panel abierto y Atrás a otro capítulo | Foco útil | `body` | interfaz, integración | cerrado en candidato 4 |
| R3c-2 | Baja | 7.2.7 | `npm run e2e -- --headed` en PowerShell | Llega a Playwright | npm lo consume | integración | cerrado en candidato 4 |
| R3c-3 | Baja | 7.2.7 | `DSP_EVIDENCIA` en la consola | No persiste | Queda activa | integración | cerrado en candidato 4 |

## Cierre · candidato 4, huella `a89184535cbf…`

R1, R2 y R3 comprobaron los contraejemplos sobre el candidato 4: sin defectos críticos, altos ni medios. Bajos, no bloquean:

| ID | Gravedad | Descripción | Estado |
|---|---|---|---|
| C4-1 | Baja | Frase inexacta sobre mutaciones en `resultados.md` | corregida |
| O1 | Baja | Foco al cambiar a mano la variante en la URL con un panel abierto | aceptado, pendiente |
| O2 | Baja | En 390 px la flecha apilada coincide con el borde de la tarjeta | aceptado, pendiente |
| D-1 | Baja | Barra de desplazamiento innecesaria en el índice | aceptado, pendiente |
