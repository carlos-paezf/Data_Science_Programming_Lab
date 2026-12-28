# Contratos de DSP-2 · Estructuras, decisiones y funciones

Base: `8518669`. Amplía `docs/diseno-1.2.md` y `DESIGN.md`; lo que no se dice aquí sigue igual. Los tipos están en `src/domain/tipos.ts` y `src/content/tipos.ts`.

## 1. Programa y traza

- **P1.** `Instruccion` es una unión declarativa. `para`, `si` y `definir` llevan `cuerpo`. No hay expresiones libres ni anidamiento de funciones.
- **P2.** `aplanar(programa)` devuelve cada instrucción una vez, en orden de fuente, con su `nivel`. `listado()` da una fila por línea: `{ id, numero, codigo, nivel }`. `codigo` no incluye la sangría; el texto Python completo es `'    '.repeat(nivel) + codigo`.
- **P3.** Cada paso es una visita a una línea. `operacion.ordinal` es 1, 2, 3… y `operacion.sentencia`, la línea real. `vuelta` es el número de vuelta dentro de un ciclo (la visita que agota el ciclo lleva `null`). `didactico: true` marca un paso que CPython no emite como línea.
- **P4.** El único paso didáctico es `recibir`: tras `return`, la línea de la llamada recibe el valor. Promedio: L1 L5 L6 L2 L4 **L6** L7 (o L3 en vez de L4). Sin él queda la secuencia de CPython.
- **P5.** Secuencias de demoras: `>` 1 2 3 4 5 3 4 3 4 3 4 5 3 6; `>=` 1 2 3 4 5 3 4 3 4 5 3 4 5 3 6; vacía 1 2 3 6.
- **P6.** `narracion.siguiente`, la acción principal y la ventana de código salen del paso siguiente de la traza, nunca de sumar uno. Tras una excepción no hay siguiente.
- **P7.** Lineal = programa sin `para`, `si` ni `definir`. Las trazas, textos y estados de los programas de DSP-1 no cambian.

## 2. Estado

- `listas` sigue igual (A, B). Se añaden `tuplas` (T1, T2… en orden de creación), `diccionarios` (D) y `marco` (ámbito local activo o `null`).
- Un diccionario guarda claves y la tupla a la que llega cada una. `punto = sedes["S"]` apunta a **la misma** tupla, no a una copia.
- `marco`: `{ funcion, nombres, devuelto }`. Al entrar, `devuelto: null` y `datos` apunta a la lista de `notas`. En `return` el marco sigue visible con `devuelto` puesto. En `recibir`, `marco: null` y nace `media`.
- `Escalar` añade `float` y `NoneType`. `formatear` escribe `4.0`, `0.0` y `None`. El tipo manda: no se deduce de `Number.isInteger`.
- `KeyError` guarda en `mensaje` lo que da `str(error)`: `'E'` con comillas. El índice de tupla falla con `tuple index out of range`.
- `leer-clave` fallida: existe `sedes`, no `punto`. `leer-posicion` fallida: existe `punto`, no `valor`.
- El resultado de una condición vive en `Detalle` (`resultado: boolean`), no en `Estado`.

## 3. Pausa

- `pausaTras: PuntoTraza` es `'L1'` o `{ linea: 'L3', visita: 3 }`. `visita` cuenta los pasos de esa línea en la traza, desde 1.
- La forma corta exige que esa línea se visite una sola vez. Un punto ausente o ambiguo lanza `ConfiguracionInvalida`. `pasoDe(traza, punto)` devuelve el ordinal.
- coordenadas `'L1'`; demoras 01 y 02 `{ L3, 3 }` (paso 8), 03 `'L2'`; promedio `{ L6, 1 }` (paso 3).

## 4. No anticipar

