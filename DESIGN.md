# Sistema de diseño

Reglas vigentes de la interfaz. El porqué y el detalle de estados están en [docs/diseno-1.2.md](docs/diseno-1.2.md) y, para ciclos, decisiones, diccionarios y funciones,
en [docs/diseno-2.md](docs/diseno-2.md) (su §9 prevalece). Para Presentación prevalece [docs/diseno-2.1.md](docs/diseno-2.1.md)
y para el aspecto, [docs/diseno-2.2.md](docs/diseno-2.2.md). Los arreglos y las tablas, en [docs/diseno-3.md](docs/diseno-3.md). Si algo difiere, corrige ambos.

Cada pantalla debe responder tres preguntas: **¿Qué estoy intentando comprender? ¿Qué cambió al ejecutar esta instrucción? ¿Qué puedo intentar ahora?**

## Tres modos

| | Presentación (por defecto) | Estudiar | Autoevaluarme |
|---|---|---|---|
| Para | Seguir y entender el programa | Practicar con apoyo | Comprobar lo que sabes |
| Fases | `inicio`, `avance`, `cierre` | todas | todas; empieza en `pregunta` |
| Arriba | El objetivo de la variante | La consigna y después la pregunta | La pregunta |
| Cada paso | Qué ocurrió, por qué, «Memoria», «Salida» y «Sigue» | La frase del paso | Igual que Estudiar |
| Pregunta, opciones, pistas, reto | No se montan: ni ocultos, ni en reservas, ni en ayudas, ni en lo anunciado | Sí | Sí |
| Progreso | No guarda, no borra y no muestra | Se guarda | Se guarda |

La política está en `src/domain/sesion.ts` y `estudio.ts`; la interfaz no decide por su cuenta. Nada depende del identificador del caso.

## Jerarquía

Orden único en DOM, lectura y móvil:

| Zona | Responde a | Componente |
|---|---|---|
| Cabecera: volver, título, variante, Ayuda, Opciones | Dónde estoy | `Cabecera` |
| Objetivo o pregunta vigente, situación, datos, términos | Qué intento comprender | `ZonaPregunta`, `Terminos` |
| Programa, con la línea ejecutada | Qué se ejecutó | `Codigo` |
| Memoria, salida y notas | Qué cambió | `Escenario`, `Lista`, `Notas` |
| Panel según la fase | Por qué, y qué intento | `PanelFase`, `PanelPregunta`, `PanelRespuesta`, `PanelCierre`, `Reto` |
| Detalles, plegado | Para profundizar | `Detalles` |
| Barra | Qué puedo hacer ahora | `Barra` |

- La pregunta, o el objetivo en Presentación, aparece una sola vez.
- Hay **una** acción principal por estado, siempre en la barra. Lo demás es botón secundario o enlace. Ningún estado termina en un botón inactivo.
- El color nunca es la única señal: lo acompaña un rótulo («nuevo», «lee», «cambió 1 → 0»).

## Estados de estudio

Los decide `faseDe` y la acción principal, `principalDe` (`src/domain/estudio.ts`). La interfaz no deduce estados por su cuenta.

| Fase | Panel | Acción principal |
|---|---|---|
| `inicio` | Qué vas a lograr y qué observar. En Presentación, solo qué observar | Ejecutar línea 1 |
| `avance` | Qué ocurrió y por qué. En Presentación, también qué cambió o siguió igual en memoria y salida | Ejecutar línea N, o «Volver a la línea N» al recibir un valor |
| `pregunta` | Opciones, pista, «Ver explicación» | Comprobar mi respuesta (o «Ir a las opciones» si no se ven). No existe en Presentación |
| `respuesta` | Elección, causa, qué hizo la línea ya ejecutada, qué observar, volver a intentar | Ejecutar línea N |
| `cierre` | Idea clave, reto, volver a intentar, otro caso. En Presentación, la explicación, la idea clave y «Ver más», sin reto | La variante siguiente, o «Elegir otro caso» (o «Ver la idea clave» si no se ve) |

En Estudiar y Autoevaluarme, antes de responder, nada de lo visible, del nombre accesible ni del DOM anticipa el resultado. En Presentación, la explicación
nunca dice algo de un paso que aún no se ejecutó.

## Traza, ciclos y funciones

- **Paso no es línea.** Cada paso es una visita a una línea; una línea puede visitarse varias veces. La línea siguiente
  sale de la traza, nunca de sumar uno.
