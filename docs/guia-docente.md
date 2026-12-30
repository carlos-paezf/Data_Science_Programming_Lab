# Guía docente · DSP-3

No proyectes esta guía durante una práctica: contiene las respuestas.

## Tres modos

| Modo | Para qué | Cómo se abre |
|---|---|---|
| Presentación | Seguir el programa de principio a fin con la explicación de cada paso, sin preguntas. Es el predeterminado | Desde el índice, o un enlace sin modo |
| Estudiar | Trabajo autónomo: pregunta, pistas, explicación, reintento y reto | «Opciones» → «Estudiar», o un enlace |
| Autoevaluarme | Responder una versión concreta, a partir de su pregunta | «Opciones» → «Autoevaluarme», o un enlace |

El estudiante no necesita tu aprobación en ningún momento: puede responder, pedir pistas, ver la explicación, repetir o salir cuando quiera.
Presentar un caso no guarda, borra ni muestra el intento de nadie.

## Uso en clase

1. Abre un caso desde el índice: entra en Presentación, sin empezar.
2. Lee el objetivo y los datos de entrada.
3. Pulsa «Ejecutar línea 1» y sigue paso a paso, o «Reproducir». El botón siempre nombra la próxima línea.
4. Cada paso dice qué ocurrió, por qué y qué cambió o siguió igual. «Pausar» lo deja en pantalla el tiempo que haga falta.
5. «Retroceder» repite un paso con su explicación.
6. Cambia de programa con «Variante».
7. Para practicar, cada quien elige «Estudiar» o «Autoevaluarme» en «Opciones».

| Control | Para qué |
|---|---|
| Botón principal de la barra | El paso siguiente: ejecutar una línea, comprobar la respuesta o probar la variante siguiente |
| «Retroceder», «Reiniciar», deslizador | Repasar. En Estudiar y Autoevaluarme no pasan de una pregunta sin resolver |
| «Reproducir» / «Pausar» / «Repetir» | Avance automático. En Presentación llega al final; en los otros modos se detiene en la pregunta |
| «¿Qué significa?» | Definiciones que no anticipan la respuesta |
| «Ver detalles» | Inspector, antes y después, historial y contadores |
| «Ayuda» | Situación, objetivo y términos. Regla, error frecuente y ejemplo: siempre en Presentación; en los otros modos, tras responder |
| «Ayuda docente» | Propósito de la variante y sugerencias. Solo en Presentación |
| «Opciones» | Modo, tamaño de texto, velocidad, enlace, pantalla completa y atajos |

Teclado: `Espacio` reproduce o pausa, `→` ejecuta el paso siguiente, `←` retrocede, `R` reinicia, `F` alterna la pantalla
completa y `Esc` cierra. Si el foco está en un selector, el deslizador o una casilla, los atajos no actúan.
Los índices negativos de las celdas aparecen solo desde que se ejecuta la línea 3.

En las secciones que siguen, la consigna, la pausa y la pregunta son las de Estudiar y Autoevaluarme.

## Tipos de datos

Pausa después de la línea 1. Qué señalar: las comillas distinguen `"7"` de `7`.

| Variante | Consigna | Pregunta de la pausa | Respuesta |
|---|---|---|---|
| Texto "7" | ¿Qué hace el asterisco cuando unidades vale "7"? | ¿Qué sucede al aplicar * 3 a "7"? Indica el tipo y el valor, si los hay. | `str "777"`; imprime `777` |
| int() con "7" | ¿Qué sucede al aplicar int() a "7" antes de multiplicar? | ¿Qué sucede al aplicar int() antes de multiplicar? | `int 21`; imprime `21` |
| int() con "7x" | ¿Qué sucede al aplicar int() a "7x" antes de multiplicar? | ¿Qué sucede al aplicar int() antes de multiplicar? | `ValueError` en la línea 2; `resultado` no se crea y no se imprime |

**Error frecuente:** creer que una cadena de dígitos se convierte sola en número.

## Índices de una lista

Pausa después de la línea 2. La lista es `["Tunja", "Paipa", "Duitama"]`, salvo en la variante vacía.

| Variante | Consigna | Pregunta de la pausa | Respuesta |
|---|---|---|---|
| Índice -1 | ¿Qué ocurre al consultar paradas[-1] en esta lista? | Con i = -1, ¿qué celda leerá la línea 3, si lee alguna? | La celda de `"Duitama"` (3 + (-1) = 2); imprime `Duitama` |
| Índice 0 | ¿Qué ocurre al consultar paradas[0] en esta lista? | Con i = 0, ¿qué celda leerá la línea 3, si lee alguna? | La celda de `"Tunja"`; imprime `Tunja` |
| Índice 3 | ¿Qué ocurre al consultar paradas[3] en esta lista? | Con i = 3, ¿qué celda leerá la línea 3, si lee alguna? | Ninguna: `IndexError` en la línea 3 (válidos de -3 a 2) |
| Lista vacía, índice -1 | ¿Qué ocurre al consultar paradas[-1] en una lista sin elementos? | Con i = -1, ¿qué celda leerá la línea 3, si lee alguna? | Ninguna: `IndexError` en la línea 3 (no hay índice válido) |

