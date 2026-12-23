# Diseño de Data Science Programming Lab · DSP-1

Especificación del incremento DSP-1. Identificador del producto: `data-science-programming`.
Proyecto nuevo, sin línea base previa.

> Vigencia: `diseno-1.1.md` sustituye los requisitos S1 a S12. Este documento se conserva como contrato de DSP-1.

## 1. Objetivo y flujo de clase

El docente abre un caso, pide una predicción, muestra la operación que cambia un dato, retrocede, prueba
una variante y comprueba el resultado. Alcance: 3 capítulos (`tipos`, `indices`, `referencias`) y 11 variantes.
Fuera de alcance: capítulos de DSP-2 a DSP-7 (no aparecen en la interfaz), aula, diapositivas, calificación, fechas.

## 2. Matriz de resultados esperados

`p*` es el número de operaciones ya ejecutadas en el punto de predicción. «Pasos» incluye el intento fallido.

| Capítulo | Variante | Cambio respecto a la base | Pasos | p* | Salida | Excepción (línea) | Estado final relevante |
|---|---|---|---|---|---|---|---|
| tipos | texto (predet.) | base | 3 | 1 | `777` | ninguna | resultado = "777" (str) |
| tipos | entero | L2 `resultado = int(unidades) * 3` | 3 | 1 | `21` | ninguna | resultado = 21 (int) |
| tipos | invalido | L1 `unidades = "7x"`, L2 como `entero` | 2 | 1 | vacía | ValueError (L2) | `resultado` no existe |
| indices | ultimo (predet.) | base, i = -1 | 4 | 2 | `Duitama` | ninguna | destino = "Duitama" |
| indices | primero | L2 `i = 0` | 4 | 2 | `Tunja` | ninguna | destino = "Tunja" |
| indices | fuera | L2 `i = 3` | 3 | 2 | vacía | IndexError (L3) | `destino` no existe |
| indices | vacia | L1 `paradas = []`, i = -1 | 3 | 2 | vacía | IndexError (L3) | `destino` no existe |
| referencias | alias (predet.) | base | 4 | 2 | `[2, 0, 3]` | ninguna | cupos y prueba → A = [2, 0, 3] |
| referencias | copia | L2 `prueba = cupos.copy()` | 4 | 2 | `[2, 1, 3]` | ninguna | cupos → A = [2, 1, 3], prueba → B = [2, 0, 3] |
| referencias | alias-fuera | L3 `prueba[3] = 0` | 3 | 2 | vacía | IndexError (L3) | A = [2, 1, 3], dos nombres a A |
| referencias | copia-fuera | L2 copia, L3 `prueba[3] = 0` | 3 | 2 | vacía | IndexError (L3) | A y B = [2, 1, 3], distintas |

Total: 6 ejecuciones con impresión, 5 excepciones didácticas (1 ValueError, 4 IndexError).

Mensajes de CPython: `invalid literal for int() with base 10: '7x'`, `list index out of range` (lectura),
`list assignment index out of range` (escritura).

Regla de índices: válido si `-n <= i < n`; si `i < 0` y es válido, posición `n + i`. Sin módulo. Motor probado además con -3 y -4.

## 3. Contratos

Un archivo tiene un solo responsable. El dominio no importa React, reloj ni navegador.

Los consumidores externos importan solo de `src/domain/index.ts` y `src/content/index.ts`, que reexportan todos los símbolos del contrato.
`src/domain/tipos.ts` no importa de `src/content`. Una dependencia circular entre `domain` y `content` no se admite: `content` importa tipos de `domain`, y `domain/traza.ts` y `domain/sesion.ts`
importan las definiciones de `content`.

### 3.1. Dominio (`src/domain/`, responsable dsp-motor)

