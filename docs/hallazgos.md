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

# DSP-1.1

Contrato: 15 hallazgos previos (H1–H15), en `docs/diseno-1.1.md`, apartado 6.

## Ronda 1 · candidata 1 (`8f67938e41ed`)

Tres revisores nuevos y separados. 0 críticos, 0 altos, 6 medios, 15 bajos. R1-06 y R2-6 son el mismo defecto.

| Id | Severidad | Hallazgo | Decisión |
|---|---|---|---|
| R2-1 | media | `&amp;v=03`, `V=03` o `version=03` abren otra versión sin avisar | corregir |
| R2-2 | media | `variante=fuera` o `invalido` en la barra de Presentación anuncian el fallo | corregir (S12) |
| R3-1 | media | En móvil el diagrama salta 48 px al entrar y salir de la pausa | corregir |
| R3-2 | media | En L3 de referencias la celda queda vacía 795 ms | corregir |
| R3-3 | media | Con Verdana, «nuevo» tapa parte de la `i` | corregir |
| R3-4 | media | En móvil la comparación salta 27–99 px | corregir |
| R1-01 | baja | La comprobación nombra una `i` que en referencias no existe | corregir |
| R1-02 | baja | «La lista original» cuando solo hay una | corregir |
| R1-03 | baja | «Cómo comprobarlo» de "7x" no menciona el fallo | corregir |
| R1-04 | baja | Explicación de `print()` demasiado general | corregir |
| R1-05 | baja | A 320 px la flecha sale 2 px del panel | corregir |
| R1-06, R2-6 | baja | Mantener → o hacer doble clic cruza la pausa | corregir |
| R2-3 | baja | Con índice 3, la opción correcta es la más larga | corregir; la pregunta la fija el encargo |
| R2-4 | baja | Doble clic en «Iniciar evaluación» enfoca otro control | corregir |
| R2-5 | baja | Doble toque en «Confirmar revelación» abre el desplegable | corregir |
| R2-7 | baja | Tras revelar, el foco salta la elección | corregir |
| R3-5 | baja | Foco perdido al cerrar el enlace manual en móvil | corregir |
| R3-6 | baja | A 320 px y 140 % los selectores recortan el índice de la variante | corregir |
| R3-7 | baja | Con Verdana, evaluación de referencias pide 759 px de alto en L3 | corregir |
| R3-8 | baja | La celda se ilumina antes de comprobar el rango | corregir |

## Ronda 2 · candidata 2 (`5d055912428f`)

Los mismos revisores comprobaron sus 21 hallazgos: 20 resueltos y R2-3 parcial (se igualaron las longitudes; la diferencia de redacción entre índice 1 e índice 3 viene del encargo, que fija una pregunta y pide adaptar la otra: aceptado).
Nuevos: 0 críticos, 0 altos, 3 medios, 5 bajos.

| Id | Severidad | Hallazgo | Decisión |
|---|---|---|---|
| R1-07 | media | En L3 la flecha de `prueba` desaparece 0,4 s y se redibuja, como si se reasignara | corregir |
| R2-8 | media | El hueco reservado de la anotación dice «No se completó» y mide más en las variantes que fallan (causado por la corrección de R3-1) | corregir |
| R3-9 | media | Tras revelar, el diagrama sube 6–53 px al comprobar L2 o L3 en escritorio | corregir |
| R1-08 | baja | En L2 la flecha aparece antes que su nombre | corregir |
| R2-9 | baja | Se rechazan enlaces con parámetros de rastreo tras `#` | corregir: se ignoran `utm_*`, `fbclid` y `gclid` |
| R2-10 | baja | La guarda táctil descarta una corrección rápida entre dos opciones contiguas | corregir |
| R2-11 | baja | En móvil, «Salir de la evaluación» deja el foco en `body` | corregir |
| R3-10 | baja | Doble toque en la pausa ejecuta también la línea siguiente | corregir solo en ese gesto |

## Ronda 3 · candidata 3 (`695cf87a118e`)

R1, R2 y R3 dan por resueltos sus hallazgos de la ronda 2. Nuevos: 0 críticos, 0 altos.

| Id | Severidad | Hallazgo | Decisión |
|---|---|---|---|
| L-1 | media | Linux con DejaVu, comparación a 1280 px: las flechas cruzan «prueba» y «lista» | corregir |
| L-2 | media | Linux con DejaVu, `tipos/invalido` revelada: la salida sube 16-17 px en L2 | corregir |
| L-3 | baja | Evaluación bloqueada a 390×844: el diagrama sube 25 px (34 al 140 %) del paso 0 a L1 en 7 variantes | corregir |
| R1-09 | baja | En L2 el contador de nombres cambia 360 ms antes de que se vea el nombre | corregir |
| R3-11 | media | En exploración, la caja «Salida» se mueve hasta 110 px entre el paso 0 y L1 | corregir |
| R3-12 | baja | A 390×844, «Salida» baja hasta 64 px en la línea clave (156 al 140 %) | corregir si siguen visibles juntos pregunta, línea, dato y acción |
| R3-13 | baja | En evaluación de referencias a 1280×720 la celda mide 54 px, antes unos 69 | corregir solo si no reaparece R3-9 |

