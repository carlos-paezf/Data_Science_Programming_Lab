# Sistema de diseño

Reglas vigentes de la interfaz. El porqué y el detalle de estados están en [docs/diseno-1.2.md](docs/diseno-1.2.md) y, para ciclos, decisiones, diccionarios y funciones,
en [docs/diseno-2.md](docs/diseno-2.md) (su §9 prevalece). Si algo difiere, corrige ambos.

Cada pantalla debe responder tres preguntas: **¿Qué estoy intentando comprender? ¿Qué cambió al ejecutar esta instrucción? ¿Qué puedo intentar ahora?**

## Jerarquía

Orden único en DOM, lectura y móvil:

| Zona | Responde a | Componente |
|---|---|---|
| Cabecera: volver, título, variante, Ayuda, Opciones | Dónde estoy | `Cabecera` |
| Pregunta vigente, situación, datos, términos | Qué intento comprender | `ZonaPregunta`, `Terminos` |
| Programa, con la línea ejecutada | Qué se ejecutó | `Codigo` |
| Memoria, salida y notas | Qué cambió | `Escenario`, `Lista`, `Notas` |
| Panel según la fase | Por qué, y qué intento | `PanelFase`, `PanelPregunta`, `PanelRespuesta`, `PanelCierre`, `Reto` |
| Detalles, plegado | Para profundizar | `Detalles` |
| Barra | Qué puedo hacer ahora | `Barra` |

- La pregunta aparece una sola vez.
- Hay **una** acción principal por estado, siempre en la barra. Lo demás es botón secundario o enlace. Ningún estado termina en un botón inactivo.
- El color nunca es la única señal: lo acompaña un rótulo («nuevo», «lee», «cambió 1 → 0»).

## Estados de estudio

Los decide `faseDe` y la acción principal, `principalDe` (`src/domain/estudio.ts`). La interfaz no deduce estados por su cuenta.

| Fase | Panel | Acción principal |
|---|---|---|
| `inicio` | Qué vas a lograr y qué observar | Ejecutar línea 1 |
| `avance` | Qué ocurrió y por qué | Ejecutar línea N, o «Volver a la línea N» al recibir un valor |
| `pregunta` | Opciones, pista, «Ver explicación» | Comprobar mi respuesta (o «Ir a las opciones» si no se ven). En Presentación, Ejecutar línea N |
| `respuesta` | Elección, causa, qué hizo la línea ya ejecutada, qué observar, volver a intentar | Ejecutar línea N |
| `cierre` | Idea clave, reto, volver a intentar, otro caso | La variante siguiente, o «Elegir otro caso» (o «Ver la idea clave» si no se ve) |

Antes de responder, nada de lo visible, del nombre accesible ni del DOM anticipa el resultado.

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
  Proyectado en ventana baja, el código y el diagrama se reparten 11:9 y el reto comparte renglón con la expresión, para
  que el cierre quepa sin desplazar.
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

## Variables

En `:root` de `src/ui/estilos.css`. Usa la variable, no el valor.

| Función | Variable | Valor |
|---|---|---|
| Fondo, superficie, hueco | `--fondo`, `--superficie`, `--hundido` | `#080c12`, `#111925`, `#03060a` |
| Texto, texto secundario | `--texto`, `--secundario` | `#f5f7fa`, `#b6c4d4` |
| Borde, línea suave | `--borde`, `--linea-suave` | `#5f738c`, `#243246` |
| Acción y lectura | `--accion`, `--lectura` | `#4fd8ee` |
| Nuevo, cambiado, acierto | `--cambio` | `#62dc98` |
| Predicción y aviso | `--aviso` | `#ffc456` |
| Excepción | `--fallo` | `#ff8589` |
| Espacio | `--e1`…`--e7` | 4, 8, 12, 16, 24, 32, 48 px, escalados con `--u` |
| Margen de página | `--margen` | 12 a 24 px |
| Letra | `--texto-pregunta`, `--texto-cuerpo`, `--texto-codigo`, `--texto-auxiliar` | 20, 16, 17, 14 px en 1280×720; mínimos 18, 14, 14, 12 |
| Zona táctil | `--toque` | 44 px o más |
| Radio | `--radio` | 8 px |