- **F1.** `recorridoVisible(sesion)` fija el máximo del deslizador. Con la predicción pendiente es el mayor número de pasos entre las variantes del capítulo. Ya resuelta es el total real, salvo si termina en excepción, que conserva el anterior. Para DSP-1 da siempre el número de líneas, como hoy.
- **F2.** Contador. Lineal: `Línea 2 de 4`. No lineal: `Paso 8 · línea 3`, y dentro de un ciclo `Paso 8 · línea 3 · vuelta 3`. Nunca dice el total de pasos.
- **F3.** `Principal.avanzar` lleva `linea` y `vuelve`. Rótulos: `Ejecutar línea N`, o `Volver a la línea N` en `recibir`.
- **F4.** Las reservas del diagrama son iguales en todas las variantes del capítulo. Ningún tamaño, hueco, atributo ni texto oculto distingue variantes antes de resolver, salvo los datos de entrada y el código, que ya son visibles.
- **F5.** En la pausa no se rotula la rama. La línea siguiente a la pausa sí se nombra: es la misma pase lo que pase.

## 5. Comparación

- Se declara en `Capitulo.comparaciones`. Cada una lleva `variantes` [izquierda, derecha], `rotulos`, `rotulosCodigo`, `nombre`, `filas`, `desde`, `retorno` y `textoRetorno`. `Variante.comparacion` (`con`, `texto`) sigue decidiendo el botón.
- Los pasos se alinean por **momento**: línea, vuelta y clase de evento. `crearComparacion` funde ambas trazas; en cada momento, el lado que no lo tiene se queda en su último paso anterior y queda marcado (`omite: true`).
- Demoras: tras el momento «L5, vuelta 3» se ven `[12]` y `[12, 10]`, ambas sin salida. Un retroceso lleva los dos lados al mismo momento.
- Disponible si `cursor >= pasoDe(desde)`, la predicción está resuelta, no se reproduce y el modo no es evaluación. referencias: `desde` L3, `retorno` L2, «Volver a la línea 2». Demoras: `desde` {L4, 3}, `retorno` {L3, 3}, «Volver a la tercera entrega».
- Cerrar recupera el foco y el paso de origen. La comparación de DSP-1 conserva sus momentos y textos.

## 6. Interfaz

- **I1.** Forma del diagrama según las operaciones del capítulo: a las tres actuales se añaden `diccionario`, `ciclo` y `funcion`. Nunca por `id`.
- **I2.** `diccionario`: cada entrada muestra clave y tupla con sus posiciones. L2 señala la entrada; L3, la posición dentro de la tupla elegida.
- **I3.** `ciclo`: las dos listas con cuatro celdas reservadas y una franja `Decision` con el registro leído, la condición y el elemento agregado. Son tres señales distintas, con rótulo.
- **I4.** `funcion`: «Fuera» y «Dentro de promedio()» a la vez, con flechas de `notas` y `datos` a la misma lista, y «Devuelto» al retornar.
- **I5.** Código recogido en teléfono: la línea activa y la siguiente según la traza, en orden de fuente. Si no son contiguas, un separador «⋯» visible y la siguiente rotulada «sigue». Ver todas las líneas conserva la sangría.
- **I6.** Al terminar o fallar no hay siguiente: se muestra la activa con la línea contigua, como hoy.
- **I7.** Términos: primero los de la línea en curso y la siguiente (`Termino.lineas`); los demás, tras «Más términos». `print()` se define en los seis casos.
- **I8.** Expresión compacta (`Variante.expresion`): tras resolver, cada tramo es un botón que dice qué selecciona.
- **I9.** «no existe» no toca el borde de su celda.

## 7. Contenido

Opciones: cuatro, una correcta, cada distractor con su explicación, posición correcta alternada, largo parecido. Orden fijo por variante, distinto entre variantes. Pistas: tres, neutrales.
Cadenas: coordenadas 01→04→02→05→03→otro caso (tras cada excepción sigue una consulta válida). Demoras 01→02→03→otro caso. Promedio 01→02→03→otro caso.

## 8. Fuentes independientes

CPython ejecuta cada programa **completo** con `sys.settrace`. Los tres casos de DSP-1, que son lineales, conservan su referencia línea a línea en el mismo espacio de nombres. La matriz de expectativas se escribe a mano desde el encargo. El motor no alimenta a ninguna de las dos.

## 9. Correcciones tras la revisión de contratos (prevalecen)