**Error frecuente:** confundir la longitud `n` con el último índice (`n - 1` si la lista tiene elementos).

Al terminar cada variante, el botón principal ofrece la siguiente: índice -1, índice 3, lista vacía e índice 0.

## Referencias y copias de listas

Pausa después de la línea 2. Las cuatro variantes parten de `cupos = [2, 1, 3]`.

| Variante | Consigna | Pregunta de la pausa | Respuesta |
|---|---|---|---|
| Asignación directa, índice 1 | Con prueba = cupos, ¿cambia cupos al ejecutar prueba[1] = 0? | Si ejecutamos la línea 3, ¿cambiará cupos? Elige el resultado y su razón. | Sí: queda en `[2, 0, 3]`; una lista con dos nombres |
| Copia con copy(), índice 1 | Con prueba = cupos.copy(), ¿cambia cupos al ejecutar prueba[1] = 0? | Si ejecutamos la línea 3, ¿cambiará cupos? Elige el resultado y su razón. | No: sigue en `[2, 1, 3]`; la escritura llega a otra lista |
| Asignación directa, índice 3 | Con prueba = cupos, ¿cambia cupos al ejecutar prueba[3] = 0? | Si ejecutamos la línea 3, ¿cambiará cupos? Elige el resultado y su razón. | No: `IndexError` en la línea 3; ninguna lista cambia y la línea 4 no se ejecuta |
| Copia con copy(), índice 3 | Con prueba = cupos.copy(), ¿cambia cupos al ejecutar prueba[3] = 0? | Si ejecutamos la línea 3, ¿cambiará cupos? Elige el resultado y su razón. | No: `IndexError` en la línea 3; hay dos listas, ninguna cambia y la línea 4 no se ejecuta |

**Error frecuente:** creer que un nombre nuevo implica una lista nueva.

**Matices:** compartir puede ser intencional. `copy()` es superficial: crea otro contenedor, pero no copia los objetos
anidados.

## Sedes en un plano

Pausa después de la línea 1. Las consultas parten de `sedes = {"N": (4, 7), "S": (2, 9)}`.
Pregunta de la pausa: «¿Qué dato llegará a valor, o en qué línea se detendrá el programa?».

| Variante | Respuesta | Qué contrastar |
|---|---|---|
| Sede "S", posición 1 | `valor` recibe 9 | Primero la clave, después el índice |
| Sede "E", posición 1 | `KeyError` en la línea 2; no se crean `punto` ni `valor` | Frente a "S": falta la clave |
| Sede "N", posición 1 | `valor` recibe 7 | Cambia la clave, no el índice |
| Sede "S", posición 2 | `IndexError` en la línea 3; existe `punto`, no `valor` | Falta la posición, no la clave |
| Sede "S", posición 0 | `valor` recibe 2 | Cambia el índice, no la clave |

Para conversar: ¿qué señala la clave? ¿Qué señala el índice? ¿En qué línea falla cada versión con error y qué nombres quedan?

## Retrasos en minutos

`retrasos = [12, 8, 10, 15]`, salvo en «Sin registros».

| Variante | Pausa | Pregunta | Respuesta | Qué contrastar |
|---|---|---|---|---|
| Regla: más de 10 | Tercera vez en la línea 3 | ¿Qué ocurre con el 10 y cómo continúa el recorrido? | Se omite el 10 y se examina el 15; imprime `[12, 15]` | El límite queda fuera de `>` |
| Regla: 10 o más | Tercera vez en la línea 3 | La misma | Se agrega el 10; imprime `[12, 10, 15]` | `>=` incluye el límite |
| Sin registros | Línea 2 | Si no hay registros, ¿qué se ejecutará a continuación? | El ciclo no da vueltas; imprime `[]` | Ciclo sin vueltas frente a condición falsa |

Para conversar: ¿cuánto vale `minutos` en cada vuelta? ¿Cambia `retrasos`? ¿Una condición falsa termina el ciclo?

## Notas de un grupo

Pausa en la línea 6, al llamar la función. Pregunta: «¿Qué devolverá la función y por qué?».

| Variante | Respuesta | Qué contrastar |
|---|---|---|
| Tres notas, `[3, 4, 5]` | Devuelve `4.0` (línea 4) | `return` entrega el valor; `print()` lo muestra |
| Sin notas, `[]` | Devuelve `None` (línea 3) | No hay dato: no es cero |
| Una nota de cero, `[0]` | Devuelve `0.0` (línea 4) | La lista tiene un elemento, aunque valga 0 |

