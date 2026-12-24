# Guía docente · DSP-1.2

No proyectes esta guía durante una predicción: contiene las respuestas.

## Tres vistas

| Vista | Para qué | Cómo se abre |
|---|---|---|
| Estudiar | Trabajo autónomo: pregunta, pistas, explicación, reintento y reto. Es la predeterminada | Desde el índice |
| Presentación | Proyectar y conversar: la pregunta sin opciones, sin bloqueo | «Opciones» → «Presentación» |
| Autoevaluación | Responder una versión concreta, a partir de su pregunta | «Opciones» → «Autoevaluarme», o un enlace |

El estudiante no necesita tu aprobación en ningún momento: puede responder, pedir pistas, ver la explicación, repetir o salir cuando quiera.

## Uso en clase

1. Abre un caso y elige «Presentación» en «Opciones».
2. Lee la consigna en voz alta y pide anticipar el primer cambio.
3. Pulsa «Ejecutar línea 1» y sigue línea por línea. El botón siempre nombra la próxima.
4. En la pausa aparece la pregunta. Recoge respuestas y pide justificarlas con lo que se ve.
5. Ejecuta la línea clave. «Retroceder» permite repetirla.
6. Cambia de caso con «Variante».

| Control | Para qué |
|---|---|
| Botón principal de la barra | El paso siguiente: ejecutar una línea, comprobar la respuesta o probar la variante siguiente |
| «Retroceder», «Reiniciar», deslizador | Repasar. En Estudiar y Autoevaluación no pasan de una pregunta sin resolver |
| «Reproducir» / «Pausar» / «Repetir» | Avance automático, que se detiene en la pregunta |
| «¿Qué significa?» | Definiciones que no anticipan la respuesta |
| «Ver detalles» | Inspector, antes y después, historial y contadores |
| «Ayuda» | Situación, objetivo y términos. Regla, error frecuente y ejemplo, solo tras responder |
| «Ayuda docente» | Propósito de la variante y sugerencias. Solo en Presentación |
| «Opciones» | Vista, tamaño de texto, velocidad, pausa en la predicción, enlace, pantalla completa y atajos |

Teclado: `Espacio` reproduce o pausa, `→` ejecuta la línea siguiente, `←` retrocede, `R` reinicia, `F` alterna la pantalla
completa y `Esc` cierra. Si el foco está en un selector, el deslizador o una casilla, los atajos no actúan.
Los índices negativos de las celdas aparecen solo desde que se ejecuta la línea 3.

## Tipos de datos

Pausa después de la línea 1. Pregunta qué distingue a `"7"` de `7`.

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

## Comparación

En las cuatro variantes, desde que se ejecuta la línea 3 y con la reproducción detenida, aparece «Comparar con copy()» o
«Comparar con asignación».

Se abre un cuadro con un solo listado (la línea 2 muestra las dos versiones) y dos escenas: «Asignación directa» y «Copia
superficial». Tiene «Volver a la línea 2», «Retroceder», «Ejecutar línea N» y «Cerrar comparación»; también sirven `←`, `→` y
`Esc`. Al cerrar, la variante y la línea en la que estabas no cambian. En el índice 3 se ve la última memoria válida: la línea 4 no se ejecuta.

## Demostración de tres minutos

| Tiempo | Acción | Qué decir o preguntar |
|---|---|---|
| 0:00 | Abre «Referencias y copias de listas» (vista Presentación, «Asignación directa, índice 1») | Lee la consigna |
| 0:20 | «Ejecutar línea 1» y «Ejecutar línea 2» | Dos flechas: ¿cuántas listas hay? |
| 0:45 | Detente en la pregunta de la pausa (línea 2) | Recoge la predicción y pide justificarla con las flechas |
| 1:20 | «Ejecutar línea 3» | `cupos` cambió: ¿qué objeto alcanzó la escritura? |
| 1:45 | «Comparar con copy()» y luego «Volver a la línea 2» | Una lista a la izquierda, dos a la derecha |
| 2:05 | «Ejecutar línea 3» | Cambia A a la izquierda y B a la derecha |
| 2:30 | «Ejecutar línea 4» | Izquierda imprime `[2, 0, 3]`; derecha, `[2, 1, 3]` |
| 2:50 | «Cerrar comparación» | Sigues en la línea 3 de la asignación directa |

## Transferencia

Al terminar cada variante, «Reto: aplica la idea en otra situación» plantea otro programa con opciones y explicación. Sus respuestas se
contrastan con CPython. Para conversar en clase: **¿qué imprimiría cada programa si la línea 3 fuera `prueba[0] = 9`?**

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

El estudiante elige, pulsa «Comprobar mi respuesta» y lee por qué. Puede volver a intentarlo o pulsar «Volver a estudiar», que lo devuelve a donde estaba.
La aplicación no envía respuestas: indica por qué medio quieres recibir la justificación.

### Límites

Es un recurso para aprender, no un examen: no identifica, no califica ni registra nada. La explicación está siempre disponible y las respuestas viajan en
el JavaScript descargado. El avance de cada capítulo se guarda en la pestaña; al cerrarla se pierde.

## Proyección

- Pensada para 1280×720 o más.
- Si desde el fondo o en la videollamada no se lee, sube «Tamaño de texto» a 115 o 140 %; puede aparecer desplazamiento
  vertical.
- «Pantalla completa» está en «Opciones» (o tecla `F`).
- En un teléfono, si el cambio no cabe en pantalla, la barra ofrece «Ver qué cambió».
- Antes de la clase, comparte pantalla en una prueba y revisa la lectura desde otro equipo.

## Nota para DSP-2: línea, paso y ocurrencia

Cuando una línea se repita (por ejemplo, en un ciclo), habrá que distinguir:

- **Línea:** identifica la sentencia del programa (L3).
- **Paso:** el orden de ejecución (el quinto paso).
- **Ocurrencia:** la n-ésima vez que se ejecuta esa línea (L3, segunda vez).

Hoy línea y paso coinciden y la ocurrencia siempre es la primera, porque ninguna línea se repite. El contador, el
deslizador, el botón «Ejecutar línea N» y la comparación usan esa coincidencia, que habrá que separar.
