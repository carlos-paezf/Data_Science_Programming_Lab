# Informe y veredicto · DSP-2

**GO CONDICIONAL (en local).** 2026-12-27. Condición abierta: una prueba de contadores falla de forma intermitente en Windows y su causa no se conoce (ver «Pruebas»). Los tres revisores avalan esta candidata.

Candidata 12, huella `4c453a0a0d33234a59390d433c56a52729aa3fbb3e39f0ffef67d67ce1f75643` (279 archivos, `node tools/inventario.mjs`), sobre `8518669`.
Sin commit ni publicación. No se ha probado con estudiantes ni docentes: las pruebas y los revisores son automáticos y no demuestran aprendizaje.

Después de esa huella cambiaron `playwright.config.ts` (de 8 a 5 procesos, ver «Pruebas»), este informe, `pruebas-2.md`, `registro.md`, `hallazgos.md` y `evidencia/2/`. Nada de lo que se publica.

## Cambios

- **Tres casos nuevos, 11 variantes:** `coordenadas` (diccionario y tupla), `demoras` (ciclo y condición) y `promedio` (función y retorno). Los tres de DSP-1 conservan sus 11 variantes y sus enlaces.
- **Motor por visitas:** un paso ya no es una línea. Admite ciclos, condiciones, llamadas y ámbitos, y se contrasta con CPython y con una matriz escrita a mano.
- **Comparación por momentos:** `demoras` 01 y 02 se alinean por vuelta.
- **Casos solo con datos:** la forma del diagrama sale de las operaciones del programa. El validador rechaza lo que la interfaz no sabe mostrar, y el banco permite ensayar un caso sin publicarlo.
- **Documentos:** `guia-caso.md`, `guia-docente.md` (secuencia opcional de 120 minutos), `DESIGN.md`, `README.md` y `CLAUDE.md`.

## Pruebas de la candidata 12

| Entorno | Comprobación | Resultado |
|---|---|---|
| Windows 11, carpeta nueva desde `npm ci`. Node 22.15.0, CPython 3.13.3, Playwright 1.65.2, Chromium | Tipos y compilación | correctos |
| | `npm test` | 1479 de 1479 |
| | `npm run verify:python` | 1974 de 1974 |
| | `npx playwright test --grep @critico --workers=4` | 419 de 419 |
| | `npm run e2e` | **5007 de 5008** |
| Linux (contenedor), Node 26.15.0, CPython 3.13.18, fuente DejaVu | Suite `e2e` completa | 5008 de 5008 |
| | Ensayo de publicación: once casos del banco publicados, `@critico` | 473 de 473 |
| | Barrido de combinaciones, **sobre la candidata 11** | 4032 de 4032 |

La 12 difiere de la 11 en `App.tsx`, `foco.tsx`, `VistaCaso.tsx` y `ronda3.spec.ts`: el arreglo del foco. No cambia estilos ni contenido.

**Condición abierta: R1-10 en Windows** (`revision11c`, «contadores siempre reales»). En la suite, el navegador no devolvió una captura en 4 s y la prueba se cortó. Ninguna de estas pasadas detectó un valor equivocado, y en Linux pasa siempre.

| Repetición en Windows | Resultado |
|---|---|
| La prueba que falló, 10 veces | 10 de 10 |
| Su archivo entero | 655 de 657: otras dos, con el mismo error; una es de `coordenadas` |
| Solo el instante del atasco, 65 pruebas 8 veces, en una copia de la prueba | 520 de 520 |
| La misma secuencia fuera de la prueba, 2.000 veces sobre la web | sin atascos |
| La misma secuencia en una página ajena, 12.500 veces | tres navegadores parados a la vez 1,7 s |

El equipo tiene pausas ajenas a la web, pero no está demostrado que expliquen estos fallos: los tres ocurren en la primera captura después de cambiar de paso. No se amplió el plazo ni se tocó la prueba. Si reaparece, conservar la traza y mirar si la página responde durante el atasco.

La primera pasada de `npm run e2e` en Windows se detuvo con 2 fallos por esperas agotadas: la configuración usaba 8 procesos en un equipo de 12 hilos. Las mismas pruebas, de una en una, tardan igual en las candidatas 3, 9 y 12. Con 5 procesos pasan. No se amplió ningún plazo. Las garantías sustituidas están en `pruebas-2.md`.

## Revisión

Tres revisores nuevos, solo lectura, sin ver otros dictámenes. Son agentes del mismo proveedor, no una revisión humana ni externa.

