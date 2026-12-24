# Diseño · DSP-1.2 · Aprendizaje autónomo

Parte de `d37c372`. Sustituye lo indicado en §1; `diseno-1.1.md` y `diseno.md` siguen vigentes en lo demás. El motor, las 11 variantes, sus versiones, trazas y salidas no cambian.
Las cinco incidencias del encargo se reprodujeron en `d37c372` (medidas en `informe-1.2.md`).

## 1. Decisiones sustituidas

| N.º | Antes | Ahora |
|---|---|---|
| T1 | Entrada en Presentación | Entrada en **Estudiar** (`modo=exploracion`, mismo id interno y misma ruta) |
| T2 | Predicción con opciones solo en evaluación; revelar con dos clics y permiso docente | Las mismas opciones en la pausa de Estudiar; «Comprobar mi respuesta» resuelve con una activación |
| T3 | Bloqueo que gana a cualquier ruta, aviso y conflicto | La ruta pedida gana siempre; no hay bloqueo, aviso ni conflicto (se borra ese código) |
| T4 | Glosario oculto antes de responder | Definiciones neutrales desde el paso 0; glosario completo, regla, error y ejemplo tras resolver |
| T5 | «Comprobar paso a paso» y «Ejecutar línea N» a la vez; «Programa terminado» desactivado | Una sola acción principal, siempre la de la barra; al final abre otra variante |
| T6 | Consigna arriba y pregunta de la pausa en otro sitio | Una sola zona de pregunta arriba, en todos los anchos |
| T7 | Explicación bajo el diagrama a todo el ancho; cortes a 700 y 1100 px | Panel bajo el código; cortes por consulta de contenedor en `em` |
| T8 | Selector de capítulo, menú móvil, herramientas en la cabecera | Volver al índice, título, variante, Ayuda y Opciones |
| T9 | Contadores y fórmula del rango a la vista | A demanda |
| T10 | Comparación solo en índice 1 | En las cuatro variantes de referencias |

## 2. Estado (`src/domain/sesion.ts`)

```ts
type Resolucion = 'pendiente' | 'comprobada' | 'vista';   // vista: explicación abierta sin responder
interface Origen { varianteId: string; cursor: number; resolucion: Resolucion; opcionElegida: string | null }
// Sesion: `evaluacion` desaparece; entran
resolucion: Resolucion; opcionElegida: string | null; origen: Origen | null;   // origen solo en evaluación
```

- **Compuerta:** en `exploracion` y `evaluacion`, con `pendiente`, `limite = p*` (paso de la predicción). `presentacion` no tiene compuerta ni opciones. Invariante en todas las acciones: `cursor <= limite`.
- `elegir`: solo con compuerta y pendiente; solo marca. `comprobar`: exige opción; → `comprobada`, cursor p*. `ver-explicacion`: → `vista`, `opcionElegida = null`, cursor p*. `reintentar`: → `pendiente`, sin opción, cursor p*. Las cuatro detienen la reproducción.
- Mover el cursor (también reiniciar) no toca la resolución ni la opción.
- `variante`: resolución pendiente, sin opción, detenido; cursor 0, o p* en evaluación (conserva `origen`).
- `modo` a `evaluacion`: guarda `origen` y deja p*, pendiente, sin opción. Entre `exploracion` y `presentacion`: conserva variante y cursor. Al entrar en `exploracion` con cursor > p*, la resolución es `vista` (el resultado ya se vio); si no, `pendiente`. En `presentacion`, siempre `pendiente` sin opción.
- `volver-a-estudiar` (solo en evaluación): modo `exploracion`; con `origen`, su variante, cursor, resolución y opción (misma regla del cursor > p*); sin él, la misma variante en p*: pendiente y sin opción si no se había resuelto, o con su resolución y su cursor si ya se resolvió. `origen` pasa a null.
- `reproducir` con la compuerta en p*: nada. `tic` se detiene en `limite`; en Presentación, en p* si `pausarEnPrediccion`.
- `comparacionDisponible`: variante con `comparacion`, modo distinto de evaluación, cursor ≥ 3, sin reproducir.

`src/domain/estudio.ts`, puro; **de aquí salen lo visible y lo anunciado**:

