# Cómo añadir un caso

Un caso es un objeto `Capitulo` (`src/content/tipos.ts`) en su propio archivo, `src/content/<id>.ts`, añadido a la lista
`capitulos`. No lleva CSS, componentes ni condiciones propias: el diagrama, las medidas, los paneles, los términos y la
navegación salen de los datos.

Los ejemplos fuera del catálogo publicado están en `e2e/banco/`. Copia el de tu forma (tabla de abajo) y cámbialo.
Puedes usar `prediccion()` y `reto()` de `src/content/redaccion.ts`; las funciones internas de `capitulos.ts` solo
redactan los tres primeros casos.

## Qué se promete

Esta guía garantiza lo que cubren los ejemplares de `e2e/banco/` y el barrido de mezclas (R17 en
[diseno-2.md](diseno-2.md)): las formas, los tamaños y los puntos de pausa de abajo, con los datos que se han ensayado.
Que `validarCapitulo` admita tu caso no basta. El orden es siempre este:

1. **Primero en el banco, sin publicar** (apartado 5): es donde pasa las comprobaciones comunes de navegador.
2. Publícalo solo cuando esas comprobaciones pasen.

Si en el banco falla una comprobación común, hay dos salidas:

- **Cambiar el dato** (un texto más corto, una lista más pequeña, otro punto de pausa). Es lo normal.
- **Ampliar la forma**, con su ejemplar en el banco y su barrido. Es un cambio de diseño, no de contenido: acuérdalo
  antes.

No se copia una pantalla, no se añade una rama ni CSS para un caso, no se sube una tolerancia ni se retira la prueba.

## Los tres modos salen solos

El mismo objeto sirve a Presentación (el modo por defecto), Estudiar y Autoevaluarme. No hay que declarar nada por modo:

- **Presentación** explica cada paso con `narracion.frase`, `razon`, `memoria` y `consola`, que escribe el motor con los valores de la
  traza. Usa `proposito` como objetivo, y `cierre.idea` y `ampliacion` al final. No monta consigna, pregunta, opciones, pistas ni reto.
- **Estudiar** y **Autoevaluarme** usan `consigna`, `prediccion` y `transferencia`.

Lo único que puedes añadir es `demostracion`, y solo si la justificación de la predicción dice algo de tu caso que el motor no puede
deducir (por ejemplo, que el número leído es la posición vertical):

```ts
demostracion: { tras: 'L3', texto: 'Es la posición vertical de la sede.' }, // un punto posterior a la pausa
```

Para comprobarlo, abre el caso sin modo y recorre todos los pasos: ¿cada uno dice qué ocurrió, por qué y qué cambió o siguió igual?
¿Queda dicha la razón de la respuesta, en el paso en que ya se ve? ¿Nada adelanta un paso futuro? Las pruebas de
`e2e/dsp21.spec.ts` y las unitarias recorren tu caso sin añadir filas; no juzgan si la explicación enseña bien.

## 1. Elige una forma admitida

La lista es cerrada: un programa es de una de estas formas, o `validarPrograma` lo rechaza con un motivo que nombra lo
que sobra o falta (`FORMAS`, en `src/domain/programa.ts`). Que el motor sepa ejecutar una operación no basta para
combinarla.

| Forma | Programa | Ejemplar para copiar |
|---|---|---|
| `conversion` | asignar un texto; convertir y multiplicar, o multiplicar; print() | `conversion.ts` |
| `lectura` | una lista de textos; asignar un entero como índice; leer ese índice; print(), o convertir y multiplicar lo leído | `lectura.ts`; con conversión, `ejemplo.ts`; `-1` en lista vacía, `ultimo.ts` |
| `dos-nombres` | una lista de enteros; compartir o copiar; escribir un índice en el segundo nombre; print() del primero | `nombres.ts` |
| `diccionario` | un diccionario de tuplas; leer una clave; leer una posición; print() | `diccionario.ts` |
| `ciclo-filtro` | lista de enteros; lista vacía; for con un if que compara el dato y append; print() al final | `umbral.ts` |
| `ciclo-salida` | lista con datos; for que solo imprime la variable | `ciclo.ts`; textos en el límite, `ciudades.ts` |
| `funcion` | una función con if not, return None y return del promedio; lista de enteros; una llamada asignada; print() | `funcion.ts` |
| `producto` | import numpy; una lista de enteros; el mismo dato como lista o como arreglo; multiplicar por un entero; print() | `arreglos.ts` (`distancias`) |
| `reduccion` | import numpy; un arreglo de dos dimensiones; .sum() por eje 0, por eje 1 o sin eje; print() | `arreglos.ts` (`planta`) |
| `tabla-filtro` | import pandas; una lista de textos y otra de enteros; una tabla con las dos; comparar una columna de enteros; .loc con esa máscara y una columna; print() | `arreglos.ts` (`libreta`) |

