# Diseño · DSP-1.1

Cambios sobre `docs/diseno.md`, que sigue vigente en lo que aquí no se sustituye. Referencia de partida: `7effb3a`.
Sin repetir el motor: la semántica de las 11 variantes, sus trazas y sus salidas no cambian.

> Vigencia: `diseno-1.2.md` sustituye lo que indican sus filas T1 a T10. Este documento se conserva como contrato de DSP-1.1.

## 1. Requisitos sustituidos

| N.º | Antes (`diseno.md`) | Ahora | Motivo |
|---|---|---|---|
| S1 | Enlace de evaluación sin variante | `#/caso/<id>?modo=evaluacion&v=NN` | El destinatario abría otro programa |
| S2 | Una pregunta orientadora por capítulo, con «777» | Invitación (índice), consigna (variante) y pregunta (pausa) | La pregunta no coincidía con el programa y adelantaba la respuesta |
| S3 | Evaluación como tercera radio de «Modo» | Botón «Iniciar evaluación» | Las flechas entraban en evaluación sin querer |
| S4 | «Paso 2 de 3», deslizador hasta el total de la traza | Líneas del programa: «Línea 2 de 4» | El total delataba el fallo |
| S5 | «Ampliar», «Glosario», velocidad y pausa siempre visibles | «Guía de repaso» y «Opciones» | Jerarquía |
| S6 | Franja con cuatro apartados | Una frase causal; los cuatro apartados pasan a la guía | Atención en el cambio |
| S7 | «Avanzar» secundario, «Reproducir» principal | «Ejecutar línea N» es la acción principal | Ritmo manual |
| S8 | A 390 px: diagrama, código, explicación | Consigna, código, diagrama, explicación | Consigna, línea, dato y acción a la vez |
| S9 | `tic` cada 1800 ms / velocidad | (transición + lectura) / velocidad | Dar tiempo de lectura |
| S10 | Una revelación guardada se restaura con URL sin versión | Solo si es la versión pedida | No sustituir el ejercicio pedido |
| S11 | Revelada: comentario en las cuatro opciones | Elección, causa y comprobación; el resto en un desplegable | Lectura |

## 2. Contenido (`src/content`, `src/domain`; dsp-motor)

```ts
// Capitulo
invitacion: string;            // sustituye a `pregunta`; solo se usa en el índice
// Variante
version: string;               // '01'…; escrito a mano, estable, único en su capítulo, nunca calculado con el orden
etiquetaNeutra: string;        // `Versión ${Number(version)}`
consigna: string;              // pregunta inicial, generada desde `instrucciones`
ensayo?: { varianteId: string; texto: string };       // solo indices/fuera e indices/vacia
comparacion?: { con: string; texto: string };         // solo referencias/alias y referencias/copia
// Prediccion
comprobacion: string;          // cómo comprobar la respuesta en el simulador
// Narracion
frase: string;                 // una sola frase causal de la línea ejecutada
// Detalle 'convertir-multiplicar'
invalido: { desde: number; hasta: number } | null;    // tramo del texto que impide convertir; calculado
```

Versiones (intercaladas: el número no predice el fallo): tipos texto 01, invalido 02, entero 03; indices ultimo 01, vacia 02, fuera 03, primero 04;
referencias alias-fuera 01, copia 02, alias 03, copia-fuera 04. En evaluación el selector se ordena por versión; la predeterminada no cambia.

**Etiquetas** (describen el código, no el resultado): tipos «Texto "7"», «int() con "7"», «int() con "7x"»; indices «Índice -1», «Índice 0»,
«Índice 3», «Lista vacía, índice -1»; referencias «Asignación directa, índice 1», «Copia con copy(), índice 1», «Asignación directa, índice 3», «Copia con copy(), índice 3».
`proposito` y `ayudaDocente` tampoco dicen el resultado: la ayuda se abre con la pantalla compartida.

