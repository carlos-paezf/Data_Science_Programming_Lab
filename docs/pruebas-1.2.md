# Pruebas de navegador · DSP-1.2

Escritas desde `diseno-1.2.md` (§8 prevalece sobre §7, y §7 sobre lo anterior). Estado: adaptadas al producto ya integrado; los resultados de la última ejecución están al final.

Herramientas comprobadas: Node 22.15.0, Python 3.13.3, Playwright 1.65.2 con Chromium 1255 (también hay Firefox y WebKit instalados; la suite usa Chromium).

## Cómo se ejecuta

- `npm run build` y después `npx playwright test`. El `globalSetup` compila el banco en `node_modules/.cache/dspl-banco` (fuera de `dist/`) y `servidor.mjs` lo sirve en `/banco/`.
- `E2E_PORT` cambia el puerto. `E2E_DIST` y `E2E_BANCO` sirven y compilan en otras carpetas, para probar sin pisar `dist/` ni el banco de otro proceso: `npx vite build --outDir <carpeta> --emptyOutDir` y `E2E_DIST=<carpeta> E2E_BANCO=<otra> E2E_PORT=<puerto> npx playwright test --workers=3`.
- `E2E_SERVIDOR=<ruta a otro servidor.mjs>` sirve otra compilación y omite el banco.
- `--grep @critico`: fallos decisivos, en raíz y subruta.

## Archivos nuevos

| Archivo | Qué vigila |
|---|---|
| `incidencias.spec.ts` | Las cinco incidencias, con barra visible. No importa `src/` |
| `estudio.spec.ts` | Recorridos con solo toque y solo teclado, abandono y vuelta, autoevaluación, entradas repetidas, «Ir a las opciones», «Ver qué cambió» |
| `fugas.spec.ts` | p* pendiente en las 11 variantes y los dos modos con compuerta; C1; hermanas (DOM y cajas) |
| `banco.spec.ts`, `banco/` | Catálogo estirado a 320, 390, 768 y 1280, 100 y 140 % |
| `ajustes.spec.ts` | D1 (términos plegados en una columna, toque y teclado), D2 (desplazamiento mínimo al resolver), D3 (ningún texto visible ni accesible con «L» y número), D6 |
| `banco/ejemplo.ts` | Caso nuevo y completo («panaderia»), ejemplo de `guia-caso.md`; `banco.spec.ts` lo recorre a 390×844 y 1280×720, 100 y 140 %, y vigila que `src/` no tenga selectores ni condiciones por caso |
| `candidata1.spec.ts` | Regresiones halladas en revisión: pulsaciones seguidas, «Ver qué cambió», cabecera en teléfono |
| `matriz.spec.ts` | Ventanas, 100 y 140 %, fuente ancha, barra visible, zoom simulado, orientación, C9 y C11 |
| `contenido.ts` | Puente con `src/content`: textos de opciones, consignas y preguntas |

El zoom del navegador está **simulado**: ventana CSS a la mitad y `deviceScaleFactor` 2. No es el zoom de la interfaz del navegador.

## Incidencias en la versión anterior (`d37c372`)

Ejecutado con `E2E_SERVIDOR=<copia base>/e2e/servidor.mjs npx playwright test e2e/incidencias.spec.ts --grep @base`: 22 pasan y 11 fallan.

| Incidencia | Resultado en la base |
|---|---|
| (a) 1024×768, pregunta de la pausa | Falla en los dos modos: acaba en 859 y 861 px, la barra empieza en 717 |
| (b) 390×844, «Comparar con copy()» en L3 | Falla: tapado en el centro y en los cuatro extremos |
| (b) salida final de índices | Pasa en la base a 390×844 y 320×640: es una guarda, no una reproducción |
| (c) comparación al 140 % | Falla a 700 y 768 de ancho (altos 940 y 1024): «Cerrar comparación» cruza «Ejecutar línea» 102×35 y 34×35 px |
| (d) índice 320×640 | Falla: no asoma la segunda tarjeta |
| (e) una sola principal | Falla en los tres capítulos: dos principales y botón final inactivo |

## Garantías sustituidas