```ts
type Fase = 'inicio' | 'avance' | 'pregunta' | 'respuesta' | 'cierre';
faseDe(s): Fase
// inicio: cursor 0 (en evaluación pendiente, cualquier cursor es 'pregunta')
// pregunta: cursor p* pendiente con compuerta; o Presentación en p* con pausarEnPrediccion y detenida
// respuesta: cursor p* con compuerta y resuelta · cierre: cursor = total de la traza · avance: lo demás
type Principal =
  | { tipo: 'avanzar'; linea: number }
  | { tipo: 'comprobar'; falta: boolean }            // falta: no hay opción elegida
  | { tipo: 'siguiente'; varianteId: string; texto: string };
principalDe(s): Principal
// evaluación pendiente con cursor < p*: 'avanzar'. En Presentación en la pausa: 'avanzar'.
```

## 3. Rutas y persistencia (`src/app`)

- Sin `modo`: `exploracion`. El resto de `analizarRuta` y `construirEnlace` no cambia.
- `Vista` de caso = `{ tipo: 'caso'; sesion }`. Desaparecen `aviso`, `conflicto`, `history.state` y sus props.
- Almacén por capítulo, clave nueva `dspl:estudio`: `{ varianteId, modo: 'exploracion'|'evaluacion', cursor, resolucion, opcion, origen }`. Se valida todo al leer (variante, opción, cursor entero y dentro del límite). La clave `dspl:evaluacion` anterior se ignora y se borra. Presentación borra la entrada.
- `resolverVista`: solo se restaura si la ruta nombra la versión (`versionExplicita`) **y** coinciden variante y modo con lo guardado. En otro caso, sesión nueva de lo pedido. Como la barra siempre muestra la dirección completa, recargar, atrás y adelante continúan; la tarjeta del índice (sin versión) empieza de nuevo. Ruta no válida: error, y no se toca lo guardado.

## 4. Contenido (`src/content`)

```ts
// Capitulo
tema: string;                    // agrupa el índice solo si hay más de un tema
situacion: string;               // 1–2 frases, cierta en todas sus variantes; nunca adelanta el resultado
terminos: { termino: string; definicion: string; enCodigo?: string }[];  // neutrales; con enCodigo, solo si ese texto está en el programa
transferencia: { situacion: string; codigo: string[]; pregunta: string; opciones: Opcion[]; esperado: string };  // conceptual; esperado: salida de CPython del programa `codigo` (con la opción correcta si es una expresión)
// Variante (desaparece `ensayo`)
cierre: { idea: string; siguiente: { varianteId: string; texto: string } };
comparacion en las cuatro de referencias; las de índice 3 se comparan entre sí
```

| | tipos | indices | referencias |
|---|---|---|---|
| situacion | Un archivo de inventario trae como texto las unidades de cada lote. Hay tres lotes. | Una ruta registra sus paradas en orden. A veces la lista llega sin paradas. | Una agenda de laboratorio guarda los cupos de cada turno. Se ensaya un ajuste con otro nombre. |
| invitacion | ¿Qué cambia si se convierte el dato antes de multiplicar? | ¿Cómo consultar la última parada sin saber cuántas hay? | ¿Cambiará la agenda original al ajustar la prueba? |
| términos | unidades, resultado, variable, texto (str), entero (int), `*`, `int()` | paradas, i, destino, lista, índice, longitud | cupos, prueba, variable, lista, índice, `copy()` |
| siguiente | texto → entero «Probar con int()» · entero → invalido «Probar con "7x"» · invalido → entero «Volver a "7" con int()» | ultimo → fuera «Probar con el índice 3» · fuera → vacia «Probar con la lista vacía» · vacia → primero «Probar con el índice 0» · primero → ultimo «Probar con el índice -1» | alias → copia «Probar con copy()» · copia → copia-fuera «Probar con el índice 3» · alias-fuera → alias «Probar con el índice 1» · copia-fuera → copia «Probar con el índice 1» |
| transferencia | paginas = "12": ¿qué expresión da el doble como número? `int(paginas) * 2` | cinco respuestas de una encuesta: ¿qué índice da siempre la última si hay al menos una? `-1` | lecturas de un sensor, `[18, 21, 19]`, y una copia que se modifica: ¿qué imprime `print(lecturas)`? |