```ts
// tipos.ts
export type ModoId = 'presentacion' | 'exploracion' | 'evaluacion';
export type ListaId = 'A' | 'B';
export type SentenciaId = 'L1' | 'L2' | 'L3' | 'L4';
export type Escalar = { readonly tipo: 'str'; readonly valor: string } | { readonly tipo: 'int'; readonly valor: number };
export type Valor = Escalar | { readonly tipo: 'ref'; readonly lista: ListaId };
export interface Lista { readonly id: ListaId; readonly elementos: readonly Escalar[] }
export interface Vinculo { readonly nombre: string; readonly valor: Valor }
export interface Excepcion { readonly clase: 'ValueError' | 'IndexError'; readonly mensaje: string; readonly sentencia: SentenciaId }
export interface Estado {
  readonly nombres: readonly Vinculo[];      // orden de creación
  readonly listas: readonly Lista[];         // cada lista, una sola vez
  readonly salida: readonly string[];        // una entrada por print, sin comillas de repr
  readonly excepcion: Excepcion | null;
}
export interface Narracion { readonly ocurrio: string; readonly porque: string; readonly cambio: string; readonly siguiente: string }
// Detalle para dibujar la transformación; unión discriminada por `clase`
export type Detalle =
  | { clase: 'asignar-escalar'; nombre: string; valor: Escalar }
  | { clase: 'crear-lista'; nombre: string; lista: ListaId }
  | { clase: 'repetir-texto'; texto: string; veces: number; resultado: string }
  | { clase: 'convertir-multiplicar'; texto: string; entero: number | null; factor: number; resultado: number | null }
  | { clase: 'leer-indice'; lista: ListaId; longitud: number; indice: number; posicion: number | null }
  | { clase: 'compartir'; origen: string; destino: string; lista: ListaId }
  | { clase: 'copiar'; origen: string; destino: string; de: ListaId; a: ListaId }
  | { clase: 'escribir-indice'; lista: ListaId; longitud: number; indice: number; posicion: number | null; antes: Escalar | null; despues: Escalar }
  | { clase: 'imprimir'; nombre: string; texto: string };
export interface Operacion {
  readonly ordinal: number; readonly sentencia: SentenciaId; readonly accion: string;
  readonly lecturas: readonly string[]; readonly destino: string | null; readonly cambio: string | null;
  readonly desenlace: 'completada' | 'excepcion'; readonly detalle: Detalle; readonly narracion: Narracion;
}
export interface Paso { readonly operacion: Operacion; readonly estado: Estado }
export interface Traza { readonly capituloId: string; readonly varianteId: string; readonly inicial: Estado; readonly pasos: readonly Paso[] }
```

- Las sentencias declarativas son una unión discriminada de instrucciones; de ellas se derivan **el texto Python y la ejecución**.
  El resultado nunca se escribe a mano en la variante.
- `generarTraza(capituloId, varianteId): Traza`. Pura, determinista, congelada en profundidad. Configuración inválida lanza
  `ConfiguracionInvalida` (distinta de una excepción didáctica).
- `estadoEn(traza, p)`, `operacionEn(traza, p)` (null si p = 0), `metricas(estado): { nombres: number; listas: number; impresiones: number }`,
  `formatear(valor|lista, 'repr'|'str')`, `resolverIndice(longitud, indice): number | null`.
- La narración se calcula con los valores del estado. `siguiente` describe la próxima sentencia sin anticipar su resultado
  (ni que fallará), y en el último paso indica que el programa terminó o se detuvo.
- `formatear` de una referencia devuelve `lista A`; el contenido se obtiene pasando la `Lista`. `accion` es una frase en español. `lecturas` contiene nombres de variables.
  `destino` es el nombre creado, `A[1]` en una escritura y null en `print` o excepción. `estadoEn` lanza `RangeError` fuera de 0..total.
- Al fallar una sentencia se conserva el estado previo, se añade la excepción y la traza termina.

### 3.2. Sesión de reproducción (`src/domain/sesion.ts`, dsp-motor)

Reductor puro y único controlador del cursor.

```ts
export interface Sesion {
  readonly capituloId: string; readonly varianteId: string; readonly modo: ModoId;
  readonly cursor: number; readonly reproduciendo: boolean; readonly velocidad: 0.5 | 1 | 2;
  readonly pausarEnPrediccion: boolean;            // por defecto true
  readonly evaluacion: 'bloqueada' | 'revelada' | null;  // null fuera de evaluación
  readonly opcionElegida: string | null;
}
export type AccionSesion =
  | { tipo: 'reproducir' } | { tipo: 'pausar' } | { tipo: 'avanzar' } | { tipo: 'retroceder' }
  | { tipo: 'saltar'; paso: number } | { tipo: 'reiniciar' } | { tipo: 'velocidad'; valor: 0.5 | 1 | 2 }
  | { tipo: 'tic' }                                // avance automático; ignorado si no reproduce
  | { tipo: 'variante'; id: string } | { tipo: 'modo'; id: ModoId }
  | { tipo: 'pausar-en-prediccion'; valor: boolean } | { tipo: 'elegir'; opcion: string }
  | { tipo: 'revelar' } | { tipo: 'nueva-prediccion' };
export function crearSesion(i: { capituloId: string; varianteId?: string; modo?: ModoId; evaluacion?: 'bloqueada'|'revelada'; opcionElegida?: string|null }): Sesion;
export function reducir(s: Sesion, a: AccionSesion): Sesion;
export function limite(s: Sesion): number;         // último paso alcanzable: p* si está bloqueada; total en otro caso
```