El contenedor fija la separación con `gap`; los hijos no llevan márgenes externos. Texto normal con contraste de 4,5:1 o más.
Tamaño de texto (85 a 140 %): `--k` multiplica toda la letra, también la del diagrama.

## Reorganización

El caso es un contenedor (`caso`) y se mide en `em` de su propia letra: ampliar el texto reorganiza igual que estrechar la ventana.

| Ancho | Composición |
|---|---|
| 56em o más | Dos columnas, 5/12 y 7/12: programa y panel, memoria |
| Menos de 56em | Una columna. En la barra solo quedan fijos Retroceder, la acción principal y el contador |
| Menos de 40em | Programa recogido a la línea ejecutada y la siguiente de la traza, con «Ver las N líneas» |
| Menos de 26em | Retroceder solo con icono |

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

Vale para las formas `diccionario`, `ciclo` y `funcion`, cuyo diagrama no cabe junto a la pregunta y el código; las de
DSP-1 siguen con el diagrama completo sin desplazar.

1. Al llegar, sin desplazar: pregunta, línea activa, acción y comienzo del diagrama.
2. El diagrama entero cabe entre lo fijo de arriba y la barra con un solo desplazamiento (390×844, 100 %).
3. Tras un paso dado por la persona (botón, tecla o deslizador) hay como mucho un desplazamiento, el mínimo y ninguno si
   el grupo ya se ve. No mueve el foco, respeta el movimiento reducido y sale de las marcas del diagrama, sin mirar el caso.

Orden de prioridad del grupo:

- **Paso corriente:** las marcas (si no caben juntas, la más alta) y, si el conjunto cabe, la línea activa.
- **Llegada a la pausa pendiente:** la pregunta y la línea activa y, si el conjunto cabe, las marcas. A 390×844 y 100 %
  debe caber en los seis casos; a 320 px puede no caber.

El cálculo está en `src/ui/desplazamiento.ts` y lo aplica `VistaCaso`. `src/ui/useAlaVista.ts` sirve a «Ver qué cambió»
y a las comprobaciones de si algo está a la vista.

## Foco y entrada

- Foco visible en todo control. Ningún elemento enfocado queda bajo la barra.
- Resolver lleva el foco a la explicación; reintentar, cambiar de variante o de vista, a la pregunta; cerrar un diálogo, al botón que lo abrió.
- En dos columnas, y en los programas sin bloques ni diccionario, la página no se desplaza sola al ejecutar una línea. Si
  el cambio no se ve, la barra ofrece «Ver qué cambió».
- Una tanda de pulsaciones seguidas sobre la acción principal solo repite la acción con la que empezó: no encadena comprobar con ejecutar, no cruza la
  predicción ni cambia de ejercicio. Para otra acción hay que parar: medio segundo con el dedo,
  el plazo de doble clic del sistema con el ratón (`VistaCaso`, `src/ui/doble.ts`). Con teclado, cada Intro cuenta como una decisión; solo se ignora la tecla mantenida. Cambiar de ejercicio exige además
  que la acción lleve 700 ms ofrecida.
- Todo funciona con teclado, con toque y con movimiento reducido.

## Decisión, componente, prueba y ejemplo

| Decisión | Componente | Prueba | Ejemplo |
|---|---|---|---|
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
| Expresión compacta | `Expresion` | `e2e/dsp2.spec.ts` | `coordenadas` |
| Comparación por momentos | `Comparador`, `TablaComparacion`, `src/domain/alineacion.ts` | `e2e/dsp2-comparacion.spec.ts`, `e2e/banco.spec.ts` | `demoras`, > y >= |

## Añadir un patrón

Primero, busca un componente de la tabla. Si ninguno sirve: escribe aquí el motivo, usa las variables, no añadas CSS por capítulo y añade una prueba que recorra el catálogo y el banco.
