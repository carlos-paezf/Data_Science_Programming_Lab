# Informe y veredicto · DSP-1.2

**GO (en local).** 2026-12-23. Candidata 5, huella `f7ee8e18f427853a6dcf1e4e17264d3b968d0bcfc42703a1d4ac697664e89026` (210 archivos, `node tools/inventario.mjs`), sobre `d37c372`.
Después de esa huella solo cambió documentación y las capturas de `docs/evidencia/1.2/`. Lo ocurrido al publicar está en «Publicación».
No se ha probado con estudiantes ni docentes.

## Cambios

- **Estudio sin docente.** Cada caso plantea una pregunta, deja predecir, explica la elección y la línea ejecutada, permite reintentar y cierra con idea clave, reto y siguiente variante.
- **Una acción principal por estado**, decidida por `src/domain/estudio.ts`. Pulsar varias veces seguidas no encadena acciones distintas ni cruza la predicción.
- **Ayuda en contexto:** términos, pista y explicación, sin anticipar la respuesta.
- **Interfaz reutilizable:** componentes por zona, medidas calculadas con los datos y reorganización por tamaño de letra. Reglas en `DESIGN.md`; `CLAUDE.md` remite a él.
- **Casos nuevos solo con datos:** `docs/guia-caso.md` y un ejemplo aislado en `e2e/banco/`, fuera del catálogo.

El motor, las 11 variantes, los enlaces y la comparación sincronizada se conservan.

## Incidencias

Misma variante, paso, escala y ventana en cada pareja de `docs/evidencia/1.2/`.

| Incidencia | Antes (`d37c372`) | Ahora | Imágenes |
|---|---|---|---|
| Pregunta a 1024×768 | Acaba en 861 px, bajo la barra (717) | De 61 a 113 px; la barra empieza en 716 | `inc1-*` |
| «Comparar con copy()» a 390×844 | Tapado por la barra | De 456 a 500 px; la barra empieza en 782 | `inc2-*` |
| Comparación al 140 % | «Cerrar» cruza «Ejecutar línea» 102 px a 700 y 34 px a 768 | Sin cruce a 699, 700, 768 y 820 | `inc3-*` |
| Índice a 320×640 | No asoma la segunda tarjeta | Su título empieza en 538 px | `inc4-*` |
| Acción principal a 1280×720 | Dos a la vez; al final, una inactiva | Una, y al terminar «Probar con el índice 3» | `inc5-*` |

## Pruebas de la candidata 5

| Entorno | Comprobación | Resultado |
|---|---|---|
| Windows 11, carpeta nueva desde `npm ci`. Node 22.15.0, CPython 3.13.3, Playwright 1.65.2, Chromium | `npm run typecheck`, `npm run build` | correctos |
| | `npm test` | 576 de 576 |
| | `npm run verify:python` | 446 de 446 |
| | Suite `e2e`, en cuatro partes | 1298 de 1298 |
| Linux (contenedor), Node 26.15.0, Chrome for Testing 160, fuente por defecto | `npm ci`, tipos, unitarias, compilación y `@critico` | correctos; 171 de 171 |
| Linux, fuente DejaVu | Suite `e2e` completa | 1298 de 1298 |

`@critico` recorre la raíz y una subruta. El contenedor no tiene Python: el contraste con CPython solo se ejecutó en Windows.
Sin reintentos, pruebas omitidas ni tolerancias más amplias. Las garantías sustituidas están en `docs/pruebas-1.2.md`.

**Riesgo abierto en las pruebas.** En la candidata 4, seis pruebas agotaron 30 s en Windows mientras había otras mediciones en marcha. En una carga medida aparte, la espera ocurrió antes de recibir el primer HTML.
No se reprodujo con el equipo libre (8.467 cargas de una página trivial) ni en la candidata 5. La causa no está demostrada; si reaparece, repetir sin carga y conservar la traza.

## Revisión

Tres instancias nuevas revisaron la candidata 1 sin ver otros dictámenes; **las mismas** comprobaron las correcciones después. Son agentes del mismo proveedor, no una revisión humana ni externa.

| Revisión | Candidata 1 | Candidata 3 | Candidata 4 | Candidata 5 |
|---|---|---|---|---|
| A. Estudiante bloqueado o respuesta anticipada | condicional | GO | GO | no se le pidió |
| B. Composición y clic incorrecto | condicional | condicional | GO | GO |
| C. Regresión del motor y rutas | condicional | condicional | condicional: faltaban copia limpia y Linux | condición cumplida según dirección; no reemitió dictamen |

La candidata 2 la descartó dirección: el selector tapaba letras del título en el teléfono. La 4 la descartó Linux: a 320×640 con DejaVu, la barra tapaba la primera línea en siete variantes.
La única causa repetida, las pulsaciones seguidas, se replanteó con una regla única en lugar de otro parche. Detalle en `docs/hallazgos.md`.

| Papel | Solicitado | Observado en los registros |
|---|---|---|
| Dirección y revisión | Opus 5.6 | `claude-opus-5-6` |
| Motor, interfaz, integración y pruebas | Sonnet 5.6 | `claude-sonnet-5-6` |
| Apoyo | Haiku 5.5 | `claude-haiku-5-5` |

Desviaciones: los textos corregidos tras la ronda 1 y los cambios finales de las candidatas 3 a 5 los hizo dirección (Opus), no Sonnet. No se usaron complementos de diseño.
Un agente ejecutó `git rm` y `git reset` sobre dos pruebas sin autorización; no hubo pérdida ni commit.

## Límites

- Solo Chromium. El zoom del 200 % y el toque son simulados. Sin lector de pantalla ni teléfono real.
- A 320 px y 140 %, la primera línea del programa exige desplazar al empezar.
- Al comprobar una respuesta, la página puede desplazarse para mostrar la explicación.
- En Presentación, varios Intro rápidos cruzan la pausa: con teclado, cada uno cuenta como una decisión.
- El rótulo «no existe» del diagrama toca su borde.
- `print()` no tiene definición en los términos.
- La maqueta está comprobada con listas de hasta tres elementos.

## Crear el siguiente caso

1. Copia `e2e/banco/ejemplo.ts` a `src/content/<id>.ts` y cambia los datos. No hace falta CSS ni código por caso.
2. Registra el caso y completa las tablas de prueba que enumera `docs/guia-caso.md`, §5.
3. Compara con `DESIGN.md` y ejecuta los comandos de `CLAUDE.md`.
4. Mira el caso a 390×844 y 1280×720, al 100 y al 140 %.

## Publicación

- `2eb6897` se subió a `main` el 2026-12-23. El flujo `pages.yml` (ejecución 51479314143) falló en 2 de las 171 pruebas `@critico` y no publicó.
- Causa: la prueba con teclado de `estudio.spec.ts` pulsaba Intro sin esperar los 700 ms que exige E1. En local fallaba 1 de 20 repeticiones; los 1298 de 1298 de la candidata 5 no la detectaron.
- Corrección, solo en la prueba: la misma espera que usan las demás. Después, 60 de 60 repeticiones y 171 de 171 `@critico` en Windows. La aplicación no cambia.
- `8518669`: el flujo (ejecución 51485756101) pasó, con 576 unitarias y 171 `@critico`, y publicó. Comprobado en el sitio: sirve los archivos de la compilación local y un caso abre por enlace y ejecuta su primera línea.