- **Vuelta y contador.** En programas lineales, «Línea 2 de 4». Con bloques, «Paso 8 · línea 3», y dentro de un ciclo
  «Paso 8 · línea 3 · vuelta 3». El contador no dice el total de pasos.
- **Deslizador.** Con la predicción pendiente su máximo es una cota igual para todas las variantes del capítulo; resuelta,
  el total real, salvo si termina en excepción.
- **Franja de decisión.** Muestra solo las señales que existen en el cuerpo del ciclo: «Registro leído» siempre,
  «Condición» si hay `if` y «Elemento agregado» si hay `append`. Fuera de una vuelta, el primero dice «aún sin empezar»,
  «ciclo terminado» o «ciclo terminado sin vueltas», y los otros, «—» (se lee «no aplica»). En la vuelta en curso:
  «dato · vuelta N»; la condición, «sin evaluar», «verdadero» o «falso»; lo agregado cuenta cualquier `append` de la
  vuelta: «sin decidir» antes de evaluar, «todavía no» si se agregará, «ninguno en esta vuelta» solo si ya no puede
  ocurrir, o «dato en lista».
- **«lee» y «en curso».** «lee» dice lo que Python lee en ese paso: la celda recorrida solo al tomarla; `append`, la lista
  y el valor; una llamada, la función y el argumento. El resto de la vuelta la celda dice «en curso», que no es una
  lectura ni cuenta para el desplazamiento.
- **Ámbitos.** Con funciones se ven a la vez «Fuera» y «Dentro de función()», y «Devuelto» al retornar.
- **Ventana de código.** Recogido, muestra la línea activa y la siguiente según la traza, en orden de fuente. Si las dos
  que se ven no son contiguas, las separa «⋯». La siguiente se rotula «sigue» cuando no es la de debajo (salto o regreso).
- **Términos.** Primero el abierto y los de la línea en curso y la siguiente; los demás, tras «Más términos». En dos
  columnas ocupan una sola fila: lo que no cabe queda tras ese botón. «Menos términos» vuelve a la fila.
- **Comparación por momentos.** Las dos variantes se alinean por línea, vuelta y clase de evento. El lado que no tiene un
  momento se queda donde estaba y se marca.
- **No anticipar en las reservas.** Los huecos se reservan igual en todas las variantes del capítulo. Antes de resolver,
  ningún tamaño, atributo ni texto oculto distingue variantes, salvo datos y código, que ya son visibles. En la pausa no
  se rotula la rama.

## Salida, inspector, diccionario y comparación

- **«Salida»** reserva desde el principio los renglones que el programa puede imprimir: cada `print()` cuenta uno, o uno
  por elemento de la lista que recorre su ciclo, y se toma el máximo entre las variantes. Sale del programa y sus datos,
  nunca del resultado (`renglonesDeSalida`, `src/ui/medidas.ts`).
- **Inspector** de ciclo, función y diccionario: los tipos van en español (lista, tupla, diccionario, función, entero,
  decimal, texto); un tipo simple conserva su nombre de Python si los términos del caso lo usan. Las formas de DSP-1 no
  cambian.
- **Diccionario:** en todas las ventanas, cada clave rotula el borde superior izquierdo de su tupla (o de la caja «no
  existe»), como «lista A» sobre su lista: se lee clave y después valor, y no ocupa un renglón propio.
  Proyectado en ventana baja, el código y el diagrama se reparten 11:9. En el cierre de Presentación, la frase y la razón van
  seguidas, igual que «Memoria» y «Salida», y «Ver más» comparte fila con la idea clave, para que quepa sin desplazar. La
  expresión compacta va debajo como lista, cada tramo junto a lo que selecciona y sin botones: al proyectar nadie pulsa. Para ganar sitio se compacta el panel, nunca el diagrama ni la letra.
  A dos columnas y 48em de alto o menos se aprietan además los renglones, la frase vigente gana ancho (3:2) y el aviso de excepción
  esperada queda solo para el lector de pantalla (`.sr-only`, desde el componente). El margen se mide también con una fuente ancha (DejaVu).
  El contador reserva en la barra el alto de su rótulo más largo; en una columna va en renglones apretados para no
  pasar del alto de toque.
- **Comparación:** el lado que omite un momento no repite la animación del paso anterior.
- **«¿Qué significa?»** puede quedar solo para lector de pantalla: en casos sin `lineas` y con 10 términos o menos, en
  dos columnas, cuando los botones caben en un renglón, pero no junto al rótulo.