| Antes | Ahora | Motivo |
|---|---|---|
| Bloqueo que gana a la ruta, aviso, conflicto y pestaña aislada | La ruta pedida gana; sesión restaurada solo con versión, variante y modo; validación de `dspl:estudio` | T3, §3 |
| Revelar con dos gestos; «Cancelar» y «Confirmar» | Una activación; tecla mantenida, doble y triple clic no encadenan la línea siguiente | T2 |
| Selector de capítulo (recorte, flechas, foco) | Selector de variante y cabecera a 320 px; índice con Tab | T8 |
| Guía de repaso: los cuatro apartados del paso y «Por qué» | Texto visible del caso más «Ayuda»; la redacción queda en las unitarias | T8 |
| «Programa terminado/detenido» desactivado | Una principal habilitada en cada fase; cadena «siguiente» (C7) | T5 |
| Evaluación sin desplazamiento vertical (22) y revelada de referencias en L3 dentro de 720 px (6) | Pregunta, línea y cuatro opciones sobre la barra a 1280×720 y 1024×768; respuesta sin solapes ni desborde horizontal | C11. **Se deja de exigir que la respuesta quepa sin desplazar** |
| Paneles inferiores asomando (R3-15) | Al abrir «Ver detalles», la primera fila se puede ver sobre la barra | T8 |
| `evidenciaVisible` según el paso (R1-3) | En una columna, situación y datos solo en el paso 0 | §5 |
| Diagrama quieto desde el paso 0 en móvil | Desde el paso 1 en una columna | C9 |
| Comprobación de límite a la vista | Nota `explicarIndice` y rango plegado; R3-8 mide el resaltado frente a la nota | T9 |
| R1-6 también en L2 sin pausa | Solo tras resolver (L3) | T4 |
| Comparación no disponible en índice 3 | Disponible en las cuatro; índice 3 entre sí | T10 |
| R3-11/12 en todas las combinaciones (396) | 11 variantes en la combinación base; una por capítulo en 140 %, fuente ancha y 1363×936 (156) | Las medidas salen del capítulo |

### Segunda ronda (producto integrado, §8)

| Antes | Ahora | Motivo |
|---|---|---|
| La autoevaluación abre en el paso 0 | Abre en p* con la pregunta; Retroceder llega a 0 y avanzar vuelve a p* (11 variantes) | D5 |
| Consignas y preguntas escritas a mano en `contrato.ts` | Se leen del contenido; sus literales siguen en `content.test.ts` | Contenido pulido por integración |
| Contadores visibles en Presentación en todo paso | Sin contadores con la predicción pendiente (`variantes`); valores, retroceso, saltos y sincronía en Estudiar ya resuelto, con «Ver detalles» abierto (`revision11c`) | D6, contrato §5 |
| El anuncio de dos programas hermanos es idéntico | Idéntico una vez apartada la pregunta, que nombra la operación visible | Texto por programa |
| La Ayuda pendiente no contiene «glosario» | No contiene regla, error frecuente, ejemplo, justificación ni definiciones del glosario; sí términos neutrales | C12 |
| DOM y cajas idénticos entre todas las hermanas | Igual, salvo en `indices/vacia` lo que copia `paradas = []` (reserva de líneas y alto de la línea 1, trasladado exacto al diagrama) | Diferencia visible en el código |
| Barra de desplazamiento visible por altura de la página | Caso natural y caso con barra forzada | La página ya cabe a 1024×768 |
| Fijo = ancestro `sticky` | Fijo = no se mueve al desplazar; la auditoría ignora `sticky` en cajas `display: contents` | El recorrido va en el flujo |
| Comparación abierta: ninguna principal visible detrás | Ninguna principal de fondo pulsable | Diálogo modal |
| «Se leyó la posición N de la lista A…» | La frase causal con índice y posición; la lista se vigila con los rótulos del diagrama | §5, avance |
| Toques seguidos sin pausa en el recorrido con toque | 550 ms entre gestos distintos | Guarda de doble toque de 500 ms |
| Teclado: el rótulo de la principal se leía antes de tabular y el recorrido seguía solo con Tab | El rótulo se relee con el foco puesto; destino «idea» (foco y entera a la vista) y destino «siguiente variante», al que se llega solo con Tab tras la candidata 1 | C8: tabular desplaza la página y la idea ya vista no se vuelve a ofrecer |
| R1-09 a R1-11 recortaban el contador donde estaba antes del clic | El recorte se vuelve a situar después del clic; la comparación por píxeles y los instantes no cambian | D6: el bloque se mueve si crece lo de encima |

