# Pruebas · DSP-2.1

Contrato: `diseno-2.1.md`. Aquí, lo que cambió de alcance. Las órdenes son las de `CLAUDE.md`.

No se retiró ningún archivo de pruebas ni se subieron tolerancias o plazos.

## Pruebas nuevas

- `e2e/dsp21.spec.ts`: entrada por defecto, enlaces, historial, progreso, explicación de cada paso, ausencia de preguntas en Presentación, disposición, y Reproducir hasta el final o la excepción a 0,5×, 1× y 2×.
- `e2e/dsp21-reproducir.spec.ts`: seguimiento de la página al reproducir, desplazamiento con el dedo, idea clave a la vista y anuncios del último paso.
- `src/domain/explicacion.test.ts`: la explicación sale de la traza.

## Garantías sustituidas: Presentación

| Prueba | Antes | Ahora |
|---|---|---|
| Ayudante `sinPausa` (once archivos) | Quitar la pausa para recorrer Presentación | Presentación no tiene pausa: el mismo recorrido, sin paso previo |
| `indice`, `rutas`, `dsp2`, `banco`, `variantes`, `estudio`: entrada | La tarjeta y el enlace corto abren Estudiar | Abren Presentación; se pasa a Estudiar y sigue el recorrido anterior |
| `indice`, casilla de pausa | Marcada | No existe; Presentación aparece elegida |
| `indice`, foco al entrar | En la pregunta | En el propósito |
| `controles`, reproducir | Se detiene en la predicción | No se detiene; en ese punto se lee la explicación |
| `controles`, pasar a Estudiar | Conserva la predicción de Presentación | Empieza sin intento |
| `evaluacion`, ida y vuelta | Presentación dejaba «Viste…» | Paso, opción y pista intactos, sin «Viste…» |
| `preguntas`, equivalencia acierto y fallo | Anuncio idéntico en los tres modos | En Presentación el anuncio explica con datos; se compara lo demás |
| `preguntas`, un solo enunciado | Consigna y pregunta en Presentación | Propósito una vez, sin pregunta; Estudiar, como antes |
| `preguntas`, Ayuda | Cambia en la predicción | En Presentación es igual antes y después |
| `fugas` C1, `revision11` R1-06, `revision11b` R3-10 | La pausa, en Presentación | La pausa, en Estudiar |
| `ronda2` R1b-1 | La pausa no adelanta el resultado | En ese paso no hay pregunta ni se anuncia la excepción futura |
| `variantes`, contadores | Ocultos hasta la predicción | Reales en todos los pasos de Presentación; ocultos en `fugas` y `revision11c` para la práctica |
| `estudio`, retos | Reto en Presentación | Reto en Estudiar, con la predicción resuelta |
| `estudio`, «Ver qué cambió» | Ausente con la región Predicción | Ausente en Estudiar con la pregunta pendiente |
| `visual` a 390 px | «Pregunta», primero | «Objetivo», primero |
| `incidencias` a 1024×768 | Pregunta entera sobre la barra | «Qué ocurrió», entero sobre la barra; pierde la etiqueta `@base` |
| `geometria`, estados | Pausa auditada en Presentación | Paso en Presentación, y pausa y escritura en Estudiar |

## Garantías sustituidas: progreso

Antes había un intento por caso; ahora, uno por caso, versión y modo (P5 a P7b).

| Prueba | Antes | Ahora |
|---|---|---|
| `navegacion.test`, otra versión | Practicarla reemplaza lo guardado | No reemplaza nada: las dos se recuperan |
| `navegacion.test`, propiedad | La respuesta se recupera desde algún sitio, con excepciones | Cada versión y modo se recupera en su enlace, salvo reintento; sin excepciones |
| `navegacion.test`, «Volver a estudiar» | Vuelve a la versión de partida | Abre la versión que se ve; la de partida sigue en su enlace |
| `sesion.test`, `estudio.test` | Campo `origen` | Desaparece; se prueba la recuperación por versión y modo |
| `estudio.test`, exploración de estados | Más de 1000 estados | Más de 200: el estado ya no combina dos sesiones |
| `almacen.test`, `enlaces` | Una entrada por caso | Un intento por versión y modo, descarte uno a uno y conversión del formato anterior |
| `estudio`, abandonar en el teléfono | Al volver, paso 0 | Al volver, el ejercicio como estaba |

## Deja de cubrirse

- Que el anuncio de Presentación sea idéntico tras acierto y fallo: ahora explica el resultado a propósito.
- La pausa dentro de Presentación: ya no existe.
