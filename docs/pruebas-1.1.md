# Pruebas · DSP-1.1

Valores esperados: `e2e/contrato.ts` (escrito desde `diseno-1.1.md`) y `tests/fixtures`. Del producto solo se importan textos de contenido (frase, ensayo, textos reservados), nunca lógica para decidir lo correcto. Conjunto crítico: `npx playwright test --grep @critico` (28, raíz y subruta, sin medir texto).

## Archivos nuevos

| Archivo | Bloque | Cubre |
|---|---|---|
| `enlaces.spec.ts` | B | 11 enlaces × 2 bases en contexto limpio, tabla 3, conflicto, errores de `v`, flechas, tecla mantenida |
| `preguntas.spec.ts` | A | pares éxito/fallo, contador, una pregunta, guía y ayuda, rótulos negativos |
| `geometria.spec.ts` | E | cruce a 1363×936, 6 ventanas × 4 tamaños × 2 fuentes, 390×844 sin desplazar |
| `movimiento.spec.ts` | C | interrupciones, movimiento reducido, ritmo |
| `indice.spec.ts` | C | índice, paso cero, controles, revelada, ensayo |
| `comparacion.spec.ts` | D | tabla L2–L4, origen intacto, disponibilidad, móvil |
| `criticos.spec.ts` | todos | `@critico` |

## Pruebas anteriores adaptadas

Ninguna tolerancia cambia.

| Prueba | Cambio | Requisito |
|---|---|---|
| `controles`: reproducir, velocidad, cambios durante la reproducción | Avanzan el reloj hasta el paso; los tiempos exactos pasan a `movimiento` | S9 |
| `controles`: velocidad en caliente | La velocidad está en «Opciones», que pausa: se comprueba entre reproducciones | S5, S9 |
| `controles`: teclado, Tab, paneles, portapapeles y pantalla | «Guía de repaso», «Opciones», acción principal, «Iniciar evaluación» | S3, S5, S7 |
| `variantes`: 22 recorridos | Máximo = líneas, acción principal y su rótulo final, negativos desde L3 (§4) | S4, S7 |
| `variantes`, `controles`: nombres de variante | Etiquetas nuevas | §2 |
| `detalle`: frase de lectura | Se lee en la guía | S6 |
| `evaluacion`: fugas | Invitación, consigna, comprobación y frase entre lo reservado; URL con `v`; «Línea» | S1, S2, S4 |
| `evaluacion`: bloqueo y modos | Sin radios ni botón en evaluación | S3 |
| `evaluacion`: enlace copiado | La pestaña nueva recibe el mismo programa | S1 |
| `evaluacion`: revelar y salir | «Elegiste», alternativas plegadas, «Salir de la evaluación» | S11, S3 |
| `regresiones` R1-3/R2-8 | «Datos de entrada» | §4 |
| `regresiones` R1-5/R2-1 | Índice negativo ausente antes de L3 y presente después | §4 |
| `regresiones` R1-1, R1-2, R1-6 | Se leen en la guía («Ampliar» y «Glosario» unidos) | S5, S6 |
| `regresiones` R2-3 (4) | 2 pruebas: cada par de variantes ofrece opciones idénticas (más fuerte) | S2 |
| `ronda2` R2b-3 (4 gestos en radios) | 3 gestos en «Iniciar evaluación»; las flechas, en `enlaces` | S3 |
| `ronda2` R2b-4 | Parte de la versión 1 y mira la posición, no el valor | S1 |
| `ronda2`, `ronda3`: paneles y atajos | «Guía de repaso», «Ayuda docente», «Opciones» | S5 |
| `ronda2` R2b-7 | El aviso de pantalla se provoca con F | S5 |
| `rutas`: índice | «Acerca del simulador» plegado; caso `v` no válido | §4, S1 |
| `visual`: orden a 390 px | Consigna, código, diagrama, explicación | S8 |
| `visual`: tamaños y paneles | Menú recogido bajo 700 px | S8, S5 |
| `tests/detalle` | Tramo `invalido` | §2 |

