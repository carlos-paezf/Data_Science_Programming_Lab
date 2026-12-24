# Cómo añadir un caso

Un caso es un objeto `Capitulo` (`src/content/tipos.ts`) en su propio archivo, `src/content/<id>.ts`, añadido a la lista `capitulos`. No lleva CSS, componentes ni condiciones propias: el diagrama, las
medidas, los paneles, los términos y la navegación salen de los datos. Ejemplo mínimo, fuera del catálogo publicado: `e2e/banco/ejemplo.ts`. Cópialo y cámbialo. No uses las funciones internas de `capitulos.ts`: solo redactan los tres casos actuales.

## 1. Comprueba que el motor lo admite

Programas de tres o cuatro líneas, sin repetir ninguna, y como mucho dos listas. Usa hasta tres elementos por lista: el motor admite más, pero la maqueta solo está comprobada con tres.
Fuera del caso «Tipos», `e2e/preguntas.spec.ts` da por hecho que hay una lista de tres; un caso sin listas exige adaptar esa prueba. Operaciones (`src/domain/tipos.ts`):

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

Si necesitas otra operación, eso es una ampliación del motor: tipo, traza, narración, referencia en CPython y pruebas, antes de escribir contenido.

## 2. Escribe el capítulo

| Campo | Regla |
|---|---|
| `id`, `titulo` | `id` corto y estable: forma parte del enlace |
| `tema`, `conceptos` | El índice agrupa por tema si hay más de uno; los conceptos salen en la tarjeta |
| `situacion` | Una o dos frases, ciertas en todas las variantes |
| `terminos` | Todo nombre, función, símbolo y excepción que la persona pueda no conocer. Definición neutral: no anticipa el resultado |
| `invitacion` | Pregunta del índice, sin respuesta |
| `objetivo` | Qué se podrá hacer al terminar |
| `variantes` | Mismo programa con un cambio cada vez; `version` única y estable, sin relación con el resultado |
| `variantePredeterminada` | `id` de la variante con la que se abre |
| `ayudaDocente` | Sugerencias para quien proyecta |
| `ampliacion` | Regla, error frecuente y ejemplo; solo se ven después de responder |

## 3. Escribe cada variante

- `id`, `version`, `etiqueta` y `etiquetaNeutra` («Versión 1», la que se ve en autoevaluación: no delata el resultado).
- `instrucciones`; `anotaciones`, qué hace cada línea sin decir su resultado; `datosPrevistos`, los datos de entrada escritos como en Python.
- `consigna` y `prediccion.pregunta`: se entienden sin haber oído una clase y no delatan el desenlace.
- `prediccion.pausaTras`: la línea anterior a la que se predice.
- `prediccion.opciones`: tres o cuatro, de longitud parecida. La explicación de cada distractor dice qué supone y por qué no se cumple.
- `prediccion.pistas`: de general a concreta; ninguna da la respuesta.
- `cierre.idea`: una frase que sirva fuera del ejemplo. `cierre.siguiente` encadena las variantes y termina en `null`.
- `transferencia`: la misma idea en otra situación, usando solo lo ya visto en esa variante. `esperado` se contrasta con CPython.
- `comparacion`: solo entre dos variantes que difieren en asignar una lista o usar `copy()`.

En los textos, «línea 3», no «L3».

## 4. Comprueba en el banco

1. Escríbelo en `e2e/banco/` e impórtalo en `e2e/banco/capitulos.ts`. El banco se sirve en `/banco/` solo durante las pruebas y nunca llega a `dist/`.
2. `npm run typecheck` señala los campos que falten. `npm test` todavía no lo ve.
3. Añade a `e2e/banco.spec.ts` un recorrido como el del ejemplo y ejecuta `npm run build` y `npx playwright test banco`.
4. Recórrelo como quien llega solo, en un teléfono y al 140 %: ¿qué intento comprender?, ¿qué cambió?, ¿qué puedo hacer ahora?

## 5. Publícalo en el catálogo

En un mismo cambio, para que ninguna comprobación quede a medias:

1. Mueve el archivo a `src/content/<id>.ts`, añádelo al final de la lista `capitulos` y quítalo del banco.
2. Añade los resultados escritos a mano. Si salieran del motor, no detectarían un error suyo:

   | Archivo | Qué añadir |
   |---|---|
   | `tools/reference/referencia.py` | Una fila por variante, al final de `PROGRAMAS` |
   | `tests/fixtures/matriz-dsp1.json` | Una fila por variante |
   | `tests/fixtures/referencia-cpython.json` | Se regenera: es la salida de `python tools/reference/referencia.py`, guardada en UTF-8 (con Git Bash o PowerShell 7; PowerShell 5 la guarda en UTF-16) |
   | `src/domain/traza.test.ts`, `tests/detalle.test.ts` | Una entrada por variante |
   | `e2e/detalle.spec.ts` | `ROTULOS`, una entrada por variante |
   | `e2e/apoyo.ts` | `VERSIONES`, una fila por variante |
   | `e2e/contrato.ts` | `TITULOS`, `INVITACIONES`, `SITUACIONES` y `TERMINOS`, una por caso; `ETIQUETAS`, `SIGUIENTE` y `RETO_CORRECTA`, una por variante |

   El reto de transferencia se lee del contenido: `verify:python` lo ejecuta sin más filas.
3. Ejecuta `npm test` (respuestas que no coinciden con la traza, opciones que delatan por longitud, cadenas rotas, textos que anticipan),
   `npm run verify:python` y `npm run e2e`.

Si en el teléfono el diagrama no cabe sobre la barra en el paso 0, acorta la situación o los datos de entrada, no la letra.
