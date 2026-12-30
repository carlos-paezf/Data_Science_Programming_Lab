# Diseño de DSP-3 · Arreglos, matrices y tablas

Base: `dfc510b`. Añade tres casos con tres variantes cada uno, en el tema «Arreglos, matrices y tablas»: 9 casos y 31 variantes en total.
El navegador no carga NumPy ni pandas; el motor imita solo estas operaciones y las pruebas lo contrastan con los paquetes reales.

## Programas

`vector` (predeterminada `lista-doble`). Cambia la línea 3 o el factor de la 4:

```python
import numpy as np
longitudes = [2, 4, 6]
datos = longitudes             # lista-doble · arreglo-doble y arreglo-cero: np.array(longitudes)
resultado = datos * 2          # arreglo-cero: datos * 0
print(resultado)
```

`ejes` (predeterminada `eje-0`). Cambia el argumento de la línea 3:

```python
import numpy as np
energia = np.array([[1, 3, 7], [2, 4, 8]])
suma = energia.sum(axis=0)     # eje-1: axis=1 · sin-eje: .sum()
print(suma)
```

`seleccion` (predeterminada `desde-80`). Cambia la condición de la línea 5:

```python
import pandas as pd
letras = ["A", "B", "C"]
puntos = [78, 80, 94]
becas = pd.DataFrame({"beca": letras, "puntaje": puntos})
mascara = becas["puntaje"] >= 80      # sobre-80: > 80 · desde-95: >= 95
elegidas = becas.loc[mascara, "beca"]
print(elegidas)
```

La tabla va en tres líneas y no en una: con las listas dentro, la línea medía 72 caracteres. Partida, la más larga ocupa 2 renglones a 390×844 y
«Sigue» queda sobre la barra en todos los pasos (`e2e/dsp3.spec.ts`).

| Variante | Resultado | Forma o índice | Salida |
|---|---|---|---|
| `vector/lista-doble` | lista nueva B | 6 elementos | `[2, 4, 6, 2, 4, 6]` |
| `vector/arreglo-doble` | ndarray int64 | (3,) | `[ 4  8 12]` |
| `vector/arreglo-cero` | ndarray int64 | (3,) | `[0 0 0]` |
| `ejes/eje-0` | ndarray int64 | (2, 3) → (3,) | `[ 3  7 15]` |
| `ejes/eje-1` | ndarray int64 | (2, 3) → (2,) | `[11 14]` |
| `ejes/sin-eje` | `np.int64(25)` | (2, 3) → () | `25` |
| `seleccion/desde-80` | Series object: B, C | 1, 2 | tres renglones, el último `Name: beca, dtype: object` |
| `seleccion/sobre-80` | Series object: C | 2 | dos renglones, el último igual |
| `seleccion/desde-95` | Series vacía | sin etiquetas | `Series([], Name: beca, dtype: object)` |

## Modelo

- `Estado.datos` guarda los objetos nuevos: arreglo (`N1`, `N2`…), tabla (`F1`) y serie (`S1`, `S2`). Las listas siguen en `listas`. Un nombre
  apunta a un objeto por su rótulo. `.sum()` sin eje da un `int64`, que no es un `int` de Python.
- `*` es una sola instrucción, `multiplicar`. Repetir o multiplicar lo decide el valor que hay en memoria, como en Python, no la variante.
- Una entrada de `salida` es un `print()`, aunque ocupe varios renglones.
- Lo no modelado lanza `ConfiguracionInvalida`, en la validación y otra vez en la operación: otro módulo, otro eje, columnas de distinto
  largo, comparar textos, imprimir una tabla entera, usar `np` sin importarlo.
- Topes en `LIMITES_DATOS`, cada uno con un ejemplar en `e2e/banco/arreglos.ts`. Un nombre admite 10 caracteres en las formas nuevas; en las demás
  siguen siendo 9.

## Procedencia