- **R1.** «Resuelta» es una sola función del dominio: en Presentación, `cursor > pausa`; en los demás modos, `resolucion !== 'pendiente'`. La comparación no la exige aparte: se valida que `desde` quede después de la pausa en ambas variantes.
- **R2.** Un momento es `(sentencia, vuelta, didactico)`. El cursor de la comparación es un índice de momento y abre en el que contiene el paso de origen. `desde` y `retorno` deben caer en el mismo momento en ambos lados y toda `Variante.comparacion` debe tener su `ComparacionDef`; si no, `ConfiguracionInvalida`.
- **R3.** Máximo del deslizador con la predicción pendiente: cota estructural, la mayor del capítulo. Es el número de pasos más el cuerpo de cada `si` que no se cumplió, si ese cuerpo no retorna. Demoras: 16 en las tres. Lineales: número de líneas.
- **R4.** Preguntas en la pausa, con la misma redacción en las variantes que comparten desenlace incierto. A: «¿Qué dato llegará a valor, o en qué línea se detendrá el programa?». B 01 y 02: «¿Qué ocurre con el 10 y cómo continúa el recorrido?»; 03: «Si no hay registros, ¿qué se ejecutará a continuación?». C: «¿Qué devolverá la función y por qué?». `esperado.en` comprueba una respuesta sobre un momento intermedio.
- **R5.** Los textos se redactan por clase de operación. `llamar`: «La línea 6 llamó a promedio() y espera su resultado». `recibir`: «La línea 6 recibió…». Cada anotación de línea debe ser cierta en todas sus visitas. El anuncio de lector de pantalla no dice «se ejecutó» en una llamada en curso.
- **R6.** `decisionEn(traza, paso)` devuelve `{ vuelta, nombre, valor, operador, umbral, resultado, agregado } | null`, solo con los pasos de la vuelta en curso. `tomar` empieza con `resultado` y `agregado` en `null` («sin evaluar»).
- **R7.** `describirEstado`, Inspector, Antes y después y Contadores cubren `marco`, tuplas y diccionarios, con claves por ámbito («datos, dentro de promedio()») y filas «ya no existe». `formatear` escribe la función como `función promedio(datos)`.
- **R8.** `validarPrograma` lanza `ConfiguracionInvalida` si: un ciclo agrega a la lista que recorre, hay ciclos anidados, un `return` queda fuera de una función, una función puede acabar sin `return`, una llamada precede a su definición o es recursiva, hay claves repetidas, ids que no son L1…Ln en orden, o números que no son enteros seguros. Los nombres se buscan primero en el marco y después fuera; se crean en el ámbito activo. Forma del diagrama, por precedencia: `funcion`, `ciclo`, `diccionario`, y las tres actuales.
- **R9.** Ningún texto calcula `cursor + 1`: PanelPregunta, PanelFase, Comparador y la barra usan `siguienteDe(traza, paso)`. El alto del código recogido se reserva con todos los pares de líneas del programa más el separador, igual en todas las variantes. Paso 0: L1 y L2.
- **R10.** La zona de términos reserva su alto entre pasos y mantiene visible el término abierto. En DSP-1 el único cambio de contenido es `print()`.
- **R11.** Tupla de un elemento: `(4,)`. `float` se escribe como `repr` de Python solo dentro de `1e-4 <= |x| < 1e16` o cero; fuera de ahí, `ConfiguracionInvalida`.
- **R12.** Solo cuentan los eventos `line`; el valor devuelto sale de `return` y el fallo, de `exception`. `recibir` se contrasta con el estado al llegar a L7.

**R13 · Una columna: lo que cambia se ve.** Los diagramas de diccionario, ciclo y función no caben enteros a 390×844 junto a la pregunta y el código, como sí cabían los de DSP-1. Para esas formas, la regla «diagrama completo sin desplazar» se sustituye por tres, y en DSP-1 sigue igual:

1. Al llegar, sin desplazar: pregunta, línea activa, acción y el comienzo del diagrama.
2. El diagrama completo cabe en la banda útil (entre lo fijo de arriba y la barra) con un solo desplazamiento, a 390×844 y 100 %.
3. Tras un paso dado por la persona (botón, tecla o deslizador), si algún elemento que el paso lee o cambia queda fuera de la banda útil, la página se desplaza lo mínimo para mostrarlo; si ya se ve, no se mueve. Conserva la línea activa a la vista cuando ambas caben. Respeta el movimiento reducido, no mueve el foco y sale de las marcas del diagrama, sin mirar el caso.

**R13.3, orden de prioridad.** El desplazamiento se calcula una sola vez por paso, sobre el estado final de la maqueta:

- *Paso corriente:* el grupo empieza con las marcas (si no caben juntas, la primera). Se añade la línea activa si el conjunto cabe en la banda útil.
- *Llegada a la pausa pendiente:* el grupo empieza con la pregunta y la línea activa, porque hay que leer la consigna antes de decidir. Se añaden las marcas si el conjunto cabe. A 390×844 y 100 % debe caber en los seis casos; a 320 px puede no caber, y las marcas se ven al bajar hacia las opciones.
- Si el grupo ya está dentro de la banda, la página no se mueve. Si no, se mueve lo mínimo. Nada más desplaza la página en un paso dado por la persona.
- *Precisiones.* «Lo mínimo» incluye un respiro de hasta 4 px entre el grupo y el borde, si sobra sitio. Son marcas los nombres, celdas, cajas, señales y excepciones que el paso lee o cambia; las flechas no cuentan, porque acompañan a un nombre que sí cuenta. Si en la pausa pregunta y línea no caben juntas (320 px al 140 %), manda la pregunta entera y la línea se alcanza bajando, antes de las opciones.

**R14 · Señales ciertas y programas admitidos** (tras la revisión de la candidata 1).

1. *«Lee» dice lo que Python lee en ese paso.* La celda de la lista recorrida se marca «lee» solo al tomarla (línea del `for`). El resto de la vuelta puede recordarse con otra marca, «en curso», que no es una lectura ni cuenta para R13. `append` lee la lista y el valor; una llamada lee la función y el argumento.
2. *Franja.* Muestra solo las señales que existen en el cuerpo del ciclo: sin condición no hay «Condición»; sin `append` no hay «Elemento agregado». Lo agregado cuenta cualquier `append` de la vuelta, dentro o fuera del `if`. Textos de lo agregado: «sin decidir» antes de evaluar; «todavía no» si se agregará y aún no se ejecutó; «ninguno en esta vuelta» solo si ya no puede ocurrir. El rótulo es «Condición».
3. *Lo admitido se dibuja entero; lo demás se rechaza.* `validarPrograma` lanza `ConfiguracionInvalida`, con el motivo en español, ante: diccionario junto a bloques; ciclo o lista creada dentro de una función; `si` fuera de ciclo y función; un nombre local igual a otro exterior. `validarCapitulo` la lanza si las variantes no tienen las mismas líneas (cantidad, ids y sangría) o la misma forma.
4. *Consigna sin pistas estadísticas.* Las variantes de un caso que comparten pregunta ofrecen el mismo número de opciones de error. Ningún cierre, reto o ampliación dice el resultado de otra variante.
5. *Glosario por caso.* Toda palabra técnica que muestren la interfaz, la narración o las definiciones de un caso se define en ese caso, accesible antes de la pausa.

**R15 · Un caso nuevo se publica solo con datos y tablas** (tras la revisión de la candidata 2).

1. Las pruebas compartidas deciden por la forma o las operaciones del programa, nunca por el id. Lo que se escribe a mano por caso son tablas, y la guía las nombra todas.
2. *Ensayo de publicación:* en una copia temporal se pasan al catálogo los casos del banco (ciclo con condición, ciclo que imprime, función y diccionario), siguiendo solo `docs/guia-caso.md`, y deben pasar tipos, `npm test`, `verify:python`, compilación y todas las pruebas de navegador. Si hay que tocar algo que no es dato ni tabla, el fallo es de la prueba o de la guía. Se repite cuando cambian las pruebas compartidas o la guía.
3. Un ciclo puede imprimir en cada vuelta: en la pausa ya puede haber salida, la que Python produjo hasta ahí y ninguna más.
4. Una sola llamada por programa; la segunda se rechaza con motivo.
5. *Precisión de R14.1:* en cada visita al `for`, «lee» sobre el nombre de la lista significa que se consulta esa lista. Python evalúa el nombre una vez y después avanza el iterador; como el programa no puede reasignar la lista, la simplificación no cambia ningún resultado.
6. En la comparación, el lado que no tiene un momento no repite su animación.