| Caso | Consigna (con los datos del programa) | Pregunta en la pausa |
|---|---|---|
| tipos/texto | ¿Qué hace el asterisco cuando unidades vale "7"? | ¿Qué sucede al aplicar * 3 a "7"? Indica el tipo y el valor, si los hay. |
| tipos/entero, invalido | ¿Qué sucede al aplicar int() a "7" (o "7x") antes de multiplicar? | ¿Qué sucede al aplicar int() antes de multiplicar? |
| indices | ¿Qué ocurre al consultar paradas[N] en esta lista? (vacía: «en una lista sin elementos») | Con i = N, ¿qué celda leerá L3, si lee alguna? Explica cómo lo sabes. |
| referencias, índice 1 | prueba recibe cupos (o cupos.copy()). ¿Qué pasará con cupos al ejecutar prueba[1] = 0? | Si ejecutamos la línea 3, ¿cambiará cupos? Explica qué objeto alcanza la escritura. |
| referencias, índice 3 | Igual, con prueba[3] = 0 | Si ejecutamos la línea 3, ¿cambiará cupos? Explica qué objeto y qué posición busca la escritura. |

Invitaciones: tipos «¿Qué hace el asterisco cuando el dato llega como texto?»; indices «¿Qué parada selecciona el índice -1?»;
referencias «¿Modificar la prueba cambia los cupos originales?».

Pistas de índices: incluye literalmente «La primera posición tiene índice 0. Los índices negativos cuentan desde el final.» La narración distingue los
corchetes que crean una lista de los que consultan una posición. Ninguna consigna, pregunta, pista, etiqueta ni evidencia nombra una excepción ni un resultado.

**Opciones de referencias.** Responden a la pregunta. Las dos variantes de índice 1 comparten los mismos cuatro textos, y las dos de índice 3 otros cuatro, en distinto orden:

- Índice 1: «Sí, cupos quedará en [2, 0, 3]: los dos nombres llegan al objeto que cambia» · «No, cupos seguirá en [2, 1, 3]: la escritura llega a otro objeto» ·
  «No, cupos seguirá en [2, 1, 3]: la escritura solo afecta al nombre prueba» · «Ninguna lista cambia: L3 se detiene con IndexError».
- Índice 3: «Sí, cupos cambia en su último elemento» · «Sí, cupos recibe un 0 al final» · «No, L3 se detiene con IndexError y ninguna lista cambia» ·
  «No, Python ignora la escritura y sigue con L4».

**Opciones de índices.** `ultimo`, `primero` y `fuera` comparten las mismas cuatro: las tres celdas y «Ninguna: se detiene con IndexError». En `vacia` las cuatro empiezan igual: «Ninguna: se detiene con IndexError»,
«Ninguna: destino recibe una cadena vacía», «Ninguna: destino recibe None», «Ninguna: destino recibe el valor de i». `vacia` tiene su propia `evidenciaVisible`, sin hablar de celdas.
**Opciones de tipos.** Las mismas cuatro formas en las tres variantes: un `int`, un `str` repetido, un `str` con el producto y «Se detiene con ValueError».

### Sesión y comparación (`src/domain`)

- `lineasDe(sesion): number`: líneas del programa. `saltar` ya acota a la traza; ningún salto crea pasos tras una excepción.
- `comparacionDisponible(s): boolean`: variante con `comparacion`, modo distinto de evaluación, cursor ≥ 3, sin reproducir.
- `src/domain/comparacion.ts`: `crearComparacion(s)`, `reducirComparacion(c, a)` puros. `Comparacion = { izquierda: Traza; derecha: Traza; cursor: number }`; asignación siempre a la
  izquierda. Acciones `avanzar`, `retroceder`, `volver-a-l2`, `saltar`; cursor 0..4 común; empieza en el cursor de origen. No toca la sesión.

## 3. Rutas y persistencia (`src/app`; dsp-integracion)

- `construirEnlace`: evaluación `#/caso/<id>?modo=evaluacion&v=NN`; los demás modos, `variante` y `modo` como antes. Barra y «Copiar enlace» coinciden siempre.
- `analizarRuta`: `v` se admite en cualquier modo. Error recuperable si `v` está repetido, no existe en el capítulo («2» no equivale a «02»), o si llegan `v` y `variante` juntos.
  `variante` con evaluación (enlace antiguo) se admite y se normaliza a `v`. `Ruta` de caso añade `versionExplicita: boolean`; `nombraVariante` desaparece.
- `resolverVista`:

| Guardado en la pestaña | Llega | Resultado |
|---|---|---|
| nada | evaluación con versión | esa versión, bloqueada, sin selección |
| nada | evaluación sin versión | predeterminada, bloqueada |
| bloqueada X | evaluación de X | X bloqueada con su selección, sin aviso |
| bloqueada X | sin versión, u otro modo de X, o ruta no válida | X bloqueada, con aviso |
| bloqueada X | versión explícita Y, en cualquier modo | X bloqueada, con aviso de conflicto y enlace a la evaluación de Y |
| revelada X | evaluación de X (explícita, o sin versión si X es la predeterminada) | X revelada |
| revelada X | evaluación de otra versión | la pedida, bloqueada |
| revelada X | otro modo | ese modo; se olvida la revelación |

- `Vista` de caso añade `conflicto: { version: string; enlace: string } | null`; `VistaCaso` recibe `conflicto`. El enlace es `<a target="_blank" rel="noopener">`: la pestaña nueva no
  hereda `sessionStorage`. El conflicto desaparece al revelar o cambiar de versión.
- El conflicto sobrevive a una recarga: se guarda en `history.state`, no en la URL. El texto dice que se abrirá una **evaluación**, sea cual sea el modo pedido.
- Revelada X + ruta no válida: se muestra el error y se conserva lo guardado.
- Nada de la opción, el resultado, la explicación o el nombre descriptivo va en la URL de evaluación. Es un recurso didáctico, no un examen seguro.

## 4. Interfaz (`src/ui`; dsp-interfaz)

**Cabecera.** Volver al índice, título, Capítulo, Variante, «Modo» (radios Presentación y Exploración) y botón «Iniciar evaluación». En evaluación no se renderizan las radios ni el botón:
aparece «Evaluación formativa · Versión N» y, solo si está revelada, el botón «Salir de la evaluación» (pasa a Presentación y conserva el cursor). Iniciar lleva el foco a la pregunta; una tecla mantenida no lo activa.
**Herramientas.** Guía de repaso, Ayuda docente, Tamaño de texto, Copiar enlace, Opciones. Bloqueada: sin guía ni ayuda.
**Opciones** (diálogo): Velocidad, Pausar en la predicción (no en evaluación), Pantalla completa, atajos de teclado, «Acerca del simulador» (qué simula, que no ejecuta Python y que las pruebas
del proyecto contrastan los programas con CPython; sin cantidades). En el índice, «Acerca del simulador» es un `<details>` al pie.
**Guía de repaso** (diálogo): cuatro apartados del paso (no durante la pausa); regla, error frecuente y ejemplo solo con cursor > p* (antes, una línea dice que aparecen después de la predicción); glosario y, en Presentación, inspector, antes y después e historial.

**Índice.** Tres casos en un clic, cada uno con invitación y una vista previa pequeña sin resolver, tomada de la variante predeterminada: `"7"` `*` `3` `= ?`; tres paradas con posiciones 0, 1 y 2 y
`paradas[-1]`; `prueba = cupos` y `prueba[1] = 0`. El enlace se llama como el capítulo.

**Paso cero.** «Datos de entrada» separado de «En memoria» (vacía: no hay variables). La línea 1 se marca como la próxima, sin `aria-current`. Botón principal «Ejecutar línea 1».
**Índices negativos.** En los tres capítulos, el rótulo negativo de las celdas y su mención en `describirEstado` aparecen solo desde que se ejecuta una lectura o escritura por índice (cursor ≥ 3). Antes, solo posiciones
desde 0: con i = -1 bastaba emparejar rótulos. El espacio queda reservado para que nada se desplace.
**Cada paso.** Consigna oculta en la pausa y en toda la evaluación, bloqueada o revelada; allí la única pregunta destacada es la de la pausa. Después: línea activa, dato afectado, `narracion.frase` y siguiente gesto.
**Controles.** Reiniciar, Retroceder, principal «Ejecutar línea N» (N = próxima línea; desactivado y rotulado «Programa terminado», «Programa detenido» tras una excepción, o «Responde para continuar» en p* bloqueado), Reproducir/Pausar/Repetir. Contador «Línea N de M» y en 0 «Sin ejecutar · M líneas»;
`aria-valuetext` igual; máximo del deslizador = M. Bloqueada: «Línea N», máximo p*. El fallo solo se muestra al ejecutarlo.
**Revelada.** 1) «Elegiste: …» con acierto o no y su explicación; 2) respuesta y justificación; 3) «Cómo comprobarlo» y botón «Comprobar paso a paso»; 4) `<details>` «Ver las demás alternativas». Sin elección, se omite 1. «Nueva predicción» se conserva.
**Ensayo.** Tras el fallo en índices, botón con `ensayo.texto` que cambia de variante; no en evaluación.