Cada operación que calcula lleva `procedencia`: pares `{ destino, origenes }` de celdas `{ objeto, posicion }`. De ahí salen la explicación y
los enlaces del diagrama.

| Operación (`detalle.clase`) | Destino | Orígenes |
|---|---|---|
| `crear-arreglo` desde una lista | `N1[1]` | `A[1]` |
| `crear-tabla` | `F1[1,0]` | `A[1]` |
| `repetir-lista` | `B[4]` | `A[1]` |
| `multiplicar-celdas` | `N2[1]` | `N1[1]`, también con factor 0 |
| `reducir` por eje 0 | `N2[2]` | `N1[0,2]`, `N1[1,2]` |
| `reducir` sin eje | el número | las seis celdas |
| `enmascarar` | `S1[1]` | `F1[1,1]` |
| `filtrar` | `S2[0]` | `F1[1,0]` y `S1[1]`: el valor y la máscara que lo dejó pasar |

`filtrar` lleva además las etiquetas conservadas y descartadas, para que la serie vacía también se explique.

## Explicación

Sale de la traza (`narracionDatos.ts`); no hay textos por caso. Ejemplos literales:

- «Como datos es una lista, * 2 repite sus elementos y resultado recibe [2, 4, 6, 2, 4, 6].»
- «Como datos es un arreglo, * 0 multiplica cada valor y resultado recibe [0 0 0].» Razón: «Cada posición sale de la misma posición: 2 * 0 = 0…»
- «axis=0 suma hacia abajo, por columnas, así que suma recibe [ 3  7 15].» Razón: «1 + 2 = 3, 3 + 4 = 7 y 7 + 8 = 15.»
- Razón de la máscara con `> 80`: «…80 no cumple, porque > deja fuera la igualdad.»
- «.loc deja las filas con True y aquí no hay ninguna, así que elegidas es una serie vacía.» Razón: «Que nada cumpla no es un error…»

## Diagramas

Los dibuja `src/ui/Datos.tsx` según la clase de la operación; las reglas están en DESIGN.md, «Arreglos y tablas». Cian marca las celdas leídas; el resultado usa el estado de «recién escrito» que ya existe. Los grupos se distinguen por borde
y rótulo, no solo por color. Con más de un grupo se rotula cada uno («columna 0») para que el enlace se entienda sin seguir líneas.

**Repetir y multiplicar.** Escritorio y móvil: origen arriba, resultado debajo. La lista repetida se parte en tandas, una por renglón en móvil.

```
lista    [2][4][6]                      arreglo  [2] [4] [6]    int64 (3,)
         vuelta 1    vuelta 2                    ×2  ×2  ×2
result.  [2][4][6] | [2][4][6]          result.  [4] [8] [12]   int64 (3,)
```

**Reducir.** El resultado se alinea con el grupo que lo produce: bajo cada columna (eje 0), junto a cada fila (eje 1) o solo (sin eje).

```
eje 0  (2, 3) → (3,)      eje 1  (2, 3) → (2,)      sin eje  (2, 3) → ()
|1| |3| |7|               [1  3  7] → 11            [1  3  7]
|2| |4| |8|               [2  4  8] → 14            [2  4  8] → 25
 3   7  15
```

Tres columnas y el resultado del eje 1 caben a 390 px sin apilar.

**Comparar y seleccionar.** Escritorio: tabla, máscara y serie en una fila, con las filas alineadas. Móvil: la máscara es una columna más de la
tabla y la serie va debajo. La fila descartada se atenúa y dice «fuera»; conserva su etiqueta.

```
índice  beca  puntaje  >= 80            elegidas
  0      A      78     False  fuera
  1      B      80     True   →          1  B
  2      C      94     True   →          2  C
```

Serie vacía: el marco de `elegidas` con «sin filas», nombre y dtype.

## Estudiar y Autoevaluarme