Lo demás se rechaza: otra línea, otro orden, una línea de más o de menos, o usar un mismo nombre para dos cosas. No hay
expresiones libres, `else`, `while` ni argumentos múltiples. Una tupla no admite posiciones negativas (`punto[-1]`): el diagrama no las
rotula. Para enseñar `IndexError` con una tupla, pide una posición que no tenga (`punto[2]` en un par).

Dentro de una forma cambian los nombres y los valores, hasta los tamaños que se han ensayado (`LIMITES`):

| Límite | Máximo |
|---|---|
| Elementos por lista | 3 |
| Caracteres que suman los textos de una lista en `lectura` | 19 |
| Caracteres de un entero en `dos-nombres`, con el signo | 2 |
| Elementos de la lista en la forma `ciclo-filtro` | 4 |
| Claves de un diccionario | 2 |
| Valores por tupla | 2 |
| Caracteres de un texto, también el ya repetido | 7 |
| Caracteres de una clave | 8 |
| Caracteres de un nombre | 9 |
| Cifras de un entero, también el que da `int()` | 3 |
| Veces que se repite un texto | 5 |
| Caracteres de un producto o de un promedio, con signo y punto | 6 |

Los programas con arreglos o tablas (`producto`, `reduccion` y `tabla-filtro`) tienen los suyos (`LIMITES_DATOS`):

| Límite | Máximo |
|---|---|
| Caracteres de un nombre en un programa con arreglos o tablas | 10 |
| Elementos por lista, y filas de la tabla | 3 |
| Elementos de una lista ya repetida | 6 |
| Número por el que se multiplica | 9 |
| Filas de un arreglo de dos dimensiones | 2 |
| Columnas de un arreglo de dos dimensiones | 3 |
| Columnas de una tabla | 2 |
| Caracteres del nombre de una columna | 7 |
| Caracteres de un texto de la tabla | 5 |
| Cifras de un entero, un producto o una suma, sin el signo | 3 |

En ellos el navegador no carga NumPy ni pandas: el motor imita solo estas operaciones y `verify:python` las contrasta con
los paquetes reales. Otra orden (`.mean()`, `.iloc`, una tabla impresa entera) se rechaza.

El límite del producto o promedio mira lo que se calcula: `int("999") * 999` cabe (`998001`); el promedio de `[3, 4, 4]` se rechaza
(`3.6666666666666665`). El mensaje dice el resultado y qué cambiar.

En `lectura`, `["naranja", "gris", "verde"]` suma 16. En `dos-nombres` caben enteros de `-9` a `99`, también el que
se escribe.

Los textos libres también tienen máximo, en caracteres y por forma (`LIMITES_TEXTO`, en `src/domain/capitulo.ts`): es
el más largo que la forma tiene publicado o en el banco y pasa las comprobaciones. `validarCapitulo` rechaza lo que pase
de ahí. Son un freno, no una garantía de conjunto: el validador no puede medir renglones.

| Forma | `titulo` | `situacion` | `consigna` | `pregunta` | `etiqueta` |
|---|---|---|---|---|---|
| `conversion` | 30 | 83 | 57 | 72 | 16 |
| `lectura` | 24 | 88 | 66 | 91 | 22 |
| `dos-nombres` | 30 | 94 | 67 | 73 | 28 |
| `diccionario` | 22 | 147 | 128 | 66 | 20 |
| `ciclo-filtro` | 89 | 129 | 71 | 60 | 16 |
| `ciclo-salida` | 19 | 74 | 50 | 48 | 11 |
| `funcion` | 34 | 101 | 59 | 36 | 16 |
| `producto` | 24 | 91 | 72 | 34 | 13 |
| `reduccion` | 28 | 92 | 68 | 29 | 9 |
| `tabla-filtro` | 17 | 96 | 57 | 49 | 13 |