Para conversar: ¿a qué lista llega `datos`? ¿Qué nombres existen dentro y fuera de la función? ¿Qué pasa después de `return`?

## Longitudes por un número

Pausa después de la línea 3. `longitudes = [2, 4, 6]`. Pregunta: «¿Qué guardará resultado y por qué?».

| Variante | Respuesta | Qué contrastar |
|---|---|---|
| Lista por 2 | `[2, 4, 6, 2, 4, 6]`: seis elementos | `*` repite la lista. Se ven dos vueltas bajo el origen |
| Arreglo por 2 | `[ 4  8 12]`: tres valores | El mismo signo multiplica cada valor. Solo cambia la línea 3 |
| Arreglo por 0 | `[0 0 0]`: tres ceros | No queda vacío. Una lista por 0 sí |

**Error frecuente:** aplicar `*` a una lista para multiplicar sus números. En «Lista por 2», NumPy se carga pero no se usa: así las tres versiones
tienen las mismas líneas.

## Energía por filas y columnas

Pausa después de la línea 2. `energia` tiene forma (2, 3): `[[1, 3, 7], [2, 4, 8]]`. Pregunta: «¿Qué guardará suma y por qué?».

| Variante | Respuesta | Qué contrastar |
|---|---|---|
| Por eje 0 | `[ 3  7 15]`, forma (3,) | Desaparece el eje de las filas: queda una suma por columna |
| Por eje 1 | `[11 14]`, forma (2,) | Desaparece el eje de las columnas: queda una suma por fila |
| Sin axis | `25`, un número sin ejes | Las seis celdas forman un solo grupo |

**Error frecuente:** creer que `axis=0` suma cada fila porque el 0 es la primera fila.

## Becas por puntaje

Pausa después de la línea 4. Becas A, B y C con 78, 80 y 94. Pregunta: «¿Qué filas quedarán en elegidas y con qué índice?».

| Variante | Respuesta | Qué contrastar |
|---|---|---|
| Puntaje >= 80 | B y C, con índices 1 y 2 | El índice se conserva: no vuelve a empezar desde 0 |
| Puntaje > 80 | C, con el índice 2 | El 80 queda fuera con `>` |
| Puntaje >= 95 | Una serie vacía | No es un error: sigue siendo una serie, sin filas |

Para conversar: ¿qué guarda `mascara`? ¿Qué hace la línea 5 y qué hace la 6? ¿De dónde sale el 2 que acompaña a la C?

## Comparación

En las cuatro variantes de referencias, desde que se ejecuta la línea 3 y con la reproducción detenida, aparece «Comparar con copy()» o
«Comparar con asignación».

Se abre un cuadro con un solo listado (la línea 2 muestra las dos versiones) y dos escenas: «Asignación directa» y «Copia
superficial». Tiene «Volver a la línea 2», «Retroceder», «Ejecutar línea N» y «Cerrar comparación»; también sirven `←`, `→` y
`Esc`. Al cerrar, la variante y la línea en la que estabas no cambian. En el índice 3 se ve la última memoria válida: la línea 4 no se ejecuta.

En «Retrasos en minutos», las reglas `>` y `>=` se comparan desde la línea 4 de la tercera vuelta («Comparar con >=» o
«Comparar con >»). Los dos lados avanzan por la misma línea y vuelta; el que no ejecuta un momento se queda donde estaba.
«Volver a la tercera entrega» regresa al punto de la pregunta.

## Demostración de tres minutos

| Tiempo | Acción | Qué señalar |
|---|---|---|
| 0:00 | Abre «Referencias y copias de listas» («Asignación directa, índice 1») | Lee el objetivo |
| 0:20 | «Ejecutar línea 1» y «Ejecutar línea 2» | Dos flechas y una sola lista |
| 0:45 | Quédate en la línea 2 | La explicación: asignar no copia la lista. Sigue las dos flechas |
| 1:20 | «Ejecutar línea 3» | `cupos` cambió: la escritura llegó a la lista que comparten |
| 1:45 | «Comparar con copy()» y luego «Volver a la línea 2» | Una lista a la izquierda, dos a la derecha |
| 2:05 | «Ejecutar línea 3» | Cambia A a la izquierda y B a la derecha |
| 2:30 | «Ejecutar línea 4» | Izquierda imprime `[2, 0, 3]`; derecha, `[2, 1, 3]` |
| 2:50 | «Cerrar comparación» | Sigues en la línea 3 de la asignación directa |

## Transferencia