| Caso | Pausa tras | Pregunta | Opciones que enseñan algo |
|---|---|---|---|
| `vector` | línea 3 | ¿Qué guardará resultado y por qué? | repetir frente a multiplicar; `* 0` deja ceros, no un arreglo vacío |
| `ejes` | línea 2 | ¿Qué guardará suma y por qué? | confundir eje 0 con «por filas»; esperar dos ejes en el resultado |
| `seleccion` | línea 4 | ¿Qué filas quedarán en elegidas y con qué índice? | incluir u omitir el 80; renumerar desde 0; esperar un error si nada cumple |

## Contraste

1. `tools/reference/datos.py` ejecuta los nueve programas con NumPy y pandas y registra tipo, forma, dtype, índice, `repr` y `str` de cada línea.
   **Mide la procedencia**: repite cada expresión con celdas marcadas, o alterando una cada vez, y mira a dónde llegan.
2. `tests/fixtures/matriz-dsp3.json`, escrita a mano, incluye la procedencia.
3. `verify:python` compara ambas con el motor y añade una generativa: cada programa que se admite se ejecuta con NumPy y pandas.
4. `npm test` ejecuta además con NumPy y pandas los programas del banco y del barrido: también los necesita.

Versiones en `tools/reference/requisitos.txt`; el flujo de publicación las instala antes de `npm test`. Si faltan, termina con salida 2.
`datos.py` no se ejecuta con `-I` como los demás, porque esa opción excluye los paquetes de la carpeta del usuario; usa `-E -P`.

## Pruebas

- `e2e/dsp3.spec.ts`: en cada paso de las nueve variantes, a 390×844 y 1280×720 y con fuente ancha, los enlaces y grupos dibujados son los de
  `procedencia`, la salida es la de Python, nada se desborda, «Sigue» queda sobre la barra, el contraste cumple y Presentación no pregunta ni guarda.
- `tests/motor-dsp3.test.ts` y `tests/motor-matriz.test.ts`: 9 casos y 31 variantes en contenido, matriz y referencia.
- El banco trae un ejemplar por forma y por tope, y las mezclas del barrido.

## Decisiones

- **`import numpy as np` sin usar en `lista-doble`.** Las tres variantes necesitan las mismas líneas y nombres. La explicación dice qué hace importar,
  sin afirmar que se usará.
- **Opción correcta con una serie.** Nombra las etiquetas y los valores conservados, o «serie vacía»; las demás formas siguen nombrando la última línea
  de la salida. Lo comprueba `src/content/content.test.ts`.
- **El tope de coste del barrido pasa de 25 a 31 programas.** Es un límite de tiempo, no de tolerancia: crece con las formas (seis mezclas nuevas) y la
  cobertura por forma se sigue exigiendo.
- **Ejemplo de la tarjeta: 36 caracteres por línea** (`ANCHO_PREVIA`), contando el «= ?». Con DejaVu Sans Mono, la letra fija de Linux (0,602 em),
  a 390 px caben 36,7. Con una matriz más larga se enseña solo la operación; de una tabla, la regla y lo que se pide, sin el nombre que lo guarda,
  y con nombres largos solo la regla. La prueba del índice se repite con letra fija ancha, para que Windows falle donde falla Linux.
- **Programas de siete líneas o más sin bloques, en ventana baja:** renglón de 1,25 y 4 px entre número y código. Con DejaVu, la sangría francesa
  daba un tercer renglón a `libreta-de-saldos` y la tercera opción quedaba bajo la barra. Se vigila con letras anchas, y también las dos ayudas.
- **`letras` y `puntos` son nombres cortos a propósito.** Con una letra fija de 0,6 em, la línea de la tabla ocupa dos renglones a 390 px y no tres.
- **`lista-doble` es la predeterminada** de `vector`: parte de lo conocido y las otras dos cambian una sola línea.
- **Una lista no cambia de textos a enteros entre variantes** se comprueba por nombre de lista, porque `seleccion` tiene una de cada tipo.
