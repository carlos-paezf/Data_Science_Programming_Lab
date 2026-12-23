# Guía docente · DSP-1.1

No proyectes esta guía durante una predicción: contiene las respuestas.

## Uso en clase

1. En el índice, abre un capítulo. Cada tarjeta trae una invitación y una vista previa sin resolver.
2. El programa empieza «Sin ejecutar». Lee en voz alta la consigna (encima del código) y pide anticipar el primer cambio.
3. Pulsa «Ejecutar línea 1» y sigue línea por línea. El botón siempre nombra la próxima.
4. En el punto de predicción aparece la pregunta de la pausa. Recoge respuestas y pide justificarlas con lo que se ve.
5. Ejecuta la línea clave. Usa «Retroceder» para repetirla.
6. Cambia de caso con el selector «Variante».

| Control | Para qué |
|---|---|
| «Ejecutar línea N» | Ejecutar la próxima línea. Al final dice «Programa terminado» o «Programa detenido» |
| «Reiniciar», «Retroceder» | Volver al comienzo o una línea atrás |
| «Reproducir» / «Pausar» / «Repetir» | Avance automático. Con «Pausar en la predicción» activo, se detiene en la pregunta |
| Deslizador | Ir a una línea. Muestra «Línea N de M» |
| «Modo»: Presentación o Exploración | Exploración añade inspector, antes y después, e historial |
| «Iniciar evaluación» | Predicción bloqueada con opciones |
| «Guía de repaso» | Qué ocurrió, por qué, qué cambió y qué sigue (fuera de la pausa). Regla, error frecuente, ejemplo y glosario solo después de la predicción. En Presentación trae también inspector, antes y después, e historial |
| «Ayuda docente» | Propósito de la variante y sugerencias de conducción |
| «Tamaño de texto» | 85, 100, 115 o 140 % |
| «Copiar enlace» | Enlace al caso abierto |
| «Opciones» | Velocidad, «Pausar en la predicción», «Pantalla completa», atajos y «Acerca del simulador» |

Teclado: `Espacio` reproduce o pausa, `→` ejecuta la línea siguiente, `←` retrocede, `R` reinicia, `F` alterna la pantalla
completa y `Esc` cierra. Si el foco está en un selector, el deslizador o una casilla, los atajos no actúan; `Espacio`
sobre un botón pulsa ese botón.

Con «Pausar en la predicción» activo, mantener una tecla o hacer doble clic no cruza la pausa: para seguir hay que pulsar
de nuevo.

Los rótulos negativos de las celdas aparecen solo desde que se ejecuta L3.

## Tipos de datos

Pausa después de L1. Pregunta qué distingue a `"7"` de `7`.

| Variante | Consigna | Pregunta de la pausa | Respuesta |
|---|---|---|---|
| Texto "7" | ¿Qué hace el asterisco cuando unidades vale "7"? | ¿Qué sucede al aplicar * 3 a "7"? Indica el tipo y el valor, si los hay. | `str "777"`; imprime `777` |
| int() con "7" | ¿Qué sucede al aplicar int() a "7" antes de multiplicar? | ¿Qué sucede al aplicar int() antes de multiplicar? | `int 21`; imprime `21` |
| int() con "7x" | ¿Qué sucede al aplicar int() a "7x" antes de multiplicar? | ¿Qué sucede al aplicar int() antes de multiplicar? | `ValueError` en L2; `resultado` no se crea y no se imprime |

**Error frecuente:** creer que una cadena de dígitos se convierte sola en número.

## Índices de una lista

Pausa después de L2. La lista es `["Tunja", "Paipa", "Duitama"]`, salvo en la variante vacía.

| Variante | Consigna | Pregunta de la pausa | Respuesta |
|---|---|---|---|
| Índice -1 | ¿Qué ocurre al consultar paradas[-1] en esta lista? | Con i = -1, ¿qué celda leerá L3, si lee alguna? Explica cómo lo sabes. | La celda de `"Duitama"` (3 + (-1) = 2); imprime `Duitama` |
| Índice 0 | ¿Qué ocurre al consultar paradas[0] en esta lista? | Con i = 0, ¿qué celda leerá L3, si lee alguna? Explica cómo lo sabes. | La celda de `"Tunja"`; imprime `Tunja` |
| Índice 3 | ¿Qué ocurre al consultar paradas[3] en esta lista? | Con i = 3, ¿qué celda leerá L3, si lee alguna? Explica cómo lo sabes. | Ninguna: `IndexError` en L3 (válidos de -3 a 2) |
| Lista vacía, índice -1 | ¿Qué ocurre al consultar paradas[-1] en una lista sin elementos? | Con i = -1, ¿qué celda leerá L3, si lee alguna? Explica cómo lo sabes. | Ninguna: `IndexError` en L3 (no hay índice válido) |