| Afirmación, por candidata | 1 | 2 | 3 | 4 | 5 | 6 | 8 | 9 | 10 | 12 |
|---|---|---|---|---|---|---|---|---|---|---|
| Aprendizaje sin clase y sin anticipar | cond. | cond. | avala | avala | cond. | cond. | avala | avala | avala | **avala** |
| Concordancia con Python | cond. | avala | cond. | cond. | avala | cond. | cond. | avala | avala | **avala** |
| Operabilidad, enlaces y extensión | no avala | cond. | cond. | avala | cond. | cond. | cond. | cond. | avala | **avala** |

«cond.»: avala con condiciones. Dirección descartó la 7 antes de revisarla, y la 11 cayó en la suite completa.

| Papel | Solicitado | Observado en los registros |
|---|---|---|
| Dirección y revisión | Opus 5.6 | `claude-opus-5-6` |
| Motor, interfaz, contenido, pruebas e integración | Sonnet 5.6 | `claude-sonnet-5-6` |
| Apoyo | Haiku 5.5 | `claude-haiku-5-5` |

Los registros de los autores declaran además un asesor Opus; no se comprobó si llegó a usarse.

## Incidencias

- **La suite completa no se ejecutó entre las candidatas 3 y 11.** Por eso un defecto de la 6 (el foco se perdía al pulsar Atrás con un panel abierto) sobrevivió a tres rondas de revisión. Está corregido y cubierto en 45 pruebas. Desde la 11, la suite va antes que los dictámenes.
- **Una causa se repitió cuatro veces:** casos futuros que la guía permitía y la interfaz no mostraba bien. Se replanteó el contrato (R17): formas y pausas en lista cerrada, límites medidos y un barrido de combinaciones.
- **Dos agentes compartieron una compilación** y una pasada quedó sin validez; se repitió en copias separadas.
- **Un agente ejecutó `npx prettier` sin autorización** y tocó la caché de npm del equipo, no el proyecto.
- **Pausas del equipo:** hubo esperas agotadas en Windows y en el contenedor. La causa no está demostrada; las de la última pasada coinciden con un exceso de procesos.
- **Desviación del reparto:** dirección (Opus) editó `diseno-2.md`, una frase de `DESIGN.md`, `.gitignore`, una línea de `tools/inventario.mjs`, una de `CLAUDE.md` y `playwright.config.ts`.

## Límites

- **En teléfono, el código se recoge en la pausa.** En `promedio` no se ven los `return` sobre los que se pregunta hasta pulsar «Ver las 7 líneas». Es lo primero que conviene observar con estudiantes.
- Solo Chromium. Sin lector de pantalla ni teléfono real.
- El glosario general sirve a los casos de DSP-1; los términos de cada caso cubren el resto.
- El banco en la guía nombra ocho archivos de prueba; otros cuatro (`visual`, `preguntas`, `revision11b`, `indice`) también lo recorren y solo se ven en `npm run e2e`.
- Dos variantes cuyas preguntas ocupen distinto número de renglones hacen fallar `dsp2-r14` aunque la pantalla esté bien: iguala las preguntas.
- Un título que contenga otro publicado vuelve ambiguas algunas pruebas de `banco` y `ronda3`.
- Los topes de texto no se suman: que un texto cabe lo dice el ensayo en el banco, y se arregla acortándolo.
- El barrido se ejecuta a petición, no en la suite normal ni al publicar.

## Verlo en local

```sh
npm run build
npm run preview
```

| Qué | Dirección, tras `http://localhost:4173/` |
|---|---|
| Índice | |
| Las tres pausas | `#/caso/coordenadas?v=01`, `#/caso/demoras?v=01`, `#/caso/promedio?v=01` |
| Excepciones previstas | `#/caso/coordenadas?v=04` y `v=05` |
| Contraste de demoras | `#/caso/demoras?v=01`; responde y pulsa «Comparar con >=» |
| Otros modos | añade `&modo=evaluacion` o `&modo=presentacion` |

Capturas en `evidencia/2/`: `pausa-*` y `contraste-demoras-*` (tercera entrega, divergencia y final).

## Crear el siguiente caso

1. Elige una forma de `guia-caso.md` y copia su ejemplar de `e2e/banco/`.
2. Cambia los datos y ensáyalo en el banco. Si algo no cabe, acorta el texto o cambia el dato.
3. Muévelo a `src/content/`, regístralo y completa las tablas que enumera la guía.
4. Ejecuta los comandos de `CLAUDE.md`. No hace falta CSS ni código por caso; si lo hiciera, es un cambio de diseño.
