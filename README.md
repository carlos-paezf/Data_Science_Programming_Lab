# Data Science Programming Lab

Aplicación web estática para seguir y estudiar sin docente, paso a paso, cómo cambia un dato al ejecutar un programa corto en Python.
Incluye nueve casos con 31 variantes:

| Caso (`id`) | Trata de | Variantes (`v` en orden) |
|---|---|---|
| Tipos de datos (`tipos`) | Tipo y conversión | `texto`, `invalido`, `entero` |
| Índices de una lista (`indices`) | Índices y longitud | `ultimo`, `vacia`, `fuera`, `primero` |
| Referencias y copias de listas (`referencias`) | Compartir y copiar | `alias-fuera`, `copia`, `alias`, `copia-fuera` |
| Sedes en un plano (`coordenadas`) | Diccionario y tupla | `sur-vertical`, `norte-vertical`, `sur-horizontal`, `sede-ausente`, `posicion-ausente` |
| Retrasos en minutos (`demoras`) | Ciclo y condición | `mayor`, `mayor-igual`, `sin-datos` |
| Notas de un grupo (`promedio`) | Función, `None` y cero | `varias`, `ninguna`, `un-cero` |
| Longitudes por un número (`vector`) | Repetir una lista frente a multiplicar un arreglo | `lista-doble`, `arreglo-doble`, `arreglo-cero` |
| Energía por filas y columnas (`ejes`) | Suma por eje y forma | `eje-0`, `eje-1`, `sin-eje` |
| Becas por puntaje (`seleccion`) | Máscara, `.loc` e índice de pandas | `desde-80`, `sobre-80`, `desde-95` |

El navegador no ejecuta Python: muestra una simulación escrita en TypeScript que en desarrollo se contrasta con CPython, NumPy y pandas.

En uso no necesita cuenta, servidor propio ni servicios externos.

Aplicación publicada: <https://carlos-paezf.github.io/Data_Science_Programming_Lab/>. Allí está lo del último push a `main` que
superó el flujo de publicación. Este README describe DSP-3, que todavía no está publicado.

## Requisitos

| Para | Necesitas |
|---|---|
| Instalar, ejecutar y compilar | Node `^22.12.0`, `^24.0.0` o `>=26.0.0`, y npm 10 o posterior |
| `npm test` | Además, Python 3 con NumPy y pandas (versiones en `tools/reference/requisitos.txt`; el sitio no los usa) |
| `npm run verify:python` | Lo mismo que `npm test` |
| `npm run e2e` | Lo mismo que `npm test`, y el Chromium de Playwright |
| Usar la aplicación compilada | Un navegador y cualquier servidor de archivos estáticos |

Versiones con las que se comprobó: Node 22.15.0, npm 10.9.2 y Python 3.13.3, NumPy 2.4.4 y pandas 2.3.3 en Windows 11.

## Instalar

En la carpeta del proyecto:

```sh
npm ci
```

`npm ci` instala las versiones fijadas en `package-lock.json` y necesita acceso al registro de npm o una caché local.

## Ejecutar

```sh
npm run dev
```

Vite muestra la dirección local (normalmente `http://localhost:5173/`). Se detiene con `Ctrl+C`.

Para revisar la versión compilada:

```sh
npm run build
npm run preview
```

`preview` sirve `dist/`, normalmente en `http://localhost:4173/`. La política de seguridad de contenido solo existe en la
versión compilada, así que conviene revisar ahí antes de una clase.

## Verificar

| Comando | Qué comprueba |
|---|---|
| `npm run typecheck` | TypeScript en modo estricto |
| `npm test` | Pruebas unitarias y de integración, una sola vez |
| `npm run verify:python` | Compara el motor y la tabla de resultados esperados con la ejecución en CPython, NumPy y pandas |
| `npm run build` | Tipos y compilación a `dist/` |
| `npm run e2e` | Compila a `dist/` y ejecuta los recorridos de navegador sobre esa compilación |

`verify:python` busca el intérprete en la variable `PYTHON` y después como `py -3`, `python3` y `python`.