**Error frecuente:** confundir la longitud `n` con el último índice (`n - 1` si la lista tiene elementos).

Después del fallo, fuera de la evaluación, aparece «Probar con el índice -1» (en «Índice 3») o «Probar con una lista de
tres paradas» (en la lista vacía).

## Referencias y copias de listas

Pausa después de L2. Las cuatro variantes parten de `cupos = [2, 1, 3]`.

| Variante | Consigna | Pregunta de la pausa | Respuesta |
|---|---|---|---|
| Asignación directa, índice 1 | prueba recibe cupos. ¿Qué pasará con cupos al ejecutar prueba[1] = 0? | Si ejecutamos la línea 3, ¿cambiará cupos? Explica qué objeto alcanza la escritura. | Sí: queda en `[2, 0, 3]`; una lista con dos nombres |
| Copia con copy(), índice 1 | prueba recibe cupos.copy(). ¿Qué pasará con cupos al ejecutar prueba[1] = 0? | Si ejecutamos la línea 3, ¿cambiará cupos? Explica qué objeto alcanza la escritura. | No: sigue en `[2, 1, 3]`; la escritura llega a otra lista |
| Asignación directa, índice 3 | prueba recibe cupos. ¿Qué pasará con cupos al ejecutar prueba[3] = 0? | Si ejecutamos la línea 3, ¿cambiará cupos? Explica qué objeto y qué posición busca la escritura. | No: `IndexError` en L3; ninguna lista cambia y L4 no se ejecuta |
| Copia con copy(), índice 3 | prueba recibe cupos.copy(). ¿Qué pasará con cupos al ejecutar prueba[3] = 0? | Si ejecutamos la línea 3, ¿cambiará cupos? Explica qué objeto y qué posición busca la escritura. | No: `IndexError` en L3; hay dos listas, ninguna cambia y L4 no se ejecuta |

**Error frecuente:** creer que un nombre nuevo implica una lista nueva.

**Matices:** compartir puede ser intencional. `copy()` es superficial: crea otro contenedor, pero no copia los objetos
anidados.

## Comparación

En las dos variantes de índice 1, desde que se ejecuta L3 y con la reproducción detenida, aparece «Comparar con copy()» o
«Comparar con asignación». No está en evaluación.

Se abre un cuadro con un solo listado (L2 muestra las dos versiones) y dos escenas: «Asignación directa» y «Copia
superficial». Tiene «Volver a L2», «Retroceder», «Ejecutar línea N» y «Cerrar comparación»; también sirven `←`, `→` y
`Esc`. Al cerrar, la variante y la línea en la que estabas no cambian.

## Demostración de tres minutos

| Tiempo | Acción | Qué decir o preguntar |
|---|---|---|
| 0:00 | Abre «Referencias y copias de listas» (Presentación, «Asignación directa, índice 1») | Lee la consigna |
| 0:20 | «Ejecutar línea 1» y «Ejecutar línea 2» | Dos flechas: ¿cuántas listas hay? |
| 0:45 | Detente en la pregunta de la pausa (L2) | Recoge la predicción y pide justificarla con las flechas |
| 1:20 | «Ejecutar línea 3» | `cupos` cambió: ¿qué objeto alcanzó la escritura? |
| 1:45 | «Comparar con copy()» y luego «Volver a L2» | Una lista a la izquierda, dos a la derecha |
| 2:05 | «Ejecutar línea 3» | Cambia A a la izquierda y B a la derecha |
| 2:30 | «Ejecutar línea 4» | Izquierda imprime `[2, 0, 3]`; derecha, `[2, 1, 3]` |
| 2:50 | «Cerrar comparación» | Sigues en la línea 3 de la asignación directa |

## Transferencia

Plantea al final: **¿Qué imprimiría cada programa si L3 fuera `prueba[0] = 9`?**

El laboratorio no ejecuta este cambio: se razona en papel.

- **Asignación directa:** imprime `[9, 1, 3]`. `prueba` y `cupos` llegan a la misma lista, así que la escritura en la
  posición 0 se ve desde `cupos`.