Además, los ids son L1…Ln en orden y los nombres solo admiten letras sin tilde ni ñ, dígitos y guion bajo: `año` se
rechaza, escribe `anio`. No empiezan por dígito ni por `__`, ni son una palabra de Python. Para subir un límite, añade antes un ejemplar en
`e2e/banco/` que lo alcance y cambia la fila aquí y en `LIMITES`.

Las variantes de un caso son de la misma forma, y sus `version` son `01`…`NN` sin huecos ni repetidas
(`validarCapitulo`). Se rechaza, además, lo que ningún ejemplar ensaya:

En el programa:

- un texto o una clave con comillas (`"`, `'`) o barra invertida, o vacíos;
- una lista que mezcle textos y enteros, o vacía en `dos-nombres` y `ciclo-salida` (en `funcion` y `ciclo-filtro` sí
  se admite);
- un diccionario que no tenga exactamente 2 claves, o una tupla que no tenga exactamente 2 valores;
- repetir un texto menos de 1 vez, o multiplicar por un factor menor que 1;
- en `dos-nombres`, escribir en una posición negativa.

En el capítulo:

- un `id` (de caso o de variante) que no sea minúsculas, dígitos y guiones;
- una `variantePredeterminada` que no sea la primera del arreglo;
- más de 5 variantes, de 3 conceptos o de 4 entradas de `ayudaDocente` (todos llevan al menos una);
- una cadena de `cierre.siguiente` que no recorra todas las variantes desde la primera y termine en `null`;
- una `etiquetaNeutra` distinta de «Versión N», donde N es su `version`;
- una línea sin anotación, o una anotación sin línea;
- un número de pistas distinto de 3, o menos de 3 o más de 4 opciones en la pregunta o en el reto;
- un reto con menos de 2 o más de 6 líneas de código;
- términos repetidos, o `lineas` que citen una línea que no existe;
- `esperado.en` fuera de `ciclo-filtro`, y `expresion` fuera de `diccionario` o sin sus 3 tramos;
- `comparaciones` en una forma distinta de `dos-nombres` y `ciclo-filtro`, con un nombre en `filas` que el programa no
  crea, más de 2, o que no declaren sus dos variantes, cada una con la otra.

### Lo que puede cambiar de una variante a otra

Cada variante válida por separado no basta: comparten la maqueta. Cambian los datos, un índice, una clave, una posición,
un operador o el modo de copiar; pueden convivir listas vacías y con datos, variantes que fallan y que no, y listas de
largo distinto. `validarCapitulo` rechaza, además:

- nombres distintos entre variantes (variables, función o parámetro);
- otro diccionario en alguna variante, o una lista que pase de textos a enteros;
- `expresion` en unas variantes sí y en otras no;
- en `lectura`, índices que dejen la celda «no existe» a los dos lados. Va antes de la lista si el índice es negativo y
  la lista tiene datos, y después en los demás casos. Así, `-4` sobre tres elementos no puede convivir con `3`, ni con
  `-1` sobre `[]`; `-1` sobre tres elementos y `-1` sobre `[]` sí (`e2e/banco/ultimo.ts`);
- una `pausaTras` fuera de los puntos de su forma (apartado 3).

Los demás textos (explicaciones, pistas, anotaciones…) no tienen tope en el validador: su límite es que la página
siga cabiendo, y eso lo dicen las pruebas de navegador al añadir el caso. Los máximos de la tabla no se suman sin más:
que cada texto quepa por separado no asegura que todos quepan a la vez con los datos más largos. Que un texto cabe lo
asegura el ensayo en el banco (apartado 5), y el remedio es un dato: acortar.

Operaciones (`Instruccion` en `src/domain/tipos.ts`):