### Qué se valida antes de publicar

Cada push a `main` (o la ejecución manual) pasa por `.github/workflows/pages.yml`, en Linux con Node 22 y CPython 3.13:

1. `npm ci`
2. `npm run typecheck`
3. Instalación de NumPy y pandas, y `npm test`
4. `npm run verify:python`
5. `npm run build`
6. Instalación de Chromium y `npx playwright test --grep @critico`, sobre ese mismo `dist/`, en la raíz y en una subcarpeta

Si algo falla, o no hay ninguna prueba `@critico`, no se publica. El flujo no ejecuta el resto de `e2e`: córrelo en local.
Los recorridos críticos en local:

```sh
npm run build
npx playwright test --grep @critico
```

### Pruebas de navegador en un equipo nuevo

Descarga una vez el navegador de Playwright y ejecuta:

```sh
npx playwright install chromium
npm run e2e
```

`e2e` compila primero (tipos y `dist/`) y después lanza Playwright.

Para pasar argumentos a Playwright, compila y llámalo directamente. Esta forma sirve en PowerShell, bash y cmd:

```sh
npm run build
npx playwright test --headed
```

En bash y cmd también vale `npm run e2e -- --headed`. En PowerShell no: se pierde el `--` y el argumento no llega a
Playwright.

Si PowerShell responde que la ejecución de scripts está deshabilitada, escribe `npm.cmd` y `npx.cmd` en lugar de `npm`
y `npx`.

Las capturas se guardan en `test-results/capturas/`. Con la variable `DSP_EVIDENCIA=1` se escriben en
`docs/evidencia/`, lo que cambia los archivos del producto y su huella:

```sh
DSP_EVIDENCIA=1 npm run e2e          # bash
$env:DSP_EVIDENCIA=1; npm run e2e    # PowerShell
Remove-Item Env:DSP_EVIDENCIA        # PowerShell: quita la variable al terminar
```

En Linux puede hacer falta `npx playwright install --with-deps chromium`. Las pruebas usan su propio servidor en el
puerto 4417; si está ocupado, define otro en la variable `E2E_PORT`.

## Servir en una subcarpeta

Copia el **contenido** de `dist/` a la carpeta del sitio, por ejemplo `cursos/dsp/`, y abre
`https://tu-sitio/cursos/dsp/`. Las rutas de los recursos son relativas y la navegación usa el fragmento (`#`), por lo
que no hace falta configurar redirecciones ni recompilar.

No abras `dist/index.html` con doble clic (`file://`): el navegador no carga así los módulos.

## Enlaces directos

| Dirección | Abre |
|---|---|
| `#/` | Índice |
| `#/caso/referencias` | Presentación de la variante predeterminada |
| `#/caso/referencias?v=02` | Presentación de la versión 02 |
| `#/caso/referencias?modo=exploracion&v=02` | Estudiar la versión 02 |
| `#/caso/referencias?modo=evaluacion&v=02` | La autoevaluación de la versión 02 |
| `#/caso/indices?modo=evaluacion` | La autoevaluación de la variante predeterminada |

- Casos y variantes: los de la tabla del comienzo.
- Modos (`modo`): `presentacion` (predeterminado), `exploracion` (Estudiar) y `evaluacion` (Autoevaluarme).
- `v` es la versión (`01` a `05`; `2` no equivale a `02`). La barra y «Copiar enlace» la usan en los tres modos.
  La correspondencia con las variantes está en la guía docente.
- Los enlaces antiguos con `?variante=…` siguen sirviendo en cualquier modo y la barra pasa a mostrar `v`. No se combina
  con `v`. Sin versión se abre la predeterminada.
- Los parámetros de seguimiento `utm_*`, `fbclid` y `gclid` se ignoran y desaparecen de la barra.
- Un parámetro desconocido, o un valor no válido o repetido, muestra una explicación y la vuelta al índice.
- La dirección pedida siempre gana sobre lo guardado en la pestaña. Se guarda un intento por caso, versión y modo:
  un enlace de práctica retoma el suyo y practicar otra versión u otro modo no lo reemplaza. «Volver a estudiar» una versión sin estudio propio
  sigue desde la autoevaluación que dejas. Presentación no guarda, borra ni muestra intentos.