En Estudiar y Autoevaluarme, al terminar cada variante, «Reto: aplica la idea en otra situación» plantea otro programa con opciones y explicación. Sus respuestas se
contrastan con CPython y, donde se usan, con NumPy y pandas. Para conversar en clase: **¿qué imprimiría cada programa si la línea 3 fuera `prueba[0] = 9`?**

- **Asignación directa:** `[9, 1, 3]`. Los dos nombres llegan a la misma lista.
- **Copia con `copy()`:** `[2, 1, 3]`. La escritura llega a la copia y se imprime la original.

## Autoevaluación por enlace

Pulsa antes «Autoevaluarme»: «Copiar enlace», en «Opciones», copia la vista en la que estás. La dirección será como `…/#/caso/referencias?modo=evaluacion&v=02`. Abre ese programa detenido en su pregunta, sin
respuesta ni selección, y la dirección no nombra la variante. Esta tabla es solo para ti:

| Versión | Tipos (`tipos`) | Índices (`indices`) | Referencias (`referencias`) |
|---|---|---|---|
| 01 | Texto "7" | Índice -1 | Asignación directa, índice 3 |
| 02 | int() con "7x" | Lista vacía, índice -1 | Copia con copy(), índice 1 |
| 03 | int() con "7" | Índice 3 | Asignación directa, índice 1 |
| 04 | | Índice 0 | Copia con copy(), índice 3 |

| Versión | Sedes (`coordenadas`) | Retrasos (`demoras`) | Notas (`promedio`) |
|---|---|---|---|
| 01 | "S", posición 1 | Más de 10 | Tres notas |
| 02 | "N", posición 1 | 10 o más | Sin notas |
| 03 | "S", posición 0 | Sin registros | Una nota de cero |
| 04 | "E", posición 1 | | |
| 05 | "S", posición 2 | | |

| Versión | Longitudes (`vector`) | Energía (`ejes`) | Becas (`seleccion`) |
|---|---|---|---|
| 01 | Lista por 2 | Por eje 0 | Puntaje >= 80 |
| 02 | Arreglo por 2 | Por eje 1 | Puntaje > 80 |
| 03 | Arreglo por 0 | Sin axis | Puntaje >= 95 |

El estudiante elige, pulsa «Comprobar mi respuesta» y lee por qué. Puede volver a intentarlo o pulsar «Volver a estudiar», que abre Estudiar en la misma versión, como la hubiera dejado.
La aplicación no envía respuestas: indica por qué medio quieres recibir la justificación.

### Límites

Es un recurso para aprender, no un examen: no identifica, no califica ni registra nada. La explicación está siempre disponible y las respuestas viajan en
el JavaScript descargado. El avance de cada capítulo se guarda en la pestaña; al cerrarla se pierde.

## Proyección

- Pensada para 1280×720 o más.
- Si desde el fondo o en la videollamada no se lee, sube «Tamaño de texto» a 115 o 140 %; puede aparecer desplazamiento
  vertical.
- «Pantalla completa» está en «Opciones» (o tecla `F`).
- En un teléfono, en sedes, retrasos, notas, longitudes, energía y becas la página se desplaza lo mínimo para mostrar lo que cambia. En los demás
  casos, si el cambio no cabe, la barra ofrece «Ver qué cambió».
- Antes de la clase, comparte pantalla en una prueba y revisa la lectura desde otro equipo.

## Línea, paso y visita

- **Línea:** identifica la sentencia del programa (línea 3).
- **Paso:** el orden de ejecución (paso 8).
- **Vuelta:** la pasada del ciclo en la que va.

En un programa sin bloques, línea y paso coinciden. Con ciclos y funciones, una línea se visita varias veces y el botón
puede decir «Volver a la línea 6».

## Secuencia opcional de 120 minutos

Es una sugerencia; ajústala. Fecha de referencia, solo como orientación: martes 2 de marzo de 2027. La asistencia es
opcional y en «Estudiar» no hay reloj: cada persona puede recorrer los casos a su ritmo, antes o después. No hay
actividades calificables.

| Minutos | Momento | Qué hacer | Qué contrastar |
|---|---|---|---|
| 10 | Inicio | Abre el índice y recorre un caso corto con su explicación | Línea frente a paso |
| 45 | Contexto y dos casos | Sedes en un plano y Retrasos en minutos, en «Presentación» | Clave frente a índice; `>` frente a `>=` |
| 10 | Pausa | | |
| 35 | Tercer caso y práctica | Notas de un grupo; después cada quien elige un caso en «Estudiar» y prueba el reto | Sin notas frente a nota de cero |
| 10 | Reserva | Preguntas pendientes o una variante que faltó | |
| 10 | Cierre | Cada quien dice, si quiere, una idea que cambió su forma de leer el programa | Qué dato cambió y qué no |
