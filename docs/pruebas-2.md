# Pruebas · DSP-2

Contrato: `diseno-2.md` (§9 prevalece). Resultados: `informe-2.md`. Aquí, lo que cambió de alcance.

## Cómo se ejecuta

Las órdenes de `CLAUDE.md`. `npm test` y `npm run verify:python` necesitan Python 3. El barrido de combinaciones no entra en la suite normal: su orden, para sh y PowerShell, está en `guia-caso.md`.

Dos pasadas a la vez necesitan cada una su `E2E_DIST`, `E2E_BANCO` y `E2E_PORT`: si comparten `dist/`, una puede probar lo que compila la otra.

## Garantías sustituidas

| Prueba | Antes | Ahora | Deja de cubrir |
|---|---|---|---|
| `regresiones`, R1-2 | Toda frase con `n - 1` dice «longitud menos uno» | También vale definir `n` en la misma frase | Una afirmación falsa que lleve esa definición |
| `content.test`, R1-2 | Glosario y error frecuente avisan de la lista vacía | Dicen «longitud menos uno» | Que esos dos textos avisen de la lista vacía |
| `matriz`, lo esencial a 390×844 | Diagrama entero a la vista | En diccionario, ciclo y función, su comienzo; el resto lo mide `dsp2-vista` (R13) | Diagrama entero sin desplazar en esas formas |
| `matriz` y `enlaces`, opciones | Exactamente cuatro | Las que declara el contenido; cuatro obligatorias en los seis casos | Que un caso futuro tenga cuatro: se admiten tres |
| `matriz`, celdas en una fila | Todas las formas | Solo las compuestas | Las de una o dos listas, que pasan a columna por diseño |
| `fugas`, variantes hermanas | Mismo tamaño salvo la lista vacía | Lo que se ve distinto en pantalla puede medir distinto (R17.2) | Diferencias de tamaño en esas líneas y datos |
| `fugas`, hermanas en la pausa | Se comparaban todas | Solo las que ejecutaron las mismas líneas; las demás, en el paso 0 | Fugas por memoria o historial entre ellas |
| `fugas`, nombres de error | Todos los textos y atributos | Se apartan las opciones y los botones de términos | Una fuga que solo esté ahí |
| `fugas-contenido` | Un resultado solo si está en los datos | También si está escrito en el código | Un resultado que coincida con un literal del código |
| `preguntas` y `content.test`, literales | Prohibidos en todos los casos | Solo en los tres de DSP-1; las palabras de error, en todos | Esos literales en casos nuevos |
| Deslizador | Máximo igual al número de líneas | Tabla escrita a mano; en `variantes` con ciclos, al menos los pasos | El máximo exacto en `variantes` con ciclos |
| `indice` | Toda la página sin resultados | Cada tarjeta, sin su salida ni nombres de error | El texto fuera de las tarjetas |
| `banco`, sin selectores por caso | Sin excepciones | Se aparta `indices: nombresDeIndice(c)`, que es un nombre de dato | Esa línea |
| `banco`, `dist/` sin el banco | Buscaba un ejemplo | Busca todos, salvo textos que también están publicados | Esos textos compartidos |
| Barra constante | — | Hasta 360 px y hasta el penúltimo paso | Por encima de 360 px y el último paso pueden variar |

En las pruebas de hermanas y en R1-10 el plazo máximo creció con el número de comparaciones. No se ampliaron otros plazos ni tolerancias.

## Alcance parcial

En el banco, `matriz` usa tres ventanas, `revision11b` solo 1280 y `revision11c` solo la fuente del sistema. La recarga en cada paso se prueba en una variante por forma, las de `KeyError` y el banco.