- **Celda que no existe:** con índice negativo va a la izquierda de la lista (a la derecha si está vacía); si todos los
  ausentes del caso son negativos, la flecha entra por debajo. Si no hay ancho, la celda baja de fila.
- **Etiqueta de un escalar** en un renglón: el valor pasa bajo el nombre solo si no cabe en el ancho medido (`largo`).
- **Casos sin `lineas`:** con más de 10 términos se usa «Más términos»; el corte sale del contenido, porque una disposición
  no puede decidirse con una medida que ella misma cambia (provocó el error #185 de React).
- **Valores enteros en su celda:** la letra cede hasta 14 px antes que partir un valor; el tamaño está acotado (R16.5,
  `LIMITES`).

## Arreglos y tablas

Los programas con NumPy o pandas tienen un diagrama por operación (`Datos`). Lo elige `detalle.clase`, nunca el caso.

- **Sin flechas.** Es un patrón nuevo: una operación enlaza varias celdas a la vez y las flechas se cruzarían sobre los valores. En su lugar, cada resultado se
  alinea con sus celdas de origen, con el operador entre ambos («×2», «+», «=»), y el nombre rotula su objeto.
- **Todo enlace dibujado es la `procedencia` de la traza** (`data-de` en la celda, `data-grupo` en el grupo).
- **Lista y arreglo se distinguen por el rótulo:** «lista A» frente a «arreglo int64 (3,)».
- **Repetir:** una tanda por vuelta, cada una bajo la lista de origen. **Multiplicar:** el operador va en cada celda; por cero se ven los ceros.
- **Sumar:** el borde y el rótulo («columna 0», «fila 1») marcan cada grupo, y su resultado queda debajo o al lado. El cambio de forma se dice con palabras:
  «desaparece el eje 0, el de las 2 filas».
- **Seleccionar:** la máscara es una columna más de la tabla. La fila que no pasa dice «fuera» y se atenúa sin bajar de 4,5:1; la serie conserva las
  etiquetas y dice de qué fila viene cada una. Vacía, su marco dice «sin filas» con nombre y dtype.
- **Salida:** un `print()` puede ocupar varios renglones y se reservan desde el principio. La explicación cita lo impreso una sola vez, en «Salida».
- **Rótulos de un grupo:** quedan al menos a 4 px del canto; en teléfono «columna» va sobre su número.
- **En teléfono las celdas ceden, la letra no:** pasa de su ancho preferido al que piden sus valores a 14 px.
- **Lector de pantalla:** el dibujo está oculto para él y los mismos enlaces van en texto (`descripcion.ts`), sin mayúsculas visuales.

## Código partido

Una línea que no cabe continúa con sangría francesa (`--colgante`): 1,5 caracteres, siempre menos que un bloque. La llevan también
las copias invisibles que reservan el alto. Lo comprueba `e2e/dsp3.spec.ts`.

## Identidad visual

El índice y el simulador comparten variables y piezas (`src/ui/comunes.tsx`). Antes de dibujar algo nuevo, usa una de estas:

| Componente | Cuándo | Cuándo no |
|---|---|---|
| `CabeceraApp`, `Marca` | Franja superior de una vista completa | Títulos de panel o de diálogo |
| `Rotulo` | Encabezado de un tema o de un panel | Títulos de vista, de tarjeta o de diálogo, ni dentro de `Detalles` (V11) |
| `EncabezadoTema` | `Rotulo` de un grupo con su contador | Un panel del simulador: lleva solo `Rotulo` |
| `TarjetaCaso` | Un caso en el índice; toda ella es el enlace | Si necesitas otro control dentro |
| `Etiqueta` | Una o pocas palabras que no se pulsan: conceptos, contador | Botones o enlaces |
| `Etiqueta activa` | Lo vigente, junto a `aria-current` | Como adorno o para «próxima» y «sigue» |
| Panel (`.codigo`, `.escenario`, `.panel-fase`, `.panel`) | Bloque del simulador, con fondo, borde fino y radio de panel | Tarjetas del índice |

- **Cian** es lo activo, el foco y lo que se lee; **verde**, abrir y lo hecho; **ámbar**, predicción y aviso. No los uses para decorar.
- **Línea activa:** icono, borde y fondo cian, y el rótulo «activa» si la línea lleva nota. La próxima y la que sigue: trazo discontinuo y neutro.
- **Explicación:** el panel de fase lleva filete cian y su rótulo, en los tres modos.
- **Salida:** consola con su propia franja, siempre en su sitio dentro de Memoria.
- **Barra:** tres grupos (avanzar y contador, reproducir, recorrido). Va en el flujo, reserva su alto y no tapa contenido ni foco.
- **Ejemplo de la tarjeta:** una o dos líneas que salen de las instrucciones (`vistaPrevia.ts`), nunca el resultado. Con arreglos o tablas, cada una
  cabe en 36 caracteres (`ANCHO_PREVIA`): si no, se enseña algo más corto, no una letra menor.

## Variables

Colores y letra, en `:root` de `src/ui/estilos.css`; medidas, en `.dspl`. Usa la variable, no el valor.
El texto secundario, el caso más justo, da 6,0:1 o más sobre cualquier fondo de la tabla.

| Función | Variable | Valor |
|---|---|---|
| Fondo y huecos; panel; cabecera y pie | `--fondo`, `--superficie`, `--superficie-2` | `#080c12`, `#111925`, `#0c131d` |
| Puntero encima, pulsado | `--sobre`, `--pulsado` | `#192536`, `#223248` |
| Texto, texto secundario | `--texto`, `--secundario` | `#e2e8f0`, `#94a3b8` |
| Borde de control y de dato (3:1), de panel, línea suave | `--borde`, `--borde-panel`, `--linea-suave` | `#5b6b82`, `#273446`, `#1b2636` |
| Activo, foco, acción y lectura | `--accion`, `--accion-viva`, `--accion-tenue`, `--lectura` | `#67e8f9`, `#a5f3fc`, `#0d2633`, `--accion` |
| Abrir, nuevo, cambiado, acierto | `--cambio`, `--cambio-tenue` | `#4ade80`, `#0f2a1e` |
| Predicción y aviso | `--aviso` | `#fbbf24` |
| Excepción | `--fallo`, `--fallo-tenue` | `#fb7185`, `#2a1319` |
| Código: funciones, palabras clave | `--azul`, `--violeta` | `#60a5fa`, `#a78bfa` |
| Letra de texto, de código | `--sans`, `--mono` | Inter o Segoe UI; JetBrains Mono o Cascadia Code |
| Espacio | `--e1`…`--e7` | 4, 8, 12, 16, 24, 32, 48 px, escalados con `--u` |
| Margen de página | `--margen` | 12 a 24 px |
| Letra | `--texto-pregunta`, `--texto-cuerpo`, `--texto-codigo`, `--texto-auxiliar` | 20, 16, 17, 14 px en 1280×720; mínimos 18, 14, 14, 12 |
| Zona táctil | `--toque` | 44 px o más |
| Radio de control, de panel, de tarjeta | `--radio`, `--radio-panel`, `--radio-tarjeta` | 7, 8, 10 px |

El contenedor fija la separación con `gap`; los hijos no llevan márgenes externos. Texto normal con contraste de 4,5:1 o más.
Tamaño de texto (85 a 140 %): `--k` multiplica toda la letra, también la del diagrama.

## Reorganización

El caso es un contenedor (`caso`) y se mide en `em` de su propia letra: ampliar el texto reorganiza igual que estrechar la ventana.

| Ancho | Composición |
|---|---|
| 56em o más | Dos columnas, 5/12 y 7/12: programa y panel, memoria |
| Menos de 56em | Una columna. En la barra solo quedan fijos Retroceder, la acción principal y el contador. En Presentación también Reproducir/Pausar: la página se mueve al reproducir y debe seguir a mano |
| Menos de 40em | Programa recogido a la línea ejecutada y la siguiente de la traza, con «Ver las N líneas» |
| Menos de 26em | Retroceder, y en Presentación Reproducir, solo con icono |
| Menos de 19em | En Presentación, Reproducir se apila bajo Retroceder: la acción principal conserva su ancho y la barra no cambia de alto |

Escritorio (1280×720) y móvil (390×844):

```text
┌ Volver · Título ───── Variante Ayuda Opciones ┐   ┌ Volver     Ayuda Opciones ┐
│ Pregunta vigente          Situación y datos   │   │ Título · Variante         │
│ ¿Qué significa? [..][..]                      │   │ Pregunta vigente          │
│ ┌ Programa ──────┐ ┌ En memoria ────────────┐ │   │ [¿Qué significa?]         │
│ │ ▶ línea 2      │ │  cupos ──▶ [2][1][3]   │ │   │ Programa: 2 líneas        │
│ └────────────────┘ │  prueba ─┘             │ │   │ En memoria                │
│ ┌ Panel ─────────┐ │                        │ │   │ Salida                    │
│ │ según la fase  │ │  Salida · notas        │ │   │ Panel · Detalles          │
│ └────────────────┘ └────────────────────────┘ │   │ Reiniciar Reproducir Paso │
│ Retroceder [PRINCIPAL] Línea 2 de 4   …       │   │ ◀ [PRINCIPAL] Línea 2 de 4│
└───────────────────────────────────────────────┘   └───────────────────────────┘
```

Si falta espacio, por este orden: se plega lo auxiliar, se apila, se envuelve el texto y, al final, se desplaza la página en vertical.
Nunca se reduce la fuente, se corta contenido, se oculta un desborde ni se desplaza la página en horizontal.
Comprueba también con una fuente ancha (Verdana o DejaVu Sans, como en `e2e/geometria.spec.ts`).
El diagrama y la salida no cambian de sitio entre pasos (en una columna, desde la línea 1, cuando se recoge la situación): las medidas se reservan con los datos de todas las variantes (`src/ui/medidas.ts`).

## Una columna: lo que cambia se ve (R13)

Vale para las formas `diccionario`, `ciclo`, `funcion` y `datos`, cuyo diagrama no cabe junto a la pregunta y el código; las de
DSP-1 siguen con el diagrama completo sin desplazar.

1. Al llegar, sin desplazar: pregunta, línea activa, acción y comienzo del diagrama.
2. El diagrama entero cabe entre lo fijo de arriba y la barra con un solo desplazamiento (390×844, 100 %).
3. Tras un paso dado por la persona (botón, tecla o deslizador) hay como mucho un desplazamiento, el mínimo y ninguno si
   el grupo ya se ve. No mueve el foco, respeta el movimiento reducido y sale de las marcas del diagrama, sin mirar el caso.

Orden de prioridad del grupo:

- **Paso corriente:** las marcas (si no caben juntas, la más alta) y, si el conjunto cabe, la línea activa.
- **Llegada a la pausa pendiente:** la pregunta y la línea activa y, si el conjunto cabe, las marcas. A 390×844 y 100 %
  debe caber en los nueve casos; a 320 px puede no caber.

- **Presentación, en todas las formas y también al reproducir:** la explicación entera con las marcas; si no caben todas,
  entera con las que quepan; si la explicación no cabe, su comienzo con las marcas que quepan; después, si cabe, la línea
  activa. Con el texto ampliado vale también en dos columnas. A 1280×720 y 100 % no se mueve nada.
- **La reproducción no arrebata la página:** si mientras tanto la persona la desplaza (rueda, dedo, teclado) o abre algo del
  contenido, se deja de seguir; la reproducción continúa. Se vuelve a seguir al pulsar Reproducir, Ejecutar, Retroceder o el
  deslizador. Se reconoce por sus gestos, no por el evento `scroll`, que también produce el desplazamiento propio.
- **Colores forzados:** la pista y el botón del deslizador usan colores del sistema.
- **Anuncio del final:** primero «Programa terminado.» y después la explicación; una excepción ya lo dice en ella.

El cálculo está en `src/ui/desplazamiento.ts` y lo aplica `VistaCaso`. `src/ui/useAlaVista.ts` sirve a «Ver qué cambió»
y a las comprobaciones de si algo está a la vista.

## Foco y entrada

- Foco visible en todo control. Ningún elemento enfocado queda bajo la barra.
- Resolver lleva el foco a la explicación; reintentar, cambiar de variante o de vista, a la pregunta (en Presentación, al objetivo); cerrar un diálogo, al botón que lo abrió.
- En Estudiar y Autoevaluarme, en dos columnas y en los programas sin bloques ni diccionario, la página no se desplaza sola al ejecutar una línea. Si
  el cambio no se ve, la barra ofrece «Ver qué cambió».
- Una tanda de pulsaciones seguidas sobre la acción principal solo repite la acción con la que empezó: no encadena comprobar con ejecutar, no cruza la
  predicción ni cambia de ejercicio. Para otra acción hay que parar: medio segundo con el dedo,
  el plazo de doble clic del sistema con el ratón (`VistaCaso`, `src/ui/doble.ts`). Con teclado, cada Intro cuenta como una decisión; solo se ignora la tecla mantenida. Cambiar de ejercicio exige además
  que la acción lleve 700 ms ofrecida.
- Todo funciona con teclado, con toque y con movimiento reducido.

## Decisión, componente, prueba y ejemplo

| Decisión | Componente | Prueba | Ejemplo |
|---|---|---|---|
| Presentación sin preguntas y explicación por paso | `explicacion.ts`, `narracion.ts`, `PanelFase` | `e2e/dsp21.spec.ts` | Cualquier caso |
| Estados y acción principal | `src/domain/estudio.ts`, `Barra` | `tests/estudio.test.ts`, `e2e/estudio.spec.ts` | Cualquier caso |
| No anticipar la respuesta | `src/content/`, `Escenario`, `Detalles` | `tests/fugas-contenido.test.ts`, `e2e/fugas.spec.ts` | `indices`, las cuatro variantes |
| Reorganización y texto ampliado | `estilos.css` (`caso`) | `e2e/matriz.spec.ts`, `e2e/incidencias.spec.ts` | `referencias` a 390×844 y 140 % |
| Diagrama por datos | `medidas.ts`, `Escenario` | `e2e/banco.spec.ts` | `e2e/banco/` |
| Gestos sobre una acción que cambia | `VistaCaso`, `doble.ts` | `e2e/candidata1.spec.ts` | `indices`, índice -1 |
| Comparación | `Comparador`, `TablaComparacion` | `e2e/comparacion.spec.ts` | `referencias`, índice 1 |
| Caso nuevo sin código propio | `src/content/tipos.ts` | `e2e/banco.spec.ts`, `tests/contenido-r14.test.ts` | Los de `e2e/banco/`, uno al menos por forma |
| Programas que el diagrama no dibuja | `validarPrograma`, `validarCapitulo` | `tests/validacion.test.ts` | `src/domain/programa.ts` |
| Franja de decisión en un ciclo | `Decision` | `tests/decision.test.ts`, `e2e/dsp2.spec.ts`, `e2e/dsp2-vista.spec.ts` | `demoras`, `e2e/banco/ciclo.ts` |
| Señales «lee» y «en curso» | `Lista`, `Estructuras` | `e2e/dsp2-r14.spec.ts` | `demoras`, `promedio` |
| Ámbitos de una función | `Estructuras`, `Devuelto` (`Marco.tsx`) | `e2e/dsp2.spec.ts` | `promedio` |
| Diccionario, tuplas y sus flechas | `Diccionario`, `Estructuras`, `Escenario` | `e2e/dsp2.spec.ts`, `e2e/dsp2-vista.spec.ts` | `coordenadas` |
| Lo que cambia se ve en una columna | `VistaCaso`, `desplazamiento.ts` | `src/ui/desplazamiento.test.ts`, `e2e/dsp2-vista.spec.ts` | Los tres casos de DSP-2 |
| Ventana de código con «⋯» y «sigue» | `Codigo` | `e2e/dsp2-vista.spec.ts` | `demoras`, `promedio` |
| Términos priorizados y en una fila | `Terminos` | `e2e/dsp2-vista.spec.ts`, `e2e/fugas.spec.ts`, `e2e/ajustes.spec.ts` | `promedio` |
| Tarjeta enlazada, tema con contador | `TarjetaCaso`, `EncabezadoTema`, `vistaPrevia.ts` | `e2e/dsp22.spec.ts`, `src/ui/vistaPrevia.test.ts` | El índice y el del banco |
| Línea activa con rótulo | `Codigo`, `Etiqueta` | `e2e/dsp22.spec.ts` | Cualquier caso |
| La barra no tapa contenido ni foco | `Barra`, `estilos.css` | `e2e/dsp22.spec.ts` | Un caso por capítulo, 1280×720 y 390×844 |
| Arreglos y tablas sin flechas, enlaces por alineación | `Datos`, `medidasDatos.ts` | `e2e/dsp3.spec.ts`, `src/ui/vistaPrevia.test.ts` | `vector`, `ejes`, `seleccion`, `e2e/banco/arreglos.ts` |
| Expresión compacta | `Expresion` | `e2e/dsp2.spec.ts` | `coordenadas` |
| Comparación por momentos | `Comparador`, `TablaComparacion`, `src/domain/alineacion.ts` | `e2e/dsp2-comparacion.spec.ts`, `e2e/banco.spec.ts` | `demoras`, > y >= |

## Añadir un patrón

Primero, busca un componente de la tabla. Si ninguno sirve: escribe aquí el motivo, usa las variables, no añadas CSS por capítulo y añade una prueba que recorra el catálogo y el banco.