- `variante`: detiene, opción nula; fuera de evaluación, cursor 0; en evaluación, bloqueada con cursor p*. Reiniciar conserva variante, detiene, cursor 0.
- Entrar en `evaluacion`: bloqueada, cursor p*, opción nula. Salir de evaluación bloqueada: **se rechaza** (dentro del capítulo, la única salida es revelar; véase 7.4).
  Tras revelar: cursor sigue en p*, límite total, puede cambiar de modo (cursor se conserva).
- Bloqueada: cursor en 0..p*; se puede retroceder para revisar operandos. Ninguna acción lo lleva más allá de p*. `reproducir` en p* no hace nada.
- `tic`: en presentación y exploración, si `pausarEnPrediccion` y el avance llega a p*, se detiene allí; al reproducir de nuevo continúa.
- Al llegar al final se detiene y la última operación sigue visible. `reproducir` al final repite desde 0 (el botón se rotula «Repetir»).
- `modo`: siempre detiene; al mismo modo, sin efecto; al salir de revelada, `evaluacion` y opción pasan a null.
- `nueva-prediccion`: solo si está revelada; misma variante, bloqueada, cursor p*, opción nula. `elegir` y `revelar`: solo con bloqueo.
- Toda acción no aplicable devuelve la misma referencia `s`. Un id de variante inválido lanza `ConfiguracionInvalida`.
- `saltar` se acota a 0..limite y detiene. `avanzar` y `retroceder` detienen la reproducción.

### 3.3. Contenido (`src/content/`, dsp-motor)

```ts
export interface Opcion { id: string; texto: string; correcta: boolean; explicacion: string } // explicación de respuesta o distractor
export interface Prediccion { pausaTras: SentenciaId; pregunta: string; pistas: readonly string[]; evidenciaVisible: string;
  opciones: readonly Opcion[]; respuesta: string; justificacion: string;
  esperado: { salida: string | null; excepcion: 'ValueError' | 'IndexError' | null; listas: number } }
export interface Variante { id: string; etiqueta: string; etiquetaNeutra: string; proposito: string;
  instrucciones: ...; anotaciones: Readonly<Partial<Record<SentenciaId, string>>>; datosPrevistos: readonly { nombre: string; texto: string }[]; prediccion: Prediccion }
export interface Ampliacion { regla: string; errorFrecuente: string; ejemplo: string }
export interface Capitulo { id: string; titulo: string; pregunta: string; conceptos: readonly string[]; objetivo: string;
  variantePredeterminada: string; variantes: readonly Variante[]; ampliacion: Ampliacion;
  ayudaDocente: readonly string[] }
export const capitulos: readonly Capitulo[];       // única fuente del índice y del selector
export function listado(capituloId, varianteId): readonly { id: SentenciaId; numero: number; codigo: string }[];
```

- Títulos: «Tipos de datos», «Índices de una lista», «Referencias y copias de listas». Preguntas orientadoras: las del encargo.
- `etiquetaNeutra`: «Versión 1», «Versión 2»… `pregunta`, `pistas` y `evidenciaVisible` no contienen la respuesta.
  Las anotaciones de código de líneas posteriores a la pausa no la anticipan (la interfaz además las oculta en bloqueo).
- Orden de opciones no uniforme: la correcta no ocupa siempre el mismo lugar. Entre 3 y 4 opciones, distractores plausibles.
- `proposito`: alias, compartir es intencional (corregir la lista oficial con otro nombre); copia, aislar una prueba;
  *-fuera, reconocer el fallo de índice. Copia superficial explicada: copia el contenedor, no los objetos anidados.
