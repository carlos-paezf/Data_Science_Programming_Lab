# Data Science Programming Lab

Aplicación web estática para enseñar, paso a paso, cómo cambia un dato al ejecutar un programa corto en Python.
Incluye tres capítulos (tipos de datos, índices de una lista, referencias y copias) con once variantes.
El navegador no ejecuta Python: muestra una simulación escrita en TypeScript que en desarrollo se contrasta con CPython.

En uso no necesita cuenta, servidor propio ni servicios externos.

Aplicación publicada: <https://carlos-paezf.github.io/Data_Science_Programming_Lab/>. Allí está lo del último push a `main` que
superó el flujo de publicación. Este README describe DSP-1.1, que no llega a esa dirección hasta que se haga ese push.

## Requisitos

| Para | Necesitas |
|---|---|
| Instalar, ejecutar, probar y compilar | Node `^22.12.0`, `^24.0.0` o `>=26.0.0`, y npm 10 o posterior |
| `npm run verify:python` | Además, Python 3 (biblioteca estándar) |
| `npm run e2e` | Además, el Chromium de Playwright |
| Usar la aplicación compilada | Un navegador y cualquier servidor de archivos estáticos |

Versiones con las que se comprobó: Node 22.15.0, npm 10.9.2 y Python 3.13.3 en Windows 11.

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
| `npm run verify:python` | Compara el motor y la tabla de resultados esperados con la ejecución en CPython |
| `npm run build` | Tipos y compilación a `dist/` |
| `npm run e2e` | Compila a `dist/` y ejecuta los recorridos de navegador sobre esa compilación |

`verify:python` busca el intérprete en la variable `PYTHON` y después como `py -3`, `python3` y `python`.

### Qué se valida antes de publicar

Cada push a `main` (o la ejecución manual) pasa por `.github/workflows/pages.yml`, en Linux con Node 22 y CPython 3.13:

1. `npm ci`
2. `npm run typecheck`
3. `npm test`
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
| `#/caso/referencias?modo=presentacion&v=02` | Un capítulo, un modo y una versión |
| `#/caso/referencias?modo=evaluacion&v=02` | La evaluación de la versión 02 |
| `#/caso/indices?modo=evaluacion` | La evaluación de la variante predeterminada |

- Capítulos y variantes: `tipos` (`texto`, `entero`, `invalido`), `indices` (`ultimo`, `primero`, `fuera`, `vacia`),
  `referencias` (`alias`, `copia`, `alias-fuera`, `copia-fuera`).
- Modos: `presentacion` (predeterminado), `exploracion`, `evaluacion`.
- `v` es la versión (`01` a `04`; `2` no equivale a `02`). La barra y «Copiar enlace» la usan en los tres modos.
  La correspondencia con las variantes está en la guía docente.
- Los enlaces antiguos con `?variante=…` siguen sirviendo en cualquier modo y la barra pasa a mostrar `v`. No se combina
  con `v`. Sin versión se abre la predeterminada.
- Los parámetros de seguimiento `utm_*`, `fbclid` y `gclid` se ignoran y desaparecen de la barra.
- Un parámetro desconocido, o un valor no válido o repetido, muestra una explicación y la vuelta al índice. Si hay una predicción bloqueada en ese
  capítulo, se mantiene.
- Con una predicción bloqueada, pedir otra versión en la misma pestaña ofrece abrirla en una pestaña nueva.

## Uso en clase

Véase [la guía docente](docs/guia-docente.md).

| Control | Función |
|---|---|
| «Ejecutar línea N» | Acción principal: ejecuta la próxima línea |
| «Reiniciar», «Retroceder», «Reproducir», deslizador | Recorrer el programa |
| «Modo», «Iniciar evaluación», «Salir de la evaluación» | Presentación, Exploración y evaluación |
| «Guía de repaso», «Ayuda docente», «Tamaño de texto», «Copiar enlace» | Herramientas |
| «Opciones» | Velocidad, pausa en la predicción, pantalla completa, atajos y «Acerca del simulador» |
| «Comparar con copy()» / «Comparar con asignación» | Las dos ejecuciones lado a lado, en las variantes de índice 1 |

Teclado: `Espacio` reproduce o pausa, `←` y `→` retroceden y avanzan, `R` reinicia, `F` alterna la pantalla completa y
`Esc` cierra. Mantener una tecla o hacer doble clic no cruza la pausa de predicción. Los atajos no actúan mientras el foco está en un selector, el deslizador o una casilla.

## Tamaño admitido y límites

- El contenido es fijo: programas de tres o cuatro sentencias (hasta 4 pasos), listas de hasta 3 elementos, como mucho
  dos listas (A y B) y 11 variantes. No se puede escribir ni ejecutar código propio.
- El diseño, el motor y la interfaz no están pensados ni probados para listas o programas mayores.
- La equivalencia con Python vale para los once programas incluidos, no para Python en general.
- La evaluación formativa es un recurso didáctico, no un examen seguro: no autentica, no califica y las respuestas están
  en el JavaScript descargado. El bloqueo se guarda en `sessionStorage`: dura lo que la pestaña y no pasa a una pestaña nueva abierta
  desde el enlace. Si el navegador no permite guardar, se mantiene mientras no se recargue la página.
- Si no se puede descargar la vista de un caso, la aplicación ofrece «Reintentar» y «Recargar la página».
- No se guardan datos personales.
- Proyección pensada para 1280×720 o más.
- Las pruebas de navegador usan Chromium. Firefox y Safari no se han comprobado.

## Estructura

| Carpeta | Contenido |
|---|---|
| `src/domain/` | Motor de la traza, sesión de reproducción, comparación (`comparacion.ts`) y lectura de enteros (`entero.ts`) |
| `src/content/` | Capítulos, variantes, versiones, predicciones y glosario |
| `src/ui/` | Vistas y estilos; `Comparador.tsx` y el ritmo de reproducción (`ritmo.ts`) |
| `src/app/` | Rutas, navegación, almacenamiento y composición |
| `tests/`, `e2e/`, `tools/` | Pruebas (`e2e/criticos.spec.ts` para publicar), referencia en Python e inventario |
| `docs/` | Guía docente, diseño y registro |
| `.github/workflows/` | Flujo de publicación |

`node tools/inventario.mjs [archivo]` lista los archivos del producto con su SHA-256 y una huella global, para
identificar una entrega.