| `op` | Python |
|---|---|
| `asignar-literal` | `i = -1` |
| `asignar-lista` | `paradas = ["Tunja", "Paipa"]` |
| `repetir` | `resultado = unidades * 3` |
| `convertir-multiplicar` | `resultado = int(unidades) * 3` |
| `leer-indice` | `destino = paradas[i]` |
| `compartir` / `copiar` | `prueba = cupos` / `prueba = cupos.copy()` |
| `escribir-indice` | `prueba[1] = 0` |
| `imprimir` | `print(cupos)` |
| `asignar-diccionario` | `sedes = {"N": (4, 7)}` |
| `leer-clave` | `punto = sedes["S"]` |
| `leer-posicion` | `valor = punto[1]` |
| `para` (con `cuerpo`) | `for minutos in retrasos:` |
| `si` (con `cuerpo`) | `if minutos > 10:` o `if not datos:` |
| `agregar` | `aceptados.append(minutos)` |
| `definir` (con `cuerpo`) | `def promedio(datos):` |
| `devolver-none` | `return None` |
| `devolver-media` | `return sum(datos) / len(datos)` |
| `llamar` | `media = promedio(notas)` |
| `importar` | `import numpy as np` o `import pandas as pd` |
| `crear-arreglo` | `datos = np.array(longitudes)` |
| `crear-matriz` | `energia = np.array([[1, 3, 7], [2, 4, 8]])` |
| `multiplicar` | `resultado = datos * 2` (repite una lista, multiplica un arreglo) |
| `sumar` | `suma = energia.sum(axis=0)` o `energia.sum()` |
| `crear-tabla` | `becas = pd.DataFrame({"beca": letras, "puntaje": puntos})` |
| `comparar-columna` | `mascara = becas["puntaje"] >= 80` |
| `filtrar` | `elegidas = becas.loc[mascara, "beca"]` |

Los ids son `L1`, `L2`… en el orden del código, contando las líneas de los bloques. La sangría la pone el nivel del bloque.

Si tu programa no está en la tabla, eso amplía el motor: la fila en `FORMAS`, un ejemplar en `e2e/banco/`, referencia en
CPython y pruebas, antes de escribir contenido. Una operación nueva necesita además tipo, traza y narración.

## 2. Estructura mínima

```ts
export const miCaso: Capitulo = {
  id: 'mi-caso', titulo: '…', tema: '…', situacion: '…', invitacion: '…', objetivo: '…', conceptos: ['…'],
  terminos: [{ termino: 'append', definicion: '…', lineas: ['L5'] }],
  variantePredeterminada: 'primera',
  variantes: [{
    id: 'primera', version: '01', etiqueta: '…', etiquetaNeutra: 'Versión 1', proposito: '…', consigna: '…',
    instrucciones: [/* L1… */],
    anotaciones: { L1: '…' },
    datosPrevistos: [{ nombre: 'alturas', texto: '[7, 8, 7, 9]' }],
    prediccion: { pausaTras: 'L1', pregunta: '…', pistas: ['…', '…', '…'], evidenciaVisible: '…', comprobacion: '…',
      opciones: [/* … */], respuesta: '…', justificacion: '…', esperado: { salida: '…', excepcion: null, listas: 1 } },
    cierre: { idea: '…', siguiente: null },
    transferencia: { situacion: '…', codigo: ['…'], pregunta: '…', opciones: [/* … */], esperado: '…' },
  }],
  ampliacion: { regla: '…', errorFrecuente: '…', ejemplo: '…' },
  ayudaDocente: ['…'],
};
```

| Campo | Regla |
|---|---|
| `id` (caso y variante) | Corto y estable. El del caso forma parte del enlace y no puede ser una clase CSS ni una cadena de `src/` (los nombres de las formas, como `lectura` o `ciclo`, fallan). El de la variante no puede aparecer como palabra en ningún atributo de la página en autoevaluación: usa uno compuesto y propio |
| `situacion` | Una o dos frases, ciertas en todas las variantes |
| `terminos` | Todo nombre, función, símbolo y excepción que la persona pueda no conocer, y toda palabra técnica que se vea en el caso (también en narración y rótulos), con definición neutral. Define `print()`. Define siempre «excepción» («Ver detalles» muestra la palabra), con el mismo texto que en `src/content`; si alguna variante falla, también el nombre del error, sin `enCodigo`. `lineas` dice en qué líneas se ofrece primero; sin él puede quedar tras «Más términos». `enCodigo` lo limita a los programas que tienen ese texto; no lo uses con algo que cambia entre variantes, como `>=`: dos variantes hermanas dejarían de ofrecer lo mismo antes de resolver (`e2e/fugas.spec.ts`) |
| `invitacion` | Pregunta del índice, sin respuesta |
| `ayudaDocente` | Qué señalar y qué comparar. Se ve en Presentación: no pide predecir, detenerse ni responder |
| `variantes` | El mismo programa con un cambio cada vez; `version` estable, `01`…`NN`, sin relación con el resultado ni con el orden del arreglo |
| `variantePredeterminada` | La que se abre y la de la vista previa del índice. Es siempre la primera del arreglo, tenga la `version` que tenga |
| `anotaciones` | Qué hace cada línea, sin decir su resultado; debe ser cierta en todas sus visitas |