- **Copia con `copy()`:** imprime `[2, 1, 3]`. La escritura llega a la copia, y L4 imprime la lista original.

## Evaluación formativa

1. Pulsa «Iniciar evaluación». El caso salta al punto de predicción y la cabecera dice «Evaluación formativa · Versión N».
2. La clase elige una opción. Con «Retroceder» se revisan las líneas anteriores; no se pasa del punto de predicción.
3. Pulsa «Revelar respuesta» y después «Confirmar revelación» (o «Cancelar»).
4. El foco va a la elección y su explicación (sin elección, a la respuesta). Debajo están la respuesta, la justificación y cómo comprobarlo. Usa «Comprobar paso a
   paso». «Ver las demás alternativas» abre el resto. «Nueva predicción» vuelve a bloquear la misma versión.
5. «Salir de la evaluación» vuelve a Presentación en la misma línea y olvida que estaba revelada.

Mientras está bloqueada no hay radios de modo, guía ni ayuda docente. Elegir otra versión abre otra predicción bloqueada.
Recargar la pestaña, ir al índice o abrir otro enlace del mismo capítulo no la desbloquea.

### Enlace por versión

Los tres modos usan `v` en la dirección, para que la barra no anuncie el resultado. Si una dirección llega alterada (por
ejemplo, con un parámetro desconocido), aparece un error: vuelve a copiar el enlace.

En evaluación, «Copiar enlace» da una dirección como `…/#/caso/referencias?modo=evaluacion&v=02`: abre ese mismo
programa, sin respuesta ni selección. La URL no nombra la variante. Esta tabla es solo para ti:

| Versión | Tipos (`tipos`) | Índices (`indices`) | Referencias (`referencias`) |
|---|---|---|---|
| 01 | Texto "7" | Índice -1 | Asignación directa, índice 3 |
| 02 | int() con "7x" | Lista vacía, índice -1 | Copia con copy(), índice 1 |
| 03 | int() con "7" | Índice 3 | Asignación directa, índice 1 |
| 04 | | Índice 0 | Copia con copy(), índice 3 |

### Si hay conflicto

Si en la misma pestaña se pide otra versión del capítulo mientras hay una predicción bloqueada, se mantiene la actual y
aparece «Abrir la evaluación de la Versión N en otra pestaña». En la pestaña nueva se abre la pedida, como evaluación.

### Qué hace el estudiante con el enlace

1. Lo abre (mejor en una pestaña nueva). Ve el programa detenido en la pregunta, con pistas y opciones.
2. Elige una opción y la justifica por el medio que indiques: la aplicación no envía respuestas.
3. Espera tu indicación para pulsar «Revelar respuesta».

### Límites

Es un recurso didáctico, no un examen seguro. No autentica, no califica ni registra nada. El estudiante puede revelar
cuando quiera, abrir el enlace en otra pestaña y empezar de nuevo, y las respuestas viajan en el JavaScript descargado.
El bloqueo se guarda en la pestaña; si el navegador no deja guardar, dura mientras no se recargue.

## Proyección

- Pensada para 1280×720 o más. Al 100 %, Presentación y evaluación caben sin desplazarse; en Exploración se ven la
  escena y el comienzo de los paneles, y el resto al desplazar.
- Si desde el fondo o en la videollamada no se lee, sube «Tamaño de texto» a 115 o 140 %; puede aparecer desplazamiento
  vertical.
- «Pantalla completa» está en «Opciones» (o tecla `F`).
- En pantallas de menos de 700 px de ancho, los selectores y las herramientas quedan tras «Variante, modo y ayuda».
- En un teléfono, «Salida» puede quedar en parte bajo la barra de controles: desplaza un poco para leerla.
- Antes de la clase, comparte pantalla en una prueba y revisa la lectura desde otro equipo.

## Nota para DSP-2: línea, paso y ocurrencia

Cuando una línea se repita (por ejemplo, en un ciclo), habrá que distinguir:

- **Línea:** identifica la sentencia del programa (L3).
- **Paso:** el orden de ejecución (el quinto paso).
- **Ocurrencia:** la n-ésima vez que se ejecuta esa línea (L3, segunda vez).

Hoy línea y paso coinciden y la ocurrencia siempre es la primera, porque ninguna línea se repite. El contador, el
deslizador, el botón «Ejecutar línea N» y la comparación usan esa coincidencia, que habrá que separar.
