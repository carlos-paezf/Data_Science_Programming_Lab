# Informe y veredicto · DSP-1.1

**GO (en local).** 2026-12-23. Candidata 6, huella `8f042a1847cfa0909de99fadf3dcb3d18ab7de4e962d7dd6d176879c5e39ca1b` (`node tools/inventario.mjs`), sobre `7effb3a`.
Después de esa huella solo cambió documentación y las capturas de `docs/evidencia/1.1/`. No hay commit, push ni despliegue de 1.1: el sitio publicado
sigue en la versión anterior. No se ha probado con estudiantes ni docentes.

Los resultados de DSP-1 se conservan sin cambios en `resultados.md` y `veredicto.md`.

## Bloques

| Bloque | Antes (`7effb3a`) | Ahora | Prueba |
|---|---|---|---|
| A. Pregunta | Una por capítulo, con «777» y sin coincidir con el programa; «de 2» o «de 3» delataba el fallo | Invitación, consigna y pregunta por variante; contador por líneas; ni textos, DOM, reservas ni escala dependen del desenlace | `preguntas`, `revision11b` |
| B. Evaluación | «Copiar enlace» abría otro programa en 8 de 11 variantes; las flechas entraban en evaluación | `v=NN` abre el mismo programa; conflicto con apertura en otra pestaña; «Iniciar evaluación»; elección, causa y comprobación | `enlaces`, `evaluacion`, `criticos` |
| C. Índice y ritmo | Índice sin vista previa, paso cero sin guía, sin acción principal clara | Vista previa sin resolver, línea próxima, «Ejecutar línea N», movimiento que se cancela | `indice`, `movimiento` |
| D. Comparación | No existía | Asignación y copia en paralelo de L2 a L4; el caso de origen no cambia | `comparacion` |
| E. Geometría | «cambió» invadía 11,2 px la comprobación a 1363×936 y 140 %; solapes de 13-17 px a 320 px | Sin solapes; ni el diagrama ni la salida se mueven entre pasos | `geometria`, `barra`, `revision11*` |

## Resultados de la candidata 6

| Entorno | Comprobación | Resultado |
|---|---|---|
| Windows 11, Node 22.15.0, npm 10.9.2, CPython 3.13.3, Playwright 1.65.2, Chromium 159 | `npm run typecheck`, `npm run build` | correctos |
| | `npm test` | 539 de 539 |
| | `npm run verify:python` | 420 de 420 |
| | `npm run e2e` | 1260 de 1260 |
| Windows, carpeta nueva desde `npm ci` | los mismos comandos | los mismos resultados |
| Linux (contenedor), Node 26.15.0, Chromium 160, fuentes de la imagen | `npm ci`, typecheck, test, build y `@critico`, en el orden de `pages.yml` | correctos; 46 de 46 |
| Linux, fuente DejaVu | suite de navegador completa | 1260 de 1260 |

Línea base en `7effb3a`: 382 unitarias, 420 con CPython y 278 de navegador, todas correctas; no cubrían los defectos de la tabla anterior.

Mutaciones en copias, solo con las pruebas que protegen la publicación: marcar la celda contigua, 8 fallos; copiar el enlace sin `v`, 2 fallos.

`pages.yml` exige ahora tipos, unitarias, CPython, compilación y `@critico` antes de publicar, con los mismos permisos. **No se ha ejecutado en GitHub.**

## Revisión

Contrato revisado antes de programar (15 hallazgos, todos aceptados) y seis rondas sobre candidatas congeladas, por tres instancias sin participación en el código:
R1 (Python y comparación), R2 (enlaces y predicción) y R3 (proyección, móvil y teclado). Son agentes del mismo proveedor, no una revisión humana ni externa.

| Candidata | Críticos | Altos | Medios | Bajos | Resultado |
|---|---|---|---|---|---|
| 1 | 0 | 0 | 6 | 15 | corregida |
| 2 | 0 | 0 | 3 | 5 | corregida |
| 3 | 0 | 0 | 3 | 4 | corregida, con dos límites aceptados |
| 4 | 0 | 0 | 1 | 1 | corregida |
| 5 | 0 | 0 | 0 | 2 | corregida |
| 6 | 0 | 0 | 0 | 0 | aceptada por R1, R2 y R3 |

La fila 3 incluye tres defectos hallados por las pruebas y no por los revisores; uno (L-1) resultó ser del auditor de pruebas. R2-3 queda resuelto en parte: la pregunta
de índice 3 y la de índice 1 se redactan distinto porque así lo fija el encargo. Detalle en `hallazgos.md`.

| Papel | Solicitado | Observado en los registros |
|---|---|---|
| Dirección | Opus 5.6 | `claude-opus-5-6` |
| Revisión | Opus 5.6 | `claude-opus-5-6` |
| Motor, interfaz, integración, pruebas | Sonnet 5.6 | `claude-sonnet-5-6` |
| Apoyo | Haiku 5.5 | sin uso en 1.1 |

## Cambios de contrato

Doce requisitos sustituidos (S1 a S12) y los ajustes de las rondas 2 a 5, en `diseno-1.1.md`, apartados 1, 8 y 9. Cada uno con su prueba en `pruebas-1.1.md`.
Las tolerancias geométricas anteriores no cambiaron. El auditor decide ahora qué está fijo por su posición real, y no por el nombre de la clase.

## Evidencia

En `evidencia/1.1/`, parejas antes y después: `01-indice`, `02-paso-cero`, `03-pausa`, `04-L3`, `05-copia-140-comprobada-1363x936`, `06-revelada-errada`.
Solo después: `07-comparacion-L2`, `-L3` y `-L4`, `08-comparacion-L3-390x844`, `09-L3-140-320x640`, `10-indices-ultima-linea-salida-390x844`, `11-exploracion-L3`.
En `05` la barra corta la última línea del código, porque a 140 % hay que desplazarse.

Demostración de tres minutos, transferencia y nota para DSP-2 sobre línea, paso y ocurrencia: `guia-docente.md`.

## Límites

- Sin probar: Firefox, Safari, teléfono físico, proyector y lector de pantalla reales, y el flujo de publicación en GitHub.
- `verify:python` no se ejecutó en Linux: la imagen no trae Python 3.
- A 390×844, «Salida» puede quedar en parte bajo la barra en índices; con una fuente ancha, oculta hasta desplazar. Nada lo avisa.
- Celdas de referencias a 1280×720: 54 px en evaluación; en Exploración, 59 px con la fuente del sistema y 50 px con una ancha.
- Con texto a 115 o 140 % puede hacer falta desplazarse.
- A unos 303 px de ancho y 140 %, con fuente ancha, faltaban 8 px en el selector de capítulo (medido en la candidata 2).
- La evaluación es formativa: no autentica ni registra, y las respuestas viajan en el JavaScript.
