# Informe y veredicto · DSP-2.1

**GO CONDICIONAL (en local).** 2026-12-28. Condición abierta, heredada de DSP-2: una prueba de contadores falla de forma intermitente en Windows al capturar la pantalla y su causa no se conoce (ver «Pruebas»). Los tres revisores avalan esta candidata.

Candidata k, huella `d506f8f490d569ee27345ca8f43bf6bad8ea6d24a0d84085dae05afa096213da` (300 archivos, `node tools/inventario.mjs`), sobre `861b2ff`.
Sin commit ni publicación. No se ha probado con estudiantes ni docentes: las pruebas y los revisores son automáticos y no demuestran aprendizaje.

Después de esa huella solo cambiaron `docs/evidencia/2.1/`, este informe, `registro.md` y `hallazgos.md`. Nada de lo que se publica.

## Cambios

- **Presentación por defecto:** una tarjeta o un enlace sin modo abren Presentación, en el paso inicial y detenida. Los enlaces con modo se respetan.
- **Explicación continua:** cada paso dice qué hizo Python, por qué y qué cambió en memoria y salida. El cierre añade la idea clave. El texto sale de la traza, sin textos por caso.
- **Sin preguntas al presentar:** no hay opciones, pistas ni retos, y Reproducir llega al final o a la excepción sin detenerse.
- **Práctica intacta:** Estudiar y Autoevaluarme conservan pregunta, pistas, reintento y salida.
- **Progreso:** un intento por caso, versión y modo. Ver la demostración no cuenta como respuesta ni borra nada. El formato anterior se convierte.

## Pruebas

| Entorno | Comprobación | Candidata | Resultado |
|---|---|---|---|
| Windows 11, Node 22.15.0, CPython 3.13.3, Playwright 1.65.2 | Tipos y compilación | k | correctos |
| | `npm test` | k | 1720 de 1720 |
| | `npm run verify:python` | k | 1974 de 1974 |
| | `@critico --workers=4` | k | **461 de 467**; los 6 pasan al repetirlos con 3 procesos |
| | Suite completa, 5 procesos | k | detenida: esperas agotadas (ver abajo) |
| | Suite completa, 3 procesos (2,1 h) | k | **5492 de 5493** |
| Linux (contenedor), fuente DejaVu | Suite completa | i | 5488 de 5492 |
| | Esos 4 fallos y lo afectado por los cambios de j y k | k | 1265 de 1265 |

En Linux no se repitió la suite completa sobre la k. De los 4 fallos de la i, uno era real (un desborde de 6 px, corregido) y tres, esperas agotadas que pasaron al repetirlas.

**Esperas agotadas en Windows.** En este equipo, Chromium se para a ratos hasta 12 s o más antes de enviar la petición de la página.

| Medición | Resultado |
|---|---|
| Página trivial, versión publicada y candidata k, 5 navegadores | Paradas en las tres |
| Servidor de pruebas, sin navegador, a la vez | 1477 peticiones, ninguna por encima de 0,2 s |
| Sin detección de proxy | Siguen las paradas |
| Página trivial con 1, 3 y 5 navegadores, 28 s cada una | 0, 0 y 2 paradas |

No es la aplicación. La causa en Windows no se conoce, y la relación con el número de procesos se apoya en una muestra pequeña y en las pasadas de la tabla anterior. No se cambiaron plazos, reintentos ni `playwright.config.ts`, que sigue con 5 procesos: en este equipo, `npm run e2e` puede dar esperas agotadas; con `npx playwright test --workers=3` no aparecieron.

**Condición abierta: R1-10 en Windows, heredada de DSP-2.** El único fallo de la suite es `revision11c`, «contadores siempre reales», en `coordenadas/posicion-ausente` a 0,5×.

- El navegador no devolvió una captura en 4 s y la prueba se cortó antes de comparar esos contadores. No detectó ningún valor equivocado.
- Según la traza, la página respondía hasta unos milisegundos antes, y la captura anterior ya había tardado 2,3 s.
- Repetida sola, pasa 10 de 10. En Linux pasó en la suite de la i.
- Es el patrón de DSP-2: la primera captura tras cambiar de paso. La causa no se conoce. No se tocó la prueba ni su plazo.

Las garantías sustituidas están en `pruebas-2.1.md`.

## Revisión

Tres revisores Opus en contextos separados, solo lectura. Son agentes del mismo proveedor, no una revisión humana ni externa. Hallazgos en `hallazgos.md`.

| Revisor | i | j | k |
|---|---|---|---|
| Progreso y rutas | sin hallazgos | no revisada | **avala** |
| Preguntas y explicaciones | un hallazgo bajo | avala con una condición | **avala** |
| Navegación, accesibilidad y práctica | un hallazgo medio | avala con la misma condición | **avala** |

La condición era una frase de Opciones, corregida en la k. Los dictámenes sobre la k son confirmaciones de los mismos revisores: comparan los cambios y repiten recorridos cortos; la revisión a fondo se hizo sobre candidatas anteriores.

El primer revisor vio una vez «Page crashed» en Chromium. No se repitió en dos corridas completas ni en veinte ciclos de Atrás y Adelante, y no aparece en las suites. Causa desconocida.

| Papel | Solicitado | Observado en los registros |
|---|---|---|
| Dirección y revisión | Opus 5.6 | `claude-opus-5-6` |
| Implementación, corrección y pruebas de aceptación | Sonnet 5.6 | `claude-sonnet-5-6` |
| Inventario | Haiku 5.5 | `claude-haiku-5-5` |

Los registros de los agentes Sonnet y Haiku contienen además entre 1 y 5 mensajes de `claude-opus-5-6`.

## Incidencias

- **Desviación del reparto:** dirección (Opus) editó directamente la frase de Opciones, una de `narracion.ts`, sus pruebas, el vocabulario y los documentos.
- **Diagnóstico equivocado:** dirección atribuyó las esperas agotadas de Windows a pasadas simultáneas. Reaparecieron sin ellas.
- **Defecto introducido al corregir:** la frase sobre el punto decimal, añadida tras la candidata g, causó el desborde de 6 px. Lo encontró la suite de Linux.

## Límites

- Los anteriores a DSP-2.1 están en `hallazgos.md`: la flecha de `promedio`, el deslizador y el foco en una columna, los atajos R y F, y la impresión.
- Tras autoevaluarse, entrar en Estudiar desde el índice abre un estudio en blanco. La respuesta sigue en Autoevaluarme.
- A 390 px, la barra inferior cabe con pocos píxeles de margen.
- Opciones dice «versión» y el selector de la cabecera, «Variante». Convendría unificar el término.
- Solo Chromium. Sin lector de pantalla, Firefox, Safari ni teléfono real.

## Verlo en local

```sh
npm run build
npm run preview
```

| Qué | Dirección, tras `http://localhost:4173/` |
|---|---|
| Índice | |
| Presentación | `#/caso/demoras` |
| Estudiar | `#/caso/demoras?modo=exploracion&v=01` |
| Autoevaluarme | `#/caso/demoras?modo=evaluacion&v=01` |
| Excepción prevista | `#/caso/coordenadas?v=04` |

Capturas en `evidencia/2.1/`: inicio, antiguo punto de la pregunta y cierre, en cuatro tamaños.