**Movimiento.** Secuencia por línea en tres fases, solo con CSS y solo al avanzar un paso: operando → recorrido o transformación → cambio. El estilo base es el estado final; retroceder, saltar, reiniciar, cambiar de caso o
abrir un diálogo quita la clase y deja el estado final. Con «Ejecutar línea» pulsado rápido, la secuencia nueva sustituye a la anterior. `src/ui/ritmo.ts`: transición de 1200 ms y lectura de 1200 ms + 45 ms por carácter de la frase, ambas
divididas por la velocidad, con lectura nunca inferior a 1600 ms. Al pulsar Reproducir, el primer paso se ejecuta a los 300 ms.
Movimiento reducido: sin animaciones, mismos estados y textos.

| Caso | Tras la predicción |
|---|---|
| tipos | Tres fragmentos y la cadena formada; o primero el entero y después el producto. En "7x" se destaca la x: sin producto, asignación ni impresión |
| indices | i, comprobación del rango, `n + i` si es negativo y válido, celda. Si falla, la frontera, sin celdas reales |
| referencias | De prueba, por su flecha, al objeto que recibe la escritura; segunda celda con valor anterior y nuevo. Consola vacía hasta `print` |

**Geometría.** El rótulo de cada celda y la comprobación del índice ocupan filas propias del flujo, no posiciones absolutas que puedan cruzarse. `Escenario` mide solo su contenedor: sin `document.querySelector`. Dos instancias conviven.
A 1280×720 y 100 % la escena cabe sin desplazarse; con texto grande se permite desplazamiento vertical. A 390×844 y 100 % se ven juntos, sin desplazar, al abrir, en p* y tras la línea clave: consigna (o pregunta), línea relevante, dato y acción principal.
Por debajo de 700 px, los selectores, el modo, «Iniciar evaluación» y las herramientas se recogen tras un botón con `aria-expanded` «Variante, modo y ayuda». A 320×640 sin solapes ni desplazamiento horizontal (85–140 %).
No se bajan tolerancias de las pruebas ni se reduce el tamaño real del texto.

**Comparación** (`src/ui/Comparador.tsx`). Botón «Comparar con copy()» (en alias) o «Comparar con asignación» (en copia) si `comparacionDisponible`. Diálogo modal a pantalla casi completa:
un solo listado de cuatro líneas con una única `aria-current`, donde L2 muestra las dos versiones; dos regiones, «Asignación directa» y «Copia superficial», cada una con su `Escenario`, su salida, su descripción textual y su frase.
Controles: Volver a L2, Retroceder, Ejecutar línea N, «Cerrar comparación». Flechas ← → actúan sobre la comparación; Esc cierra. Con ella abierta, ningún atajo toca la sesión de origen, el listado de fondo no lleva `aria-current` y cualquier cambio de caso o de modo la cierra. Al cerrar, el foco vuelve al botón y variante, paso y URL de origen no han cambiado. En ancho estrecho se apilan.

## 5. Bloques, archivos, riesgos y fin

| Bloque | Archivos | Riesgo | Fin |
|---|---|---|---|
| A | `src/content/*`, `src/domain/*`, `VistaIndice`, `VistaCaso` | Pistas indirectas | Ningún texto previo a la respuesta distingue éxito de fallo, salvo el propio programa |
| B | `src/app/*`, `PanelPrediccion` | Debilitar el bloqueo | 11 enlaces en contexto limpio dan el mismo programa; tabla del apartado 3 probada |
| E | `Escenario`, `estilos.css` | Ajustar la prueba en vez del fallo | Las pruebas que fallan en `7effb3a` pasan sin tocar tolerancias |
| C | `src/ui/*` | Más controles, no menos | Geometría a 1280×720, 390×844 y 320×640; cada control funciona |
| D | `comparacion.ts`, `Comparador` | Contaminar la sesión | Tabla L2–L4 y retrocesos, en dibujo y texto |
| Flujo | `.github/workflows/pages.yml` | Bloquear por fuentes de Linux | Pasos ejecutados en local; ejecución real en GitHub, pendiente de un push |

