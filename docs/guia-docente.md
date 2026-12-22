# Guía docente

## Cómo se usa en clase

1. Abre un capítulo desde el índice. El programa empieza en el paso 0, sin ninguna línea ejecutada.
2. Pide que lean el código y anticipen el primer cambio.
3. Avanza hasta el punto de predicción (con «Pausar en la predicción» activo, la reproducción se detiene sola). Fuera de
   la evaluación, en esa pausa la franja inferior muestra solo la pregunta y «Se ejecutó Ln», sin explicar la línea.
4. Recoge respuestas antes de continuar y pide que se justifiquen con lo que se ve.
5. Avanza, retrocede para repetir la operación clave y cambia de variante.

- **Presentación:** pregunta, diagrama, código y explicación. «Ampliar», «Ayuda docente» y «Glosario» abren lo demás en
  un cuadro de diálogo sobre la escena, que se cierra con su botón o con `Esc`.
- **Exploración:** añade inspector, antes y después, historial y ampliación.
- **Evaluación formativa:** predicción bloqueada con opciones.

## Tipos de datos

**Propósito.** Predecir el tipo y el valor de una operación según el tipo de sus operandos.

**Recorrido.** Variante «Texto por número»: avanza L1 y observa que `unidades` es `str`. Detente y pregunta. Avanza L2 y
L3. Cambia a «Convertir con int()» y compara. Cierra con «Texto no convertible».

**Pregunta.** ¿Qué tipo y qué valor producirá L2?

**Respuesta.**

| Variante | Respuesta |
|---|---|
| Texto por número | `str` `"777"`; imprime `777` |
| Convertir con int() | `int` `21`; imprime `21` |
| Texto no convertible (`"7x"`) | `ValueError` en L2; `resultado` no se crea y no se imprime |

**Error frecuente.** Creer que una cadena de dígitos se convierte sola en número.

## Índices de una lista

**Propósito.** Decidir si un índice es válido y qué celda selecciona.

**Recorrido.** Variante «Índice -1»: avanza L1 y L2; pide señalar la celda. Avanza L3 y revisa la comprobación
`-n <= i < n` y el cálculo `n + i`. Prueba «Índice 0», «Índice 3» y «Lista vacía».

**Pregunta.** ¿Qué celda seleccionará L3? Si no existe, explica por qué.

**Respuesta.**

| Variante | Respuesta |
|---|---|
| Índice -1 | La celda 2: imprime `Duitama` |
| Índice 0 | La celda 0: imprime `Tunja` |
| Índice 3 | Ninguna: `IndexError` en L3 (los índices válidos van de -3 a 2) |
| Lista vacía | Ninguna: `IndexError` en L3 (con longitud 0 no hay índice válido) |

**Error frecuente.** Confundir la longitud `n` con el último índice. En una lista no vacía el último índice válido es
`n - 1`; una lista vacía no tiene ningún índice válido.

## Referencias y copias de listas

**Propósito.** Distinguir compartir una lista de copiarla y predecir el efecto de una escritura.

**Recorrido.** Variante «Dos nombres, una lista»: avanza L1 y L2; pregunta cuántas listas hay. Avanza L3, retrocede un
paso y vuelve a avanzar. Avanza L4. Repite con «Copia con copy()». Cierra con las dos variantes de índice 3.

**Pregunta.** ¿Qué hará L4? Justifica cuántas listas hay.

**Respuesta.**

| Variante | Respuesta |
|---|---|
| Dos nombres, una lista | Imprime `[2, 0, 3]`; una lista con dos nombres |
| Copia con copy() | Imprime `[2, 1, 3]`; dos listas |
| Una lista, índice 3 | L3 falla con `IndexError`; una lista; L4 no se ejecuta |
| Copia, índice 3 | L3 falla con `IndexError`; dos listas; L4 no se ejecuta |

**Cuándo se explica la copia.** En «Copia con copy()», el alcance superficial de `copy()` aparece al ejecutar L3, después
de la predicción. Si desactivas «Pausar en la predicción», aparece ya en L2.

**Error frecuente.** Creer que un nombre nuevo implica una lista nueva.

**Matices.** Compartir puede ser intencional: corregir la lista oficial usando otro nombre. `copy()` es una copia
superficial: crea otro contenedor, pero no copia los objetos anidados.

## Demostración de tres minutos

| Tiempo | Acción | Qué decir o preguntar |
|---|---|---|
| 0:00 | Abre «Referencias y copias de listas» en Presentación | «¿Modificar la prueba cambia los cupos originales?» |
| 0:30 | Avanza dos veces | Dos flechas a la lista A: ¿cuántas listas hay? |
| 1:00 | Recoge la predicción sobre L4 | Que justifiquen mirando las flechas |
| 1:30 | Avanza, retrocede y avanza otra vez | Solo cambia la celda 1; las flechas no |
| 2:00 | Avanza hasta imprimir | Sale `[2, 0, 3]` |
| 2:15 | Elige «Copia con copy()» y avanza dos veces | Ahora hay una lista B |
| 2:40 | Avanza dos veces | Cambia B; sale `[2, 1, 3]` |

## Cómo usar la evaluación formativa

1. Elige «Evaluación formativa». El caso salta al punto de predicción. La variante aparece como «Versión 1», «Versión 2»…
2. La clase puede elegir una opción. Con «Retroceder» se revisan los operandos; no se puede pasar del punto de predicción.
3. Pulsa «Revelar respuesta». Aparece una confirmación: «Confirmar revelación» muestra la respuesta, la justificación y
   el comentario de cada opción; «Cancelar» la deja bloqueada.
4. Usa «Comprobar paso a paso», o «Nueva predicción» para volver a bloquear la misma versión.

**Mientras está bloqueada** no se puede cambiar de modo. Elegir otra versión abre otra predicción bloqueada. Si vas al
índice o a otro capítulo y vuelves, o recargas la pestaña, sigue bloqueada, aunque abras un enlace a otro modo del mismo
capítulo. «Copiar enlace» da un enlace de evaluación, sin variante ni respuesta: en una pestaña nueva se abre la variante
predeterminada.

**Después de revelar** puedes cambiar de modo. Al salir de la evaluación se olvida que la respuesta estaba revelada: si
vuelves a entrar, la predicción empieza bloqueada. Elegir otra versión también la bloquea.

El bloqueo se guarda en `sessionStorage`, solo en esa pestaña. Si el navegador no permite guardar, se mantiene mientras
no recargues la página.

No proyectes esta guía durante una predicción: contiene las respuestas. La evaluación no califica ni identifica a nadie.