## Los tres modos

| Modo | Qué hace |
|---|---|
| Presentación | Se abre al elegir un caso. Recorre el programa de principio a fin y explica cada paso, sin preguntas. Avanza a mano o con «Reproducir» |
| Estudiar | Se detiene en una predicción, con pistas, explicación, reintento y reto |
| Autoevaluarme | Empieza en la pregunta, con nombres que no adelantan la respuesta. Si ya te autoevaluaste en esa versión, sigue donde lo dejaste y deja reintentar |

Se cambia en «Opciones».

## Cómo se estudia un caso

En «Opciones», elige «Estudiar».

1. Lee la pregunta y ejecuta las primeras líneas.
2. Elige una predicción. Hay pistas, y «Ver explicación» si no sabes por dónde empezar.
3. Comprueba y lee por qué. Puedes volver a intentarlo.
4. Ejecuta lo que falta, lee la idea clave y aplica el reto.
5. Prueba la variante siguiente o elige otro caso.

En los casos con ciclo o función, el recorrido salta o vuelve a líneas ya vistas: el contador dice el paso, la línea y la vuelta, y el botón,
a qué línea se va. En retrasos hay además una comparación de las dos reglas.

El botón destacado de la barra indica siempre el paso siguiente. Para clase y autoevaluación, véase [la guía docente](docs/guia-docente.md).

Teclado: `Espacio` reproduce o pausa, `←` y `→` retroceden y avanzan, `R` reinicia, `F` alterna la pantalla completa y
`Esc` cierra. Los atajos no actúan mientras el foco está en un selector, el deslizador o una casilla.

## Añadir un caso

Un caso son datos: no lleva estilos ni componentes propios. Véanse [la guía para crear un caso](docs/guia-caso.md) y [el sistema de diseño](DESIGN.md).

## Tamaño admitido y límites

- El contenido es fijo: programas de tres a siete líneas, con bloques acotados, listas de hasta 3 elementos (4 en el ciclo con filtro), como mucho
  dos listas (A y B), un diccionario, un arreglo de 2×3, una tabla de tres filas y 31 variantes. No se puede escribir ni ejecutar código propio.
- El diseño, el motor y la interfaz no están pensados ni probados para listas o programas mayores. Las combinaciones que el
  diagrama no dibuja se rechazan; la lista está en [la guía de casos](docs/guia-caso.md).
- La equivalencia con Python vale para los 31 programas incluidos y sus retos, no para Python en general.
- La autoevaluación es un recurso para aprender, no un examen: no autentica ni califica, y las respuestas están en el JavaScript
  descargado. El avance de cada capítulo se guarda en `sessionStorage` y dura lo que la pestaña.
- Si no se puede descargar la vista de un caso, la aplicación ofrece «Reintentar» y «Recargar la página».
- No se guardan datos personales.
- Proyección pensada para 1280×720 o más.
- Las pruebas de navegador usan Chromium. Firefox y Safari no se han comprobado.

## Estructura

| Carpeta | Contenido |
|---|---|
| `src/domain/` | Motor de la traza, validación de programas, sesión, comparación (`alineacion.ts`, `comparacion.ts`) y enteros (`entero.ts`) |
| `src/content/` | Capítulos, variantes, versiones, predicciones y glosario |
| `src/ui/` | Vistas, diagramas y estilos; comparación (`Comparador.tsx`), desplazamiento (`desplazamiento.ts`) y ritmo (`ritmo.ts`) |
| `src/app/` | Rutas, navegación, almacenamiento y composición |
| `tests/`, `e2e/`, `tools/` | Pruebas (las marcadas `@critico` se exigen para publicar), referencia en Python e inventario |
| `docs/` | Guías docente y de casos, diseño y registro |
| `.github/workflows/` | Flujo de publicación |

`node tools/inventario.mjs [archivo]` lista los archivos del producto con su SHA-256 y una huella global, para
identificar una entrega.