- `glosario.ts`: `export const glosario: readonly { termino: string; ingles: string; definicion: string }[]`.

### 3.4. Aplicación (`src/app/`, `src/main.tsx`, configuración, dsp-integracion)

- `src/app/ruta.ts`: `analizarRuta(hash)` puro → `{ tipo: 'indice' } | { tipo: 'caso', capituloId, varianteId, modo } | { tipo: 'error', mensaje }`;
  `construirEnlace(sesion)` devuelve solo el fragmento;
  `src/app` pasa en `enlace` la URL absoluta (página actual sin fragmento + fragmento) y `src/ui` la copia sin modificarla. Por defecto variante predeterminada y modo `presentacion`. Un valor inválido muestra explicación
  y enlace al índice (y al caso con valores predeterminados si el capítulo existe).
- `src/app/almacen.ts`: `sessionStorage`, clave `dspl:evaluacion`, `{ [capituloId]: { varianteId, estado, opcion } }`. Datos corruptos se ignoran.
- Un capítulo con predicción **bloqueada** en la pestaña gana a cualquier ruta de ese capítulo: se abre en evaluación, con la
  variante guardada, y se avisa. Con «revelada», una ruta de evaluación sin variante, o con la
  guardada, la restaura revelada; con otra variante válida crea una predicción bloqueada de esa variante; una ruta de otro modo borra lo guardado.
- La URL se sincroniza con `history.replaceState` dentro de un capítulo (no se acumulan entradas con variantes en el historial).
  En evaluación, bloqueada o revelada, la URL es `#/caso/<id>?modo=evaluacion`, sin variante. Una ruta de evaluación
  con variante la usa una vez y la borra de la URL.
- `document.title` contiene solo el título del capítulo y el producto.
- Índice con carga inicial; la vista del caso con `React.lazy`. Límite de error con vuelta al índice.
- CSP de producción por `<meta>` insertada solo en la compilación: `default-src 'none'; script-src 'self'; style-src 'self';
  img-src 'self'; font-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'`. `base: './'`, `build.assetsInlineLimit: 0`.

### 3.5. Interfaz (`src/ui/`, dsp-interfaz)

`src/ui/VistaCaso.tsx` exporta por defecto `VistaCaso(props: { sesion: Sesion; despachar(a: AccionSesion): void; enlace: string; aviso: string | null; irACapitulo(id: string): void })`.
`src/ui/VistaIndice.tsx` exporta por defecto `VistaIndice()`. `src/ui/estilos.css` importada por `main.tsx`.
`src/app` posee el reductor (`useReducer`), la URL y el almacén; `src/ui` posee el temporizador que emite `tic`, el teclado, la pantalla completa y las preferencias visuales.

## 4. Interfaz

- **Proyección (≥ 1100 px):** cabecera; escenario ≈ 60 % y código ≈ 40 %; franja de explicación; barra de controles siempre visible.
  En Presentación a 1280 × 720 y texto al 100 %, pregunta, diagrama, código, explicación y controles caben sin desplazamiento.
  Estrecha: diagrama, código, explicación; controles fijos abajo sin tapar contenido.
- **Escenario:** nombres como etiquetas y flechas a contenedores A/B; celdas con índice positivo y negativo; escalares con tipo;
  salida estilo consola; excepción con rótulo. Antes de ejecutar se muestran «Datos previstos» separados de «En memoria» (vacía).
  Lectura: cian con rótulo «lee». Escritura: verde con «cambió 1 → 0». Decisión de límite: ámbar con la comprobación `-n <= i < n`. Error: rojo con icono y clase.
  El error de índice muestra una celda fantasma discontinua «no existe», no una celda real.
- **Editor:** solo lectura, números, resaltado propio, línea activa con marca y forma además de color, anotación breve. Paso 0 sin línea activa.
- **Métricas:** nombres, listas, impresiones, derivadas del estado.
- **Inspector y paneles (Exploración):** variables, tipos, referencias, salida, excepción; antes/después; historial hasta el cursor; ampliación; ayuda docente; glosario.
  En Presentación, los secundarios se abren bajo demanda.