Definiciones con el tono de: «Una variable es un nombre que permite consultar un valor. Aquí, cupos permite ver los lugares disponibles por turno.» `int()`: «Función que intenta crear un número entero con el texto que recibe.» `*`: «Operador. Lo que hace depende del tipo de los valores que une.»
`copy()`: «Método que crea una copia superficial de una lista.» Ninguna definición, pista, término, etiqueta ni situación menciona excepciones, cuántas listas habrá ni el valor final. Primera pista de referencias: «Sigue las dos flechas. ¿Dónde termina cada una?». Las pistas van de menos a más concretas y ninguna concluye.
Explicación de la opción correcta de alias: «Ambos nombres apuntan a la misma lista. Al reemplazar el segundo valor mediante prueba, también ves el cambio desde cupos.» Explicaciones de las erróneas: qué supuesto falla. Español de Colombia, tuteo en la interfaz.

`Narracion` y `Detalle` no cambian; `explicarIndice(detalle): string` (dominio): «Hay tres elementos. El índice 1 señala el segundo.» · «Hay tres elementos. El índice -1 cuenta desde el final y señala el tercero.» · «Hay tres elementos, en las posiciones 0, 1 y 2. No hay ninguno en el índice 3.» · «La lista no tiene elementos: ningún índice señala uno.»

## 5. Interfaz (`src/ui`)

**Orden único** (DOM, lectura y móvil): cabecera → zona de pregunta → código → memoria y salida → panel → detalles → recorrido y barra.

| Zona | Contenido |
|---|---|
| Cabecera | Enlace «Volver al índice», `h1`, «Variante», «Ayuda», «Opciones». En evaluación, «Autoevaluación · Versión N» y botón «Volver a estudiar», siempre. En Presentación, además «Ayuda docente» |
| Pregunta (región «Pregunta») | `situacion`, «Datos de entrada», y un único `p.pregunta-vigente` (h2 visualmente destacado, foco programático): consigna si cursor < p*, pregunta de la predicción desde p*; en evaluación, siempre la segunda. Debajo, «¿Qué significa?» y un botón por término (nombre accesible «¿Qué significa «lista»?», `aria-expanded`) que abre su definición. En una columna, situación y datos solo se ven en el paso 0 y en evaluación (después están en Ayuda). El alto de la pregunta se reserva con la más larga del capítulo |
| Código | En una columna estrecha (< 40em) solo la línea ejecutada y la siguiente (en 0, L1 y L2; al final, las dos últimas) y el botón «Ver las N líneas» / «Ver menos líneas» |
| Memoria (región «Diagrama») | Fila de título con sitio fijo para «Comparar con …». Diagrama. «Salida». Notas: `explicarIndice`; en `<details>` «Ver la comprobación del rango», primero «La longitud n es la cantidad de elementos» y luego la fórmula |
| Panel | Según `faseDe` (abajo) |
| Detalles | `<details>` cerrado «Ver detalles: inspector, antes y después, historial y contadores». No se ofrece en evaluación pendiente; con la predicción pendiente, sin contadores ni columna de cambio. En las tres vistas |
| Barra | Principal, «Retroceder», contador «Línea N de M» («Sin ejecutar · M líneas»), «Reiniciar», «Reproducir/Pausar/Repetir», deslizador «Paso» (máximo M; se queda en el límite). En una columna solo quedan fijos «Retroceder», la principal y el contador; el resto va en el flujo, tras el panel |

**Panel por fase.** Región «Explicación», o «Predicción» en `pregunta`/`respuesta`.
- `inicio`: «Qué vas a lograr» (`objetivo`) y «Qué observar»: qué aparecerá en memoria al ejecutar la línea 1.
- `avance`: «Qué ocurrió» + `frase` + lo que sigue.
- `pregunta`: radiogroup «Tu predicción»; «Pedir una pista» (una cada vez, «Pista 1 de 3», hasta agotarlas); secundaria «Ver explicación». En Presentación: solo «Predicción» y «Comenta tu respuesta antes de ejecutar la línea N»; sin opciones.
- `respuesta`: «Elegiste: …», «Correcta.» o «No es correcta.» con su explicación (sin elección, «Viste la explicación sin responder.»); si no acertó, «Respuesta:» y su causa; «Qué observar:» + `comprobacion`; «Volver a intentar»; `<details>` «Ver más»: demás alternativas, regla, error frecuente, ejemplo.
- `cierre`: «Programa terminado» o «El programa se detuvo» (y que es una excepción esperada del ejemplo, no un fallo del sitio), «Qué ocurrió» + frase, «Idea clave» + `cierre.idea`, `<details>` «Reto: aplica la idea en otra situación» (opciones, «Comprobar el reto», explicación, «Repetir el reto»), «Volver a intentar» (si hay compuerta) y enlace «Elegir otro caso».
Al retroceder vuelve el texto de esa fase. La región viva se construye con la misma fase.