`desplazamiento.spec.ts` no cambia.

## Supuestos (confirmar)

1. El deslizador conserva el nombre «Paso» y los diálogos el botón «Cerrar panel».
2. `invalido.hasta` es exclusivo.
3. Las consignas de referencias con `copy()` e índice 3 siguen la forma literal de `e2e/contrato.ts`.
4. «Una tecla mantenida no lo activa»: se exige que no encadene revelar ni elegir.
5. La fuente ancha es Verdana o DejaVu Sans; sin ninguna instalada, esa mitad de la matriz no aporta.

## Correcciones tras la primera ejecución integrada (482 pasan, 62 fallan)

Ninguna tolerancia cambió. `ronda2.spec.ts` no había quedado adaptada en la entrega anterior (fallo del guion de cambios, no detectado por el typecheck); ahora sí.

| Grupo | Fallos | Causa (prueba) | Corrección |
|---|---|---|---|
| `ronda2` nombres antiguos | 37 | sin adaptar | aplicada la tabla anterior (S1, S3, S5, S7) |
| `geometria` | 16 | `desplegar` consultaba el menú antes de cargar la vista | espera la vista |
| `regresiones` R2-5, `ronda3` R2c-2 | 4 | «Copiar enlace» está tras el menú bajo 700 px | se despliega |
| `controles` teclado | 1 | la «r» sobre «Capítulo» elige otro capítulo de forma nativa | «f» en ese selector; se añaden los controles de «Opciones» |
| `controles` paneles | 1 | texto de ayuda de 1.0 | líneas de `ayudaDocente` del capítulo |
| `enlaces` sin nada guardado | 1 | borraba después de normalizarse la URL | borra antes de abrir |
| `preguntas` huella | 2 | comparaba los datos del programa en el anuncio | se normalizan y se exige que el anuncio no diga el resultado |
| R1b-2 (aparecieron al adaptar) | — | «Sin comillas, -1 es un número entero» no es una regla | exige dígitos o el entero del programa, también en «Por qué» de la guía |
| R2b-1/2/6 a 390 px (aparecieron al adaptar) | — | medía antes de desplegar el menú | despliega y después mide |
| `geometria` 320×640 ancha | — | `auditoria` suponía fija toda `.controles` | la capa se decide por `position`; se añade que cada control enfocado quede libre |

Añadido por las «Precisiones»: texto de la guía antes de p* y glosario oculto, «Sin ejecutar» bloqueada en el paso 0, aviso de pantalla dentro de «Opciones».

## Ronda 1: regresiones y adaptación a S12

`e2e/revision11.spec.ts` tiene una regresión por hallazgo de «DSP-1.1 · Ronda 1» (R1-02, R1-03, R1-04 y R2-3 son de texto y quedan en las pruebas unitarias). Ejecutado contra una copia de la candidata 1: 82 fallan y 28 pasan (110 pruebas).

Pasan ya en la candidata 1 (controles de regresión, no reproducciones): Enter y Espacio mantenidos (R2-6); foco sin elección (R2-7); flechas en referencias (R1-05); Escape y 1280 px en el enlace manual (R3-5); «nuevo» en `indices/ultimo` (R3-3); selector al 100 % (R3-6); doble clic en «Salir» salvo a 1024 px (R2-4) y en «Confirmar» salvo a 1024 px (R2-5). El fallo de «Salir» a 1024 px anotado antes era de la prueba (pulsaba fuera de la ventana).

Movimiento de L3: las animaciones se detienen y se muestrean cada 60 ms. La celda escrita se compara por píxeles (nunca vacía); la leída no se resalta antes de que la comprobación y `n + i` sean visibles; la maqueta previa no se desplaza.

Geometría: se añade fuente ancha (Verdana/DejaVu) en la revelada de referencias en L3 a 1280×720, sin desplazamiento vertical, y en la comparación móvil (85–140 %). En la candidata 1 fallan `alias-fuera` y `copia-fuera` (39 px).