Reglas por variante:

- `etiquetaNeutra` («Versión 1») es la que se ve en autoevaluación: no delata el resultado.
- `proposito` se lee como objetivo al abrir el caso: una frase declarativa que no adelanta el resultado.
- `consigna` y `prediccion.pregunta` se entienden sin haber oído una clase y no delatan el desenlace. Las variantes que
  comparten desenlace incierto usan la misma pregunta.
- Opciones: se recomiendan cuatro (se admiten tres, si no hay una cuarta que enseñe algo), de longitud parecida, una correcta, en posiciones distintas entre variantes. La explicación de cada
  distractor dice qué supone y por qué no se cumple. Las variantes con la misma pregunta ofrecen el mismo número de
  opciones de error (las que dicen que el programa falla o se detiene).
- Pistas: tres, de general a concreta; ninguna da la respuesta.
- Antes de resolver no se dice «lanza», «excepción», «se detiene», el nombre de un error ni la salida (salvo que ya
  esté escrita en los datos o en el código): título, tema, situación, invitación, objetivo, conceptos, definiciones,
  etiqueta, propósito, consigna, anotaciones, pregunta, evidencia y pistas. Las definiciones de «excepción» y de cada
  error son la única salvedad. Tampoco la narración dice «excepción». Se comprueba en lo publicado y en el banco
  (`tests/fugas-contenido.test.ts`); la tarjeta del índice, además, no dice el resultado (`e2e/indice.spec.ts`).
- Con ciclo, `consigna` y `pregunta` caben en dos líneas en un teléfono (unos 55 caracteres): ocupan el mismo sitio, y
  con tres líneas la pregunta, la línea y las marcas no caben juntas en la pausa.
- Con función, `consigna` y `pregunta` caben en una línea a 1280×720: no repitas en ellas la lista de datos, que ya se
  ve. Con 62 caracteres pasó a dos líneas y las ayudas de la pausa quedaron 26 px bajo la barra.
- Con función, `cierre.idea` cabe en una línea a 1280×720 (unos 45 caracteres). La frase que dice la salida ya ocupa dos
  con nombres o resultados largos; con la idea también en dos, el cierre desborda 9 px.
- `cierre.siguiente` encadena las variantes y termina en `null`.
- Ningún cierre, reto ni la ampliación dicen el resultado de otra variante.
- `transferencia`: la misma idea en otra situación, usando solo lo ya visto. `___` es un hueco que completa la opción
  correcta.
- En los textos, «línea 3», no «L3».

`src/content/content.test.ts` comprueba además, en los casos publicados:

- La opción correcta no está en la misma posición en todas las variantes (si hay más de una).
- Entre las opciones de una pregunta, la más larga mide como máximo 1,25 veces la más corta.
- `comprobacion` empieza por «Ejecuta la línea N» seguida de espacio o coma, donde N es la línea que se ejecuta justo
  después de la pausa.
- La opción correcta nombra la clase de la excepción o, si no hay excepción, la última línea de la salida (sin salida,
  el último valor), y ningún distractor la nombra. Si lo impreso es una serie de pandas, nombra sus valores y sus etiquetas, y
  no las de otras filas; sin filas, dice «serie vacía». Con `esperado.en` rige la regla del apartado 3.
- Los textos visibles antes de responder (invitación, situación, consigna, pregunta, evidencia, pistas, etiquetas,
  propósito y ayuda docente) no contienen la respuesta ni «Error», «excepción», «falla» o «se detiene».