**R16 · Admitido significa ensayado** (tras la revisión de la candidata 3; sustituye la idea de «admitido = el motor sabe ejecutarlo»).

1. `validarPrograma` reconoce una lista **cerrada** de formas; toda otra combinación se rechaza con un motivo en español que nombra lo que sobra o falta. La lista vive en un solo lugar del dominio (`FORMAS`) y la guía la copia.

   | Forma | Programa |
   |---|---|
   | `conversion` | asignar un texto; convertir y multiplicar, o multiplicar; `print()` |
   | `lectura` | una lista; asignar un entero como índice; leer ese índice; `print()`, o convertir y multiplicar lo leído si es texto |
   | `dos-nombres` | una lista; compartir o copiar; escribir un índice en el segundo nombre; `print()` del primero |
   | `diccionario` | un diccionario de tuplas; leer clave; leer posición; `print()` |
   | `ciclo-filtro` | lista de enteros; lista vacía; `for` con un `if` que compara el dato y `append`; `print()` al final |
   | `ciclo-salida` | lista de datos; `for` que solo imprime la variable |
   | `funcion` | una función con `if not`, `return None` y `return` del promedio; lista de enteros; una llamada asignada; `print()` |

   Si un programa publicado o del banco no encaja en su fila, se corrige la fila con lo que ese programa hace; no se amplía con combinaciones sin ejemplar.
2. Cada forma tiene al menos un ejemplar en `e2e/banco/` además de los publicados, y una prueba falla si una forma no lo tiene. Entre los ejemplares hay un caso de tres variantes con las versiones intercaladas respecto al orden del arreglo, y cada excepción admitida (`KeyError`, `IndexError`, `ValueError`).
3. Una prueba genera combinaciones cortas de instrucciones: toda la que `validarPrograma` acepta corresponde a una forma de la lista, tiene vista previa no vacía, y coincide con CPython en salida, líneas y excepción.
4. Un paso «recibe» no oculta el nombre existente: el valor anterior se ve hasta que llega el nuevo.
5. Los tamaños también son los ensayados (`LIMITES`, junto a `FORMAS`). Un límite vale lo que supera la **suite completa**, no solo `banco.spec.ts`: el segundo ensayo de publicación, con ejemplares en los límites anteriores (textos de 48, nombres de 12, enteros de 4 cifras), dio 145 fallos de disposición. Se fija el mayor valor que pasa sin cambiar tolerancias; cada límite conserva un ejemplar que lo alcanza y una prueba falla si no lo tiene. Una lista tiene como máximo 3 elementos; solo `ciclo-filtro` admite 4, como `demoras`: con 4 celdas de texto las palabras se parten a 320 y 390 px, y con 4 datos el cierre de `funcion` no cabe proyectado con la fuente ancha. Ningún valor se parte dentro de su celda. Para subir un límite se añade antes el ejemplar. También se limita el **resultado** de la media y del producto (`LIMITES.resultado`), porque una media como 11 / 3 ocupa 18 caracteres con datos admitidos. En una tupla no se admiten posiciones negativas: ningún ejemplar las ensaya, y reservar a la izquierda la que falta descoloca la clave en todas las variantes; el `IndexError` se enseña con una posición de más, como en `coordenadas`.
6. El banco pasa las mismas comprobaciones de disposición, movimiento y redacción que un caso publicado (R13, R14, matriz, fugas, presentación y las reglas de `content.test.ts`), desde las mismas funciones. Así un ejemplar no puede pasar en el banco y fallar al publicarse. Ninguna comprobación común supone el orden de las versiones ni que un literal de un caso no aparezca en otro: esos datos se leen del caso o se limitan a sus tarjetas. Antes de congelar una candidata, todos los ejemplares del banco se publican en una copia temporal y pasan `npm test`, `verify:python` y `@critico`: lo que la guía permite variar está variado en algún ejemplar, y lo que no lo está se rechaza.
7. Versiones: `01`…`NN` sin huecos ni repeticiones, en cualquier orden respecto al arreglo. La predeterminada es siempre la primera del arreglo y el validador lo exige: ningún caso necesita otra cosa. Hay un ejemplar intercalado con bloque (ciclo o función) además del lineal.
8. Se rechaza con motivo lo que ningún ejemplar ensaya: un texto con comillas o barra invertida, y una comparación fuera de `dos-nombres` y `ciclo-filtro` o con un nombre que el programa no crea.
9. R14.5 se aplica a los seis casos: prevalece sobre R10 cuando a un caso de DSP-1 le falta la definición de una palabra que muestra. Solo se añaden definiciones; sus programas, preguntas, opciones y enlaces no cambian. La comprobación es exhaustiva, no una lista de palabras sospechosas: (a) cada símbolo, palabra reservada, función y método del código de una variante tiene término, y sale del propio programa; (b) cada palabra que se muestra está clasificada como común o técnica, y las técnicas tienen término. Una palabra sin clasificar hace fallar la prueba: quien añade un caso decide, no olvida.
10. «Qué observar» solo cita líneas que la traza de esa variante visita después de la pausa.