Adaptación a S12: `ruta()` de `e2e/apoyo.ts` genera `modo` y `v` en los tres modos; las aserciones de dirección de `controles`, `enlaces`, `indice`, `rutas` y `variantes` exigen `v`. Las direcciones escritas a mano con `variante` se conservan como enlaces antiguos.

Cierre sobre el producto integrado: las opciones se reconocen por sus fragmentos contractuales (`e2e/contrato.ts`), no por la frase completa; `enlaces.spec.ts` exige que las versiones hermanas ofrezcan las mismas. En la maqueta de L3 la posición es exacta y el tamaño solo admite redondeo subpíxel (menos de 0,5 px).

Mutaciones en copia: celda resaltada desplazada en `Escenario` (10 fallos e2e, ninguno unitario ni `@critico`); `construirEnlace` sin `v` (83 e2e, 13 unitarios).

## Ronda 2

`e2e/revision11b.spec.ts` (104 pruebas): 92 fallan en una copia de la candidata 2. Las flechas se miran por píxeles fotograma a fotograma. R2-8 compara DOM (palabras incluidas; datos citados y números neutralizados) entre variantes con el mismo código, y el tamaño de los huecos reservados; la comparación de DOM va en `@critico`. `tipos/texto` queda fuera por tener otro código.

## Ronda 3

`e2e/revision11c.spec.ts` (404 pruebas): R3-11 y R3-12 miden «Salida» y el diagrama entre todos los pasos (11 variantes, tres modos, 1280×720, 1363×936 y 390×844, 100 y 140 %, fuente normal y ancha; en evaluación, antes y después de revelar por separado), con más de 1 px como salto. R1-09 compara el contador por píxeles en L2 a 1× y 0,5×. Contra una copia de la candidata 3: 193 fallan y 211 pasan (185 de posición; hasta 156 px en «Salida» y 34 px en el diagrama; y los 8 de R1-09). L-1 y L-2 conservan sus pruebas anteriores. R3-13 no tiene regresión propia.

## Ronda 4

R1-10 en `e2e/revision11c.spec.ts`: en las 11 variantes, a 1× y 0,5×, al avanzar, retroceder y saltar, cada fotograma de cada contador debe ser idéntico (por píxeles) al reposo anterior o al siguiente, sin volver atrás; el texto en reposo se contrasta con la referencia CPython de `tests/fixtures`. Una hoja de estilo de prueba iguala el suavizado del texto. `referencias/alias` en L3 va en `@critico`. Copia de la candidata 4: 6 fallan y 18 pasan; `src/` corregido: 24 pasan.

## Candidata 5 (`353b280aee6b`)

Linux: `@critico` con fuentes de la imagen 46/46 y suite completa con DejaVu 1205/1205. Windows en copia limpia: 539 unitarias, `verify:python` 420/420 y e2e 1205/1205. No se rehicieron las capturas: las de `docs/evidencia/1.1/` son de la candidata 4.

R1-11 y R3-15 en `e2e/revision11c.spec.ts`: contra una copia de la candidata 5, 54 de 55 fallan (pasa solo R3-15 en `indices/vacia` a 1920×1080). R1-11 exige el mismo fotograma de muestreo (cada 2,5 % de la secuencia): la lista se ve 420 ms antes que su contador a 1×; nombres e impresión, 60 ms antes.

## Cierre sobre la candidata 6

Windows (raíz y copia limpia): 539 unitarias, `verify:python` 420/420 y e2e 1260/1260. Linux: `@critico` 46/46 y suite completa con DejaVu 1260/1260.
Las capturas «después» de `docs/evidencia/1.1/` se rehicieron desde esta candidata y sustituyen a las citadas arriba.
Mutaciones en copia, solo con `@critico`: celda contigua, 8 fallos; enlace sin `v`, 2 fallos.