**Acción principal** (una por estado, única con clase `principal` fuera de los diálogos): «Ejecutar línea N» · «Comprobar mi respuesta» · texto de `siguiente`. En `pregunta` sin opción: si la segunda opción no se ve entera sobre la barra, dice «Ir a las opciones» y lleva el foco al grupo; si se ve, dice «Comprobar mi respuesta» y al activarla avisa «Elige una opción para comprobarla.» junto a la barra y enfoca el grupo. Tras elegir, siempre «Comprobar mi respuesta».
El segundo clic de un doble y la repetición de una tecla nunca ejecutan una acción principal de otro tipo ni cruzan la pausa. `→` con la predicción pendiente no hace nada.

**Si lo esencial no cabe.** Tras avanzar, si el dato que cambió (celda, nombre, salida o excepción) no se ve entero sobre la barra, la barra ofrece «Ver qué cambió», que lo desplaza a la vista y enfoca el diagrama. Nunca se desplaza la página sola al ejecutar.

**Foco.** Comprobar o ver explicación → elección o respuesta. Volver a intentar, siguiente variante, volver a estudiar, entrar en autoevaluación → la pregunta, con la página arriba. Cerrar diálogos → su botón.

**Opciones** (diálogo): «Modo» (radios «Estudiar», «Presentación»), «Autoevaluarme», «Tamaño de texto», «Velocidad», «Pausar en la predicción» (solo Presentación), «Copiar enlace» (el campo manual, dentro del diálogo), «Pantalla completa», atajos, acerca. En evaluación, sin modo ni autoevaluarme. Si falla la pantalla completa: con puntero táctil, girar el dispositivo o reducir el texto; con teclado, F11. Los avisos fuera del diálogo salen en la barra, nunca sobre la pregunta.
**Ayuda** (diálogo): situación, objetivo, datos y términos; tras resolver (o cursor > p* en Presentación), regla, error frecuente, ejemplo y glosario. **Ayuda docente**: solo Presentación.

**Composición.** Contenedor `caso`, con unidades `em` de su letra: el tamaño de texto y la barra de desplazamiento cuentan. Dos columnas desde 56em (5/12 y 7/12: código y panel a la izquierda, memoria a la derecha a lo alto de ambos); una columna por debajo. `useMovil` desaparece.
El diagrama no se mueve entre pasos en dos columnas; en una, no se mueve desde el paso 1. `scrollbar-gutter: stable`.
A 1024×768 y 1280×720, 100 %: pregunta, línea y opciones a la vista al llegar a la pausa sin desplazar. A 390×844, 100 %: pregunta, línea, diagrama completo y acción; en L3 «Comparar con …» pulsable. A 320×640: pregunta, línea y acción.

**Diagrama por datos.** Desaparecen `.cap-<id>` y `.pie-<id>`: las medidas (ancho de celda, de caja, de nombre, listas reservadas) se calculan del contenido de todas las variantes del capítulo y llegan como variables CSS y una forma (`escalares`, `una-lista`, `dos-listas`) deducida de `instrucciones`. En móvil al 140 % los valores del diagrama crecen al menos 1,2 veces respecto al 100 %.

**Comparación.** Todos los botones, también «Cerrar comparación», en una sola fila flexible que envuelve. En una columna, antes de los diagramas, tabla de dos filas: el dato original (`cupos`) y la consola en «Asignación directa» y «Copia superficial», derivada de las trazas al cursor común. Tras una excepción: última memoria válida y «La línea 4 no se ejecuta porque la línea 3 lanzó IndexError.» Al final no hay botón inactivo: un texto de estado ocupa su sitio y «Volver a L2» pasa a principal.

**Índice.** `h1` de 1.5rem en móvil; entrada de una frase y «Cada caso es independiente. Si empiezas con Python, prueba primero «Tipos de datos».»; previa sin alto fijo. A 320×640 y 100 % asoma la segunda tarjeta.