**R17 · Qué se promete a quien añade un caso** (tras la revisión de la candidata 9; precisa R15.2 y R16.6). En cuatro revisiones seguidas apareció una mezcla admitida que nadie había ensayado. Añadir reglas de una en una no lo cierra; se cierra así:

1. *La pausa es una lista cerrada.* Cada forma de `FORMAS` declara en qué puntos puede ir `pausaTras`, y son los que usa algún caso publicado o del banco. Los demás se rechazan con motivo: al recibir lo devuelto, tras un `return`, al agotarse el ciclo habiendo dado vueltas.
2. *Lo que se ve no es una pista.* Dos variantes hermanas pueden ocupar distinto donde su código o sus datos visibles son distintos (una lista de tres elementos y otra de uno). Las pruebas que comparan hermanas lo admiten solo en esas líneas y exigen que todo lo demás mida igual, descontando esa diferencia exacta. Sustituye a la excepción anterior, que solo contemplaba `[]`.
3. *Barrido de mezclas.* Un generador forma, para cada forma, casos de dos variantes que cruzan los extremos admitidos de cada dato (vacía, un elemento, el máximo; texto o número corto y largo; con error y sin él; cada punto de pausa). Lo que el validador acepta pasa en el navegador las mismas comprobaciones comunes que el banco. Se activa a petición, porque alarga mucho la suite, y se ejecuta cuando cambian `FORMAS`, `LIMITES`, las medidas o las pruebas comunes.
4. *La promesa.* La guía garantiza lo que cubren los ejemplares y el barrido. Un caso nuevo se ensaya primero en el banco, sin publicarlo; si ahí falla una comprobación común, la guía dice qué hacer: cambiar el dato, o ampliar la forma con su ejemplar, que ya es un cambio de diseño y no de contenido. Nunca se copia una pantalla ni se añade una rama por caso.
5. *Mensajes de Python.* El texto de una excepción (`IndexError: tuple index out of range`) se muestra tal como lo escribe Python, en inglés, y siempre junto a su explicación en español. Es la única excepción a R16.9 (b), y la prueba la nombra.
6. *Los textos se ajustan acortándolos.* Cada texto libre tiene un tope por forma: el más largo ya ensayado en ella. Es un freno, no una garantía de conjunto: los máximos no se suman, y el validador no mide renglones. Que un texto cabe a 320 y 390 px lo dice el ensayo en el banco, y el remedio es siempre un dato: acortarlo, en el orden que da la guía. El barrido lleva al extremo los datos del programa y, en los textos, un campo cada vez.