L-1 y L-2 los encontró la suite completa en Linux (774 pasan, 3 fallan), no un revisor. L-3 lo encontró la regresión `revision11c.spec.ts`; R3 había informado de 1 px como máximo.

## Ronda 4 · candidata 4 (`87dbefe9c8a7`)

| Id | Severidad | Hallazgo | Decisión |
|---|---|---|---|
| R1-10 | media | En L3 de referencias el contador baja a «1 nombre» 0,9 s (causado por la corrección de R1-09) | corregir |

L-1 no era un cruce del producto: el auditor comparaba las cajas del diálogo con el diagrama tapado detrás, que ahora no se dibuja (R1 lo confirma: 640 flechas, 0 cruces).

R1, R2 y R3 dan por resueltos el resto de hallazgos de la ronda 3 en la candidata 4. R2 no encontró nada nuevo.

| Id | Severidad | Hallazgo | Decisión |
|---|---|---|---|
| R3-14 | baja | En exploración la escala del diagrama depende del paso en que se entra (335 o 243 px de alto a 1363×936) | corregir |
| R3-12 (resto) | baja | A 390×844 y 100 %, «Salida» queda en parte bajo la barra en índices; con Verdana, oculta hasta desplazar 120 px | límite aceptado: reservar más impediría ver juntos pregunta, línea, dato y acción |
| R3-13 | baja | Celda de 54 px en evaluación de referencias a 1280×720 | límite aceptado: R3 la considera legible |

## Ronda 5 · candidata 5 (`353b280aee6b`)

R1-10 y R3-14 resueltos. R2 no encontró nada nuevo. Nuevos: 0 críticos, 0 altos, 0 medios, 2 bajos.

| Id | Severidad | Hallazgo | Decisión |
|---|---|---|---|
| R1-11 | baja | El contador de listas cambia 0,4 s después de dibujarse la lista | corregir |
| R3-15 | baja | En Exploración de referencias los paneles inferiores asoman 4-7 px sobre la barra | corregir |

La corrección de R3-15 se extendió a los tres capítulos: la prueba mostró la primera fila tapada también en tipos e índices a 1280×720.
Con fuente ancha (DejaVu, Verdana) la celda de referencias en Exploración a 1280×720 mide 50 px, para no tapar la primera fila; con la del sistema, 59 px.

## Ronda 6 · candidata 6 (`8f042a1847cf`)

R1-11 y R3-15 resueltos. R1, R2 y R3 no encontraron nada nuevo. Abiertos: solo los límites aceptados de R3-12 y R3-13.

# DSP-1.2

Tres revisores (A: estudiante; B: composición y clics; C: motor y rutas) y las pruebas. Solo lo que cambió el producto o queda como límite.

| Candidata | Origen | Severidad | Hallazgo | Decisión |
|---|---|---|---|---|
| 1 | B | alta | La acción principal cambiaba de ejercicio bajo el dedo | corregido (E1) |
| 1 | B | media | «Ver qué cambió» sin efecto; opciones ocultas sin aviso | corregido (E2, E3) |
| 1 | A | media | El índice, un enunciado y una opción delataban la respuesta; una explicación no correspondía a su opción | corregido (E5 y textos) |
| 1 | A | media | Sin explicación de la línea ya ejecutada; foco perdido tras la última pista | corregido (E4) |
| 1 | C | baja | Retos sin comprobar su opción correcta; guía de casos con pasos falsos | corregido, con prueba |
| 1 | Linux | media | Quince fallos de composición con fuente ancha | corregido |
| 2 | Dirección | media | El selector tapaba letras del título en teléfono | corregido, con prueba |
| 3 | B | media | Tres clics en «Comprobar» ejecutaban la línea siguiente | causa repetida: regla única de pulsaciones seguidas |
| 3 | A | baja | Un reto se delataba; el foco saltaba al diagrama | corregido |
| 3 | C | baja | Una prueba del banco no revisaba `tipos.ts`; guía incompleta | corregido |
| 4 | Linux | media | A 320×640 con DejaVu, la barra tapaba la primera línea en siete variantes | corregido, con prueba |
| 4 | C | baja | Precisiones de `DESIGN.md` y de la guía | corregido |
| 5 | B | — | Sin hallazgos nuevos | — |
| 5 | GitHub | media | Una prueba crítica con teclado no esperaba los 700 ms de E1 y fallaba a veces | corregida la prueba; la aplicación no cambia |