**Variables.** `--e1…--e7` = 4, 8, 12, 16, 24, 32, 48 (escaladas con `--u`); `--margen` 12/16/24; `--texto-pregunta` 20–24, `--texto-cuerpo` 16–18 (interlínea 1,45), `--texto-codigo` 16–18, `--texto-auxiliar` 14; `--toque` 44; colores por función (`--accion`, `--cambio`, `--lectura`, `--aviso`, `--fallo`). El padre controla `gap`.

## 6. Propiedad de archivos

| Frente | Archivos |
|---|---|
| Aprendizaje y estado (dsp-motor) | `src/domain/**`, `src/content/**`, `src/app/**`, `tests/**`, `tools/reference/**` |
| Interfaz (dsp-interfaz) | `src/ui/**` |
| Pruebas (dsp-pruebas) | `e2e/**`, `docs/pruebas-1.2.md` |
| Integración (dsp-integracion) | configuración, `.github/**`, `README.md`, copia limpia |
| Director | `docs/diseno-1.2.md`, `docs/informe-1.2.md`, `DESIGN.md`, `CLAUDE.md` |

**Banco de pruebas:** la aplicación compilada con otro catálogo (`src/content/capitulos.ts` sustituido al compilar por `e2e/banco/capitulos.ts`), servida en `/banco/` solo por el servidor de pruebas; un caso con título largo, definición extensa y valores de anchura dispar. Sin CSS ni ramas propias.

## 7. Ajustes tras la revisión del contrato (prevalecen sobre lo anterior)

Catorce hallazgos de un revisor independiente, C1–C14. Aceptados todos; C2 y C14, con el alcance que se indica.

- **C1.** En fase `pregunta`, en cualquier modo, el diagrama no rotula «mismo objeto» ni «copia de A», y el historial lista solo la sentencia (`L2 · prueba = cupos`), sin `accion` ni cambio.
- **C2.** `transferencia` pasa a la **variante** y solo usa lo ya visto en ella: texto → `paginas = "12"`, `print(paginas * 2)` (`1212`); entero e invalido → qué expresión da 24 (`int(paginas) * 2`); ultimo → qué imprime `respuestas[-1]` en una lista de cinco; fuera → mayor índice válido con cinco elementos; vacia → qué lista permite leer el índice -1 sin error; primero → qué imprime `respuestas[0]`; alias → sensor con asignación directa (`[0, 21, 19]`); copia → sensor con `copy()` (`[18, 21, 19]`); alias-fuera y copia-fuera → qué ocurre con `lecturas[2] = 0` en tres elementos. En el panel, junto a la explicación, cuando la comparación está disponible: «Al comparar verás el resultado de los dos programas.»
- **C3.** Autoevaluación pendiente: `principalDe` da `comprobar` si hay opción, con cualquier cursor; sin opción, `avanzar` si cursor < p* y `comprobar` con `falta` en p*.
- **C4.** Pasar a Presentación conserva resolución, opción y pistas sin mostrarlas. Al entrar en `exploracion`, solo `pendiente` con cursor > p* se convierte en `vista`. `volver-a-estudiar` restaura el origen tal cual.
- **C5.** `origen` se normaliza al crearlo (pendiente con cursor > p* → `vista`). Validación: `comprobada` exige opción válida; `vista` y sin opción van juntas; si solo falla `origen`, se descarta solo `origen`.
- **C6.** `pistas: number` en `Sesion` (0…total), acción `pedir-pista` (solo pendiente con compuerta), a cero en `reintentar`, `variante` y entrada en evaluación; se guarda y forma parte de `origen`.
- **C7.** `siguiente` es una cadena que recorre todas y termina: texto → entero «Probar con int()» → invalido «Probar con "7x"» → null; ultimo → fuera «Probar con el índice 3» → vacia «Probar con la lista vacía» → primero «Probar con tres paradas y el índice 0» → null; alias → alias-fuera «Probar con el índice 3» → copia «Probar con copy() y el índice 1» → copia-fuera «Probar con copy() y el índice 3» → null. Con `null`, `Principal` es `{ tipo: 'otro-caso' }`: «Elegir otro caso», que va al índice; en ese estado el panel no repite el enlace.
- **C8.** En `cierre`, si «Idea clave» no se ve entera sobre la barra, la principal dice «Ver la idea clave» y lleva allí el foco. Si se ve, la acción de `siguiente`. Vista una vez en ese cierre, no se vuelve a ofrecer aunque la página se desplace.
- **C9.** En una columna, el bloque de código reserva el par de líneas más alto del programa. Excepción declarada: en una columna el diagrama puede subir del paso 0 al 1, cuando se recogen situación y datos y aún no hay celdas.
- **C10.** `→`, `Reproducir` y el deslizador no pasan de p* **cuando el cursor ya está en p*** y la predicción está pendiente; antes avanzan. En p* pendiente, «Reproducir» lleva `aria-disabled`.
- **C11.** En dos columnas, situación, datos y términos comparten una franja compacta sobre o junto a la pregunta (texto de 14–16 px). Obligatorio a 1280×720 y 1024×768: pregunta, línea y las cuatro opciones enteras sobre la barra, en las 11 variantes. «Pedir una pista» y «Ver explicación» pueden quedar debajo.
- **C12.** Términos de cada capítulo: también `ValueError` (tipos) o `IndexError` (indices y referencias), con definición neutral («Aviso con el que Python detiene el programa cuando…»), idéntica en todas las variantes.
- **C13.** «Ir a las opciones» y «Ver la idea clave» son un tipo propio para la guarda del doble clic. «Ver qué cambió» es secundario, ocupa el sitio del contador, no aparece en fase `pregunta` ni `inicio`, y desaparece al verse el dato o cambiar de paso.
- **C14.** Hay una sola entrada guardada por capítulo: se promete continuidad al recargar y al salir y volver al mismo ejercicio. Tras abrir otra versión, volver a la primera la empieza limpia, sin trasladar nada.
- La comparación acota el cursor a cada traza por separado.