- **Alternativa textual:** descripción del estado actual equivalente al dibujo; región viva solo para cambios en pausa o por paso manual.
- **Teclado:** Espacio, ←/→, R, F, Esc. Sin efecto con foco en campo, selector, deslizador, radio, ni con Ctrl/Alt/Meta. Espacio sobre un botón activa el botón.
- **Tamaño de texto:** control 85, 100, 115, 140 %. Etiquetas principales ≥ 14 px y secundarias ≥ 12 px efectivos en cualquier ajuste.
- Movimiento reducido: sin desplazamientos ni trazado animado, con la misma información.
- Colores: fondo #080C12, superficies #111925, texto #F5F7FA, secundario #B6C4D4; cian, verde, ámbar y rojo ≥ 4,5:1 como texto. Fuentes del sistema.
- Aviso visible «Simulación de Python; los 11 programas se contrastaron con CPython» (versión en la documentación).

### Predicción bloqueada

Visible: título del capítulo, código, diagrama y estado hasta el cursor (≤ p*), pregunta de predicción, pistas y opciones sin corrección.
**Oculto** (no renderizado, tampoco con `hidden`, `aria-*`, `title` o `data-*`): pregunta orientadora (en `tipos` contiene la respuesta), objetivo, propósito,
etiqueta real de la variante (se usa la neutra), total de pasos (delata el error), métricas (se pregunta cuántas listas hay), narración del paso (se
sustituye por «Se ejecutó Ln. Observa el estado»), anotaciones de código, ampliación, ayuda docente, glosario, opción correcta.
El diagrama sí muestra las flechas: son la evidencia para responder. El cambio de modo se desactiva y explica por qué. El enlace copiado es el de evaluación.
Revelar exige confirmación docente en un segundo paso. Al revelar: respuesta, justificación, comentario por opción y botón para comprobar paso a paso.
Es un control de aula: los datos están en el paquete JavaScript, no hay autenticación.

Visible también: «Datos previstos» (solo literales del programa), `evidenciaVisible`, la salida y la alternativa textual, que enumera nombres, valores y
contenedor al que apunta cada nombre, sin recuento ni conclusión. Ocultos también: inspector, historial, antes/después y los textos `accion`, `cambio` y `detalle.clase`.
La región viva solo anuncia «Se ejecutó Ln». **Todo elemento no enumerado como visible está oculto.**
En bloqueo, ningún atributo (`value`, `id`, `name`, `class`, `data-*`, `aria-*`…) contiene `Variante.id`: el selector usa el ordinal y lo traduce al despachar.
`Opcion.id` es neutro (`o1`…`o4`) y no se correlaciona con `correcta`. La prueba de fugas examina el `outerHTML` completo.

### Reglas comunes a todos los modos

- En `indices`, `i` se dibuja como escalar sin vínculo con ninguna celda. Resaltado de celda, comprobación de límite, cálculo `n + i` y celda fantasma derivan solo del
  `detalle` de la operación ya ejecutada (`leer-indice`, `escribir-indice`).
- En Presentación y Exploración, en pausa con cursor p* y `pausarEnPrediccion`, la franja muestra «Predicción» y `prediccion.pregunta`, sin opciones ni respuesta. Reproducir o avanzar continúa.
- Flechas, bordes de celda, iconos, marca de línea activa e indicador de foco ≥ 3:1 sobre su fondo. Todo control muestra foco visible con teclado.
- `src/ui` no crea elementos `<style>` ni usa URI `data:`.
- `tic` cada 1800 ms / velocidad.

### Nombres accesibles (contrato con las pruebas E2E)

| Rol | Nombres |
|---|---|
| button | Reproducir, Pausar, Repetir, Avanzar, Retroceder, Reiniciar, Pantalla completa, Copiar enlace, Revelar respuesta, Confirmar revelación, Cancelar, Nueva predicción, Ayuda docente, Glosario, Ampliar |
| slider | Paso |
| combobox (`<select>` nativo) | Capítulo, Variante, Velocidad, Tamaño de texto |
| radiogroup «Modo» con radio | Presentación, Exploración, Evaluación formativa |
| radiogroup «Tu predicción» | una radio por opción |
| checkbox | Pausar en la predicción |
| region | Diagrama, Código, Explicación, Salida, Inspector, Historial, Antes y después, Predicción |
| link | Volver al índice |

En el editor, cada línea es `[data-linea="L1"]` y la activa lleva `aria-current="step"`. El nombre se expone con texto visible o `aria-label` exactos; los atajos van aparte.