- `datosPrevistos` son las entradas que asigna el programa (sin las listas que se llenan con `append`), con el texto
  tal como está escrito en el código.

## 3. Pausa y respuesta esperada

`pausaTras` dice tras qué paso se pregunta. `'L1'` sirve si esa línea se visita una sola vez. Si se repite, di cuál
visita, contando desde 1:

```ts
pausaTras: { linea: 'L3', visita: 3 } // la tercera vez que se ejecuta la línea 3
```

Un punto ausente o ambiguo lanza `ConfiguracionInvalida`. En `e2e/banco/umbral.ts` la pausa cae en el segundo 7.

La pausa es una lista cerrada: solo puede ir donde la pone algún ejemplar (`pausas` en `FORMAS`).

| Forma | Dónde va la pausa |
|---|---|
| `conversion` | tras asignar el texto (L1) |
| `lectura` | tras asignar el índice (L2) o tras leerlo sin error (L3) |
| `dos-nombres` | tras compartir o copiar (L2) |
| `diccionario` | tras crear el diccionario (L1) |
| `ciclo-filtro` | tras crear la lista de resultados (L2) o cuando el `for` toma un dato (L3) |
| `ciclo-salida` | cuando el `for` toma un dato (L2) |
| `funcion` | en la llamada, al entrar en la función (L6, visita 1) |
| `producto` | tras nombrar los datos que se multiplican (L3) |
| `reduccion` | tras crear el arreglo (L2) |
| `tabla-filtro` | tras crear la tabla (L4) |

Se rechaza, entre otros: tras un `return`, al recibir lo devuelto, cuando el `for` se agota y en la línea que falla.

`esperado` es el final del programa: `salida` (todas las líneas impresas, unidas con `\n`; `null` si no imprime nada),
`excepcion` y número de `listas`. Si la pregunta trata de un momento
intermedio, añade `en`, con un punto posterior a la pausa. Solo sirve en la forma `ciclo-filtro`, con la pausa dentro de
una vuelta (L3):

```ts
en: { punto: { linea: 'L3', visita: 4 }, nombre: 'elegidas', texto: '[8]' }
```

En ese caso la prueba de contenido exige que la opción correcta empiece con «Se agrega » o «Se omite », y ninguna otra
con el mismo verbo.

## 4. Comparación y expresión compacta

Solo en las formas `dos-nombres` y `ciclo-filtro`. `comparaciones` va en el capítulo; cada variante que la ofrece la declara con `comparacion: { con, texto }`:

```ts
comparaciones: [{
  variantes: ['mas-de-7', 'desde-7'],          // izquierda, derecha
  rotulos: ['Más de 7', '7 o más'],
  rotulosCodigo: ['> 7', '>= 7'],              // junto a la línea que difiere
  nombre: 'Comparar las dos reglas de trasplante',
  filas: ['altura', 'elegidas'],               // nombres que se tabulan
  desde: { linea: 'L4', visita: 3 },           // disponible a partir de aquí
  retorno: { linea: 'L3', visita: 3 },
  textoRetorno: 'Volver a la tercera medida',
}],
```

`desde` y `retorno` deben existir en las dos variantes y caer en el mismo momento (línea y vuelta), y `desde`, después
de la pausa de ambas (`validarCapitulo` lo comprueba: con menos datos, una visita puede no existir).

`expresion` (opcional, en la variante) muestra dos consultas como una sola expresión, después de resolver. Cada tramo
dice qué selecciona; ejemplo en `src/content/coordenadas.ts`:

```ts
expresion: { intro: '…', tramos: [{ codigo: 'sedes', selecciona: '…' }, { codigo: '["S"]', selecciona: '…' }] }
```

## 5. Añadir el caso, paso a paso

1. Escríbelo en `e2e/banco/`, impórtalo en `e2e/banco/capitulos.ts` y añádelo a su lista. El banco se sirve en `/banco/`
   solo durante las pruebas y nunca llega a `dist/`.
2. En `e2e/casos-banco.ts`, añade su fila a `FILAS`: por variante, las líneas en orden (`v6` es el paso en que la
   línea 6 recibe el valor), la pausa, la salida y el error, escritos a mano. En `tests/contenido-r14.test.ts`, añade su
   fila a `RESULTADOS`. Un caso con ciclo o función necesita además su entrada en `maximoPendiente` (`e2e/apoyo.ts`):
   el máximo de pasos que puede quedar por delante, contados a mano sobre la variante más larga.