## 8. Ajustes tras ver la primera integración (prevalecen sobre lo anterior)

- **D1. Términos.** En una columna, «¿Qué significa?» es un único botón con `aria-expanded` que muestra u oculta los botones de término. En dos columnas, los términos siguen a la vista.
- **D2. Desplazamiento al resolver.** Se desplaza lo mínimo para que se vean «Elegiste» y «Respuesta». Si ya se ven, la página no se mueve. «Volver a intentar» y «Ver más» pueden quedar debajo.
- **D3. Lenguaje.** Se escribe «línea 3», nunca «L3», en todo lo que ve o escucha la persona. «Volver a L2» pasa a «Volver a la línea 2». El anuncio también.
- **D4. Vistas.** En Opciones, cada vista lleva una frase que dice para qué sirve.
- **D5. Autoevaluación.** Abre en p*, con la pregunta delante (§ sesión). Retroceder permite repasar.
- **D6. Contadores.** Están en «Ver detalles», plegado. Las garantías de valores reales y sincronía se miden con los detalles abiertos.

## 9. Ajustes tras las tres revisiones de la candidata 1 (prevalecen sobre §8)

- **E1.** La acción principal cambia de ejercicio solo si ya se ofrecía al empezar el gesto y llevaba al menos 700 ms en pantalla. En cualquier otra acción, si el rótulo cambió entre apoyar y soltar, el clic no actúa. Una tanda de pulsaciones seguidas (menos de 500 ms entre toques; con ratón, el plazo de doble clic del sistema) solo repite la clase de acción con la que empezó. El teclado no forma tandas: cada Intro es una decisión.
- **E2.** «Ver qué cambió» cuenta cada dato por separado: lleva al primero que no se ha visto y desaparece cuando se han visto todos, aunque no quepan juntos.
- **E3.** El rótulo de la predicción dice cuántas opciones hay.
- **E4.** Resuelta la pregunta, el panel de respuesta explica también qué hizo la línea ya ejecutada. Antes de responder no se muestra.
- **E5.** La pregunta es idéntica en las variantes que solo difieren en el desenlace. La tarjeta del índice no empareja el dato de la previa con su respuesta. Sustituye los retos de `invalido` y `copia-fuera` de C2, que repetían el anterior.
- **E6.** La comparación admite solo variantes que difieren entre asignar y `copy()`; cada traza se acota por separado.
- **E7.** `copy()` se define como «una lista nueva con los mismos elementos»: explica el término a costa de anticipar que habrá dos listas, que el diagrama ya muestra en la pausa. No anticipa si `cupos` cambia.