Sin commit, push ni cambios remotos: los decide el docente.

## 6. Revisión del contrato

Quince hallazgos (H1–H15) de un revisor independiente antes de programar. Se aceptaron todos, con dos matices: H1, la pregunta de referencias con índice 1 y la de `int()` son textos fijados por el encargo, así que las demás se
acercan a su forma; H15, la frase literal sobre la primera posición se conserva y la lista vacía recibe evidencia propia.

## 7. Nombres accesibles nuevos

| Rol | Nombres |
|---|---|
| button | Ejecutar línea N, Programa terminado, Programa detenido, Responde para continuar, Iniciar evaluación, Salir de la evaluación, Guía de repaso, Opciones, Variante, modo y ayuda, Comparar con copy(), Comparar con asignación, Volver a L2, Cerrar comparación |
| link | Abrir la evaluación de la Versión N en otra pestaña |
| radiogroup «Modo» | Presentación, Exploración |
| region | Asignación directa, Copia superficial (en la comparación) |
| Desaparecen | Avanzar, Ampliar, Glosario como botón, radio Evaluación formativa |

**Precisiones.** El deslizador sigue llamándose «Paso» y los diálogos cierran con «Cerrar panel» (la comparación, con «Cerrar comparación»). `invalido.hasta` es exclusivo. Bloqueada en el paso 0, el contador dice «Sin ejecutar».
En «Iniciar evaluación» la primera pulsación entra; las repeticiones de una tecla mantenida (`event.repeat`) no hacen nada más. El aviso de pantalla completa no disponible se muestra dentro de «Opciones».
Texto de la guía antes de responder: «La regla, el ejemplo y el glosario aparecen después de la predicción.» (el glosario también contestaba la pregunta).
Con la barra inferior por encima de una quinta parte del alto (320×640 ampliado), solo quedan fijos la acción principal y el contador con el deslizador.

## 8. Cambios tras la primera revisión (candidata 1, `8f67938e41ed`)

- **S12.** Los enlaces de Presentación y Exploración también usan `v`: `#/caso/<id>?modo=presentacion&v=NN`. `variante=fuera` anunciaba el fallo en la barra. Los antiguos con `variante` se siguen admitiendo y se normalizan.
- Un parámetro desconocido en la dirección (`amp;v`, `V`, `version`) es un error recuperable: antes se ignoraba y abría otro programa.
- La repetición de una tecla mantenida y el segundo clic de un doble clic no cruzan la pausa de predicción (si está activa) ni actúan sobre un control distinto del que recibió el primero.
- Tras revelar, el foco va a la elección y su causa; sin elección, a la respuesta.
- La comprobación dice «índice», no `i`, cuando el programa no tiene una variable `i`.
- Secuencia de L3: en una escritura, el valor anterior sigue visible hasta que llega el nuevo; en una lectura, la celda se resalta solo después de la comprobación y de `n + i`.
- El diagrama tampoco se mueve entre pasos en móvil, ni en la comparación.
- Los textos finales de las opciones están en `src/content/capitulos.ts`: conservan el reparto del apartado 2, con longitudes comparables dentro de cada pregunta para que la forma no delate la correcta. Las de tipos responden por toda la línea 2.

## 9. Cambios tras las revisiones 2 a 5

- Los parámetros de rastreo `utm_*`, `fbclid` y `gclid` se ignoran y desaparecen de la barra; cualquier otro desconocido sigue siendo un error recuperable.
- Ninguna reserva de espacio, escala ni atributo previo a la ejecución depende del desenlace ni de la variante: se fijan por capítulo.
- La escala del diagrama depende de capítulo, modo, ventana, texto y fuente, nunca del paso en que se entra.
- «Salida» va justo bajo el diagrama y las comprobaciones debajo de ella; ni una ni otro se mueven entre pasos.
- Una flecha existente permanece dibujada; el recorrido se superpone. Una flecha nueva aparece después de su nombre.
- Durante la transición, cada contador muestra el valor real del paso anterior y cambia cuando aparece su elemento.
- El segundo clic de un doble clic iniciado en la pausa no ejecuta la línea siguiente.
- A 390×844 y 100 % prima ver juntos pregunta, línea, dato y acción; «Salida» puede quedar en parte bajo la barra.