3. Ejecuta `npm run typecheck`, `npm test` (ya revisa en el banco las palabras sin clasificar o sin término y las opciones de error),
   `npm run build` y todas las pruebas comunes que recorren el banco:
   `npx playwright test banco matriz fugas celdas dsp2-vista dsp2-r14 dsp2-r15 dsp21 revision11c`
4. Comprueba que nada quede tapado en un teléfono: `npx playwright test matriz -g "lo esencial|al empezar"` (lo mide
   `e2e/matriz.spec.ts`). Si el diagrama o la línea quedan tapados a 320 o 390 px, acorta por este orden: `situacion`,
   `consigna`, `pregunta`, lista. Ejemplo: los máximos de la tabla son un freno y no se cumplen con cualquier dato.
   En `lectura`, una consigna de 66 caracteres no cabe en Linux a 390 px con tres nombres en la lista, ni con la
   situación en un renglón; con una lista más corta sí cabe. En la mezcla `lectura-5` del barrido no bastó la situación:
   hubo que acortar también consigna y pregunta, sin tocar los datos. Lo que cuenta son los renglones, no los
   caracteres (`e2e/banco/barrido.ts`).
   Deja holgura: la fuente cambia entre sistemas, y un texto que ocupa justo un renglón en Windows puede ocupar dos en
   Linux, donde se publica. Haz la última comprobación en Linux.
5. Recórrelo en los tres modos como quien llega solo, en un teléfono y al 140 %: ¿qué intento comprender?, ¿qué cambió?, ¿qué puedo hacer?
6. Para publicarlo, en un mismo cambio: muévelo a `src/content/<id>.ts` (ajusta sus `import`), añádelo al final de
   `capitulos`, quítalo de la lista de `e2e/banco/capitulos.ts` y escribe **a mano** los resultados esperados en las
   tablas de abajo (si salieran del motor, no detectarían un error suyo). `e2e/banco.spec.ts` deja de probarlo solo.
   En el mismo cambio, actualiza en `README.md` la tabla de casos y el recuento («nueve casos con 31 variantes»), y en
   `docs/guia-docente.md` su sección y la tabla que dice qué programa es cada versión.
7. Ejecuta `npm test`, `npm run verify:python` y `npm run e2e`. Los tres necesitan Python 3 con los paquetes de `tools/reference/requisitos.txt`: lo buscan en
   `PYTHON`, `py -3`, `python3` y `python`.

### Barrido de mezclas

`e2e/banco/barrido.ts` forma 31 casos de dos variantes que cruzan los extremos de cada forma (lista vacía, de un
elemento y llena; textos y números cortos y largos; con error y sin él; cada punto de pausa). Los datos van al extremo; los textos son los de su ejemplar y, en una mezcla de cada forma, uno
solo llega al máximo de la forma: los máximos no se suman.
`npm test` comprueba siempre que el validador los admite y que declaran lo que hace CPython
(`tests/barrido.test.ts`). En el navegador solo entran a petición, porque la tanda dura mucho:

```sh
# bash o zsh
DSPL_BARRIDO=1 npx playwright test banco matriz fugas celdas dsp2-vista dsp2-r14 dsp2-r15 revision11c geometria terminos -g "barrido|hermanas|FILAS|forma admitida|de tamaño|guía copia|selectores|contiene nada"
```

```powershell
# PowerShell
$env:DSPL_BARRIDO=1; npx playwright test banco matriz fugas celdas dsp2-vista dsp2-r14 dsp2-r15 revision11c geometria terminos -g "barrido|hermanas|FILAS|forma admitida|de tamaño|guía copia|selectores|contiene nada"; Remove-Item Env:DSPL_BARRIDO
```

Ejecútalo en Linux, como la publicación, cuando cambien
`FORMAS`, `LIMITES`, las medidas o las pruebas comunes. Si una mezcla falla, es un defecto del producto o de la prueba,
o la mezcla se rechaza en el validador: no se quita del barrido.

### Clasificar una palabra nueva