Ninguna tolerancia numérica se ha subido. No hay `skip` ni reintentos.

## Supuestos sobre nombres y selectores

El contrato no los fija; si el producto difiere, se ajusta la prueba.

- `.pregunta-vigente`, `.principal`, `.previstos`, `.lienzo`, `.valor`, `.escalar`, `.rotulo`, `.limite`, `.excepcion code` y los atributos `data-linea`, `data-celda`, `data-lista`, `data-nombre`, `data-caja`, `data-flecha`, `data-metrica`, `aria-label="Salida"`.
- Regiones «Pregunta», «Código», «Diagrama», «Explicación», «Predicción», «Salida», «Inspector», «Antes y después», «Historial», «Asignación directa», «Copia superficial».
- «Autoevaluarme» es un botón; «Modo» es un `radiogroup`; «Tamaño de texto» y «Velocidad» son listas; los diálogos cierran con Escape y su botón empieza por «Cerrar».
- Cada `<details>` se identifica por el texto de su resumen; el contenido de «Ver detalles» existe aunque esté cerrado.
- `dspl:estudio` en `sessionStorage`: una entrada por capítulo, con la clave por capítulo o el capítulo dentro del objeto.
- La tabla de comparación es un `table`; las comparaciones de índice 3 usan «Comparar con copy()» y «Comparar con asignación».

## Resultado de la última ejecución

Candidata 5 (`f7ee8e18f427`), copia limpia en Windows, en cuatro partes: **1298 pasan, 0 fallan**, sin omitidas ni reintentos. Chromium de Playwright 1.65.2, Node 22.15.0, raíz y subruta.
En Linux con DejaVu, otras 1298 de 1298; con la fuente por defecto, 171 de 171 `@critico`.

| Archivo | Pasan |
|---|---|
| `ajustes.spec.ts` | 29 |
| `banco.spec.ts` | 14 |
| `barra.spec.ts` | 2 |
| `candidata1.spec.ts` | 35 |
| `comparacion.spec.ts` | 17 |
| `controles.spec.ts` | 11 |
| `criticos.spec.ts` | 32 |
| `desplazamiento.spec.ts` | 22 |
| `detalle.spec.ts` | 21 |
| `enlaces.spec.ts` | 55 |
| `estudio.spec.ts` | 39 |
| `evaluacion.spec.ts` | 20 |
| `fugas.spec.ts` | 37 |
| `geometria.spec.ts` | 79 |
| `incidencias.spec.ts` | 47 |
| `indice.spec.ts` | 25 |
| `matriz.spec.ts` | 116 |
| `movimiento.spec.ts` | 27 |
| `preguntas.spec.ts` | 70 |
| `regresiones.spec.ts` | 32 |
| `revision11.spec.ts` | 104 |
| `revision11b.spec.ts` | 74 |
| `revision11c.spec.ts` | 221 |
| `ronda2.spec.ts` | 57 |
| `ronda3.spec.ts` | 25 |
| `rutas.spec.ts` | 22 |
| `variantes.spec.ts` | 25 |
| `visual.spec.ts` | 40 |

Además: `npm test` 576 de 576; `npm run verify:python` (CPython 3.13.3) 446 de 446.

## Límites

- A 1280×720, con el reto abierto, en la candidata 1 quien avanzaba solo con `Tab` desde «Idea clave» no llegaba a ver la principal de la variante siguiente: al enfocar lo que hay debajo la página se desplaza, la idea deja de verse y C8 vuelve a poner «Ver la idea clave». Corregido tras la candidata 1 (C8 recuerda la idea vista); la prueba vuelve a llegar solo con `Tab`.
- D4 (una frase por vista en Opciones) no tiene prueba propia.
- Solo Chromium. El zoom y la barra de desplazamiento forzada son simulaciones. No hay prueba con personas ni con lector de pantalla real.