Límites aceptados: apartado «Límites» de `docs/informe-1.2.md`.

# DSP-2

Tres revisores por candidata, la suite y el barrido. Solo lo que cambió el producto o el contrato en las últimas candidatas.

| Candidata | Origen | Severidad | Hallazgo | Decisión |
|---|---|---|---|---|
| 7 | Dirección | media | La caja del 8 en `demoras` medía distinto al avanzar y al retroceder | corregido, con prueba |
| 8 | Python | media | La fila «Salida» de la comparación mostraba `IndexError` sin haber `print`; venía de DSP-1.2 | corregido: «sin salida» |
| 8 | Operabilidad | media | Los índices 3 y -4 sacaban la celda «no existe» de la pantalla | corregido, con límite en el validador |
| 9 | Operabilidad | media | Variantes con datos de distinto largo hacían fallar una prueba común | causa repetida cuatro veces: contrato R17 y barrido |
| 10 | Barrido | media | El aviso «lista sin elementos», ya invisible, ensanchaba la página 9 px | corregido, con prueba en la suite normal |
| 10 | Pruebas | media | Publicar un caso del banco rompía la comprobación de tipos | corregido |
| 11 | Suite completa | alta | El foco se perdía al ir Atrás con un panel abierto; entró en la 6 | corregido: orden fijo entre aplicación y vista; 45 pruebas |
| 12 | Windows | media | Con 8 procesos, los recorridos largos agotaban el plazo | 5 procesos; plazos intactos |

Límites aceptados: apartado «Límites» de `docs/informe-2.md`.

# DSP-2.1

Tres revisores (Progreso; Explicaciones; Uso: navegación, accesibilidad y práctica) y las suites. Solo lo que cambió el producto o queda como límite.

| Candidata | Origen | Severidad | Hallazgo | Decisión |
|---|---|---|---|---|
| a | Progreso | alta | Una autoevaluación resuelta se borraba al pasar por Presentación y elegir Estudiar | corregido, con prueba |
| a | Progreso | alta | Un estudio resuelto se perdía tras autoevaluarse en otra versión | corregido, con prueba |
| a | Progreso | media | Practicar otra versión borraba el intento anterior | corregido, con prueba |
| a | Explicaciones | media | Ideas sin explicar: los números de la división, qué lista no cambia, la causa del `KeyError` y el desglose de la expresión | corregido, con prueba |
| a | Uso | media | En teléfono, Reproducir escondía «Pausar» y movía la página a quien estaba leyendo | corregido, con prueba |
| a | Uso | media | La explicación quedaba cortada aunque cabía; con colores forzados no se veía el deslizador | corregido, con prueba |
| g | Progreso | alta | «Volver a estudiar» llevaba a otra versión y borraba la respuesta | causa repetida, un solo intento por caso: ahora hay uno por caso, versión y modo |
| g | Explicaciones | baja | Una razón repetida, el rango de índices oculto y el punto decimal sin explicar | corregido |
| g | Uso | baja | Deslizar desde la barra no soltaba el seguimiento; idea clave tapada a 600 px de alto | corregido, con prueba |
| h | Suite completa | media | La barra medía 72 px a 390 px de ancho, con un tope de 62 | corregido; tope intacto |
| i | Progreso | — | Sin hallazgos | — |
| i | Uso | media | Opciones prometía empezar en la pregunta aunque ya hubiera respuesta | corregido el texto, con prueba |
| i | Linux | media | Con fuente ancha, una frase añadida en la ronda anterior hacía desbordar 6 px el cierre de `promedio` | corregido: frase más corta |
| j | Explicaciones y Uso | baja | La primera corrección de Opciones prometía «verás tu respuesta» también a quien solo respondió en Estudiar o la dejó en el cierre | corregido, con prueba |
| k | Los tres | — | Sin hallazgos | — |
| i | Explicaciones | baja | «Responde verdadero o falso» podía leerse como consigna | corregido, con prueba |

Límites anteriores a DSP-2.1:

- Al avanzar muy deprisa en `promedio`, la flecha de `datos` queda a unos píxeles de su caja.
- En una columna, el deslizador puede quedar oculto al moverlo con las flechas.
- El foco se pierde al retroceder con ← desde un control del cierre.
- Los atajos R y F no se pueden desactivar (WCAG 2.1.4).
- Reproducir solo anuncia el final a los lectores de pantalla.
- No hay estilos de impresión.

Además, con inercia del panel táctil, pulsar Reproducir puede soltar el seguimiento; vuelve al pausar y reproducir.