`npm test` lee todo lo que ve el estudiante y falla si una palabra no está clasificada (`sin clasificar: x`)
o si su término falta en el caso (`sin término: x`). También revisa que cada signo y palabra del código tenga término.

1. Pregúntate si la entiende, en ese sentido, quien nunca programó. Si dudas, es técnica.
2. Primero intenta escribirlo con palabras corrientes («línea» en vez de «sentencia»).
3. Si es corriente, añade la forma exacta, en minúsculas, a `COMUNES` de `tests/vocabulario.ts`.
   Cada plural o conjugación es una forma aparte.
4. Si es técnica, añade la forma a un grupo de `TECNICAS` y pon en `terminos` del caso uno de sus términos.
   El nombre o la definición de ese término debe usar una forma del grupo.

Los nombres y textos entre comillas del programa no se clasifican. Un signo nuevo se añade a `SIMBOLOS` en
`tests/contenido-r14.test.ts`.

### Archivos de prueba obligatorios

Un programa con bloques, diccionario o función:

| Archivo | Qué añadir |
|---|---|
| `tools/reference/bloques.py` | Una entrada por variante en `PROGRAMAS` |
| `tests/fixtures/matriz-dsp2.json` | Una fila por variante, escrita a mano |
| `tests/fixtures/referencia-cpython-dsp2.json` | La copia de CPython, regenerada: `python tools/reference/bloques.py > tests/fixtures/referencia-cpython-dsp2.json` |
| `tests/detalle-dsp2.test.ts` | `ESPERADO`: una entrada por variante, con una fila por paso. La prueba exige que estén todas |
| `tests/contenido-r14.test.ts` | `RESULTADOS`: por variante, las frases que darían su resultado en otra variante |

Un programa lineal con las operaciones de DSP-1 usa en su lugar `tools/reference/referencia.py`,
`tests/fixtures/matriz-dsp1.json` y `tests/fixtures/referencia-cpython.json`, además de una entrada por variante en
`tests/detalle.test.ts` y la fila de `RESULTADOS`. La copia de CPython se regenera igual:
`python tools/reference/referencia.py > tests/fixtures/referencia-cpython.json`.

En las dos matrices, `predeterminada` es `true` en una sola fila de cada caso, la de `variantePredeterminada`.
`ACORDADO`, en `tests/fugas-contenido.test.ts`, es opcional: fija las opciones y pistas de los casos que lo piden.

Un programa con NumPy o pandas usa `tools/reference/datos.py`, `tests/fixtures/matriz-dsp3.json` (con la procedencia de cada valor) y
`tests/fixtures/referencia-datos-dsp3.json`, una entrada en `ESPERADO` de `tests/motor-dsp3.test.ts` y la fila de `RESULTADOS`. La
copia se regenera con `python -E -P -B tools/reference/datos.py > tests/fixtures/referencia-datos-dsp3.json`.

Guarda las copias de CPython en UTF-8, con Git Bash o PowerShell 7 (PowerShell 5 escribe UTF-16).

Tablas de navegador, escritas a mano:

| Archivo | Qué añadir |
|---|---|
| `e2e/apoyo.ts` | `VERSIONES`, una por variante; `maximoPendiente`, si sus pasos no son sus líneas |
| `e2e/contrato.ts` | `TITULOS`, `INVITACIONES`, `SITUACIONES` y `TERMINOS`, una por caso; `ETIQUETAS`, `SIGUIENTE` y `RETO_CORRECTA`, una por variante |
| `e2e/dsp2.spec.ts` | `SECUENCIAS`, una por variante; `DELATA`, una por caso |
| `e2e/dsp2-r14.spec.ts` | Con ciclo o función, `MARCAS`: una fila por paso de cada variante |
| `e2e/dsp2-vista.spec.ts` | Con ciclo, `SENALES`: una fila por paso de cada variante (también el 0), con una columna por señal que el ciclo tenga |
| `e2e/detalle.spec.ts` | Solo programas lineales de DSP-1: `ROTULOS`, una por variante |

El reto de transferencia se lee del contenido: `verify:python` lo ejecuta sin más filas.

Si en el teléfono el diagrama no cabe sobre la barra en el paso 0, acorta la situación o los datos de entrada, no la letra.