## 5. Estados de error

| Situación | Respuesta |
|---|---|
| Capítulo, variante o modo inválido en la URL | Vista de error que nombra el parámetro, sin iniciar el caso, con vuelta al índice |
| Excepción didáctica | Parte de la traza; se rotula «Excepción del programa de ejemplo» |
| Fallo del simulador | Límite de error, rotulado «Error del simulador», con vuelta al índice |
| Fallo al descargar la vista del caso | «No se pudo cargar el caso», con «Reintentar», «Recargar la página» y vuelta al índice |
| Portapapeles o pantalla completa no disponibles | Aviso y alternativa (enlace seleccionable) |
| `sessionStorage` no disponible o corrupto | Se continúa sin restaurar |

## 6. Pruebas

| Nivel | Lugar | Responsable |
|---|---|---|
| Unitarias del motor y la sesión | `src/domain/*.test.ts`, `src/content/*.test.ts` | dsp-motor |
| Rutas y almacén | `src/app/*.test.ts` | dsp-integracion |
| Matriz esperada | `tests/fixtures/matriz-dsp1.json` | dsp-apoyo, valida dsp-pruebas |
| Referencia CPython | `tools/reference/` | dsp-pruebas |
| Integración motor–matriz, fugas de predicción, rendimiento | `tests/` | dsp-pruebas |
| Navegador, raíz y subruta, capturas; cero solicitudes fuera del origen; cero infracciones de CSP | `e2e/` | dsp-pruebas |
| `esperado`, única opción correcta y `respuesta` coherentes con la traza en las 11 variantes | `src/content/*.test.ts` | dsp-motor |
| Instalación limpia en carpeta temporal: `npm ci`, tipos, pruebas, compilación, enlace directo | `docs/resultados.md` | dsp-pruebas |
| Comandos del apartado 7.1, `README.md`, `docs/guia-docente.md` | raíz y `docs/` | dsp-integracion |
| Trazabilidad, veredicto y registro de continuidad | `docs/registro.md`, `docs/veredicto.md` | director |

`verify:python`: `tools/reference/referencia.py` contiene sus propios programas, los ejecuta sentencia a sentencia con CPython y emite JSON (código, tipos,
valores, identidad con `is`, salida, excepción por línea). `tools/reference/verificar.mjs` localiza Python 3 (`PYTHON`, `py -3`, `python3`, `python`), carga el motor con
la API SSR de Vite y compara también con la matriz. Sin Python, termina con código distinto de cero y lo explica.
E2E sobre `dist/`, con servidor estático propio (`e2e/servidor.mjs`), puerto 4417 (variable `E2E_PORT`), raíz `/` y subruta `/cursos/dsp/`.
Resoluciones: 1280×720, 1366×768, 1920×1080, 2560×1440, 3840×2160 y una vista estrecha.

## 7. Decisiones

1. Sin Git: las instrucciones globales del docente reservan los commits. Cada candidato se identifica con un inventario SHA-256 (`tools/inventario.mjs`).
2. Dependencias de ejecución: solo `react` y `react-dom`. Sin enrutador, gestor de estado, biblioteca de diagramas ni de estilos.
3. El dominio incluye el reductor de sesión para probar el bloqueo sin navegador.
4. Salir de una predicción bloqueada solo es posible revelándola, volviendo al índice o yendo a otro capítulo; al volver sigue bloqueada.
5. La revisión previa del diseño (15 hallazgos, D1 a D15) se aceptó e incorporó al contrato antes de programar.
6. El índice muestra la pregunta orientadora de `tipos`, que menciona 777, porque el encargo (6.3.1) lo exige. Se oculta dentro del caso bloqueado.
7. Ampliar, Ayuda docente y Glosario se abren en un diálogo modal nativo (`<dialog>`): contiene el foco y no reorganiza la escena. Una columna lateral recortaba el diagrama al ampliar el texto.
8. En la pausa de predicción fuera de evaluación solo se muestra la pregunta y «Se ejecutó Ln». El alcance superficial de `copy()` se explica al ejecutar L3 en `copia`, y en L2 si la pausa está desactivada.
9. `npm run e2e` compila antes de probar; no se compara la antigüedad de `dist/`.
10. El foco va al título solo si la navegación deja la página sin elemento enfocado. Los selectores conservan el foco.
