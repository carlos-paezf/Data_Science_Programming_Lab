# Diseño de DSP-2.1 · Presentación por defecto con explicación continua

Base: `861b2ff`. Este documento prevalece sobre `diseno-1.2.md`, `diseno-2.md` y `DESIGN.md` en lo que toca a Presentación.
Estudiar y Autoevaluarme no cambian, salvo donde se dice.

## 1. Los tres modos

| | Presentación (`presentacion`) | Estudiar (`exploracion`) | Autoevaluarme (`evaluacion`) |
|---|---|---|---|
| Se abre | por defecto | enlace u Opciones | enlace u Opciones |
| Fases | `inicio`, `avance`, `cierre` | más `pregunta` y `respuesta` | igual que hoy |
| Pregunta, opciones, pistas, reto | nunca, ni en el DOM | sí | sí |
| Explicación | todo lo necesario, en cada paso | la de hoy, tras responder | la de hoy, tras responder |
| Almacén | no lee, guarda, borra ni reemplaza | guarda | guarda |

`MODO_POR_DEFECTO: ModoId = 'presentacion'` se define una vez en `src/domain/sesion.ts`; lo usan `crearSesion` y `analizarRuta`.

## 2. Rutas y progreso

- P1. `#/caso/x` y `#/caso/x?v=01` abren Presentación en el paso 0, detenida. La dirección se reescribe con `modo` y `v`.
- P2. `versionExplicita` desaparece: solo existía para que la tarjeta del índice empezara de nuevo, y ahora abre Presentación.
- P3. `persistir` no hace nada en Presentación. `Almacen.borrar` queda sin uso y se elimina.
- P4. Al pasar a Presentación se conservan variante y paso, se detiene la reproducción y la sesión queda sin rastro de práctica:
  `resolucion: 'pendiente'`, `opcionElegida: null` y `pistas: 0`.
- P5. **Un intento por caso, versión y modo** (Estudiar o Autoevaluarme). Sustituye al intento único por caso de DSP-1.2 y a su
  `origen`: con uno solo, cada regla para no perder una respuesta trasladaba la pérdida a otro recorrido.
  **Empezar o retomar una práctica** es una sola función pura que usan los enlaces, el cambio de modo, el selector de versión y
  «Volver a estudiar». Recibe caso, versión, modo y lo guardado del caso:
  1. hay intento de esa versión y modo → se recupera entero;
  2. en otro caso, inicio normal del modo. Nunca `vista` ni `comprobada` por haber visto la demostración.
- P6. «Volver a estudiar» abre Estudiar de **la versión que se ve**, también tras recargar o cambiar de versión. Si esa
  versión no tiene estudio, sigue desde la autoevaluación que se deja, como en DSP-1.2: resuelta, con su respuesta; sin responder,
  en la pausa y sin opción ni pistas. Vale igual para el cambio de Autoevaluarme a Estudiar en Opciones. Las acciones `modo`, `variante` y
  `volver-a-estudiar` llevan lo guardado; el reductor sigue siendo puro. En Presentación ni siquiera se lee.
- P7. Practicar otra versión u otro modo no reemplaza nada, y presentar tampoco. Un intento solo cambia por lo que la persona hace
  en él: avanzar, elegir, pedir pistas, comprobar, reintentar o reiniciar. Invariante: ninguna secuencia de enlaces, selector,
  modos, «Volver a estudiar», Atrás, Adelante y recargas pierde una respuesta comprobada, sin excepciones.
- P7b. Lo guardado con el formato anterior en una pestaña abierta se convierte al leerlo; el `origen` pasa a ser el estudio de
  su versión. Lo no válido se descarta entrada por entrada, sin perder las demás.

## 3. Sesión

- P8. Se eliminan `pausarEnPrediccion` y la acción `pausar-en-prediccion`. `tic` solo se detiene en el límite.
- P9. `faseDe` en Presentación: 0 → `inicio`; último paso → `cierre`; resto → `avance`.
- P10. `resuelta` es verdadero en Presentación: no hay nada que proteger. El máximo del deslizador, la ayuda y los detalles no
  cambian al cruzar el antiguo punto.
- P11. `puntoPrediccion` no cambia.

## 4. Explicación de cada paso

`Narracion` gana tres campos, escritos por clase de operación en `src/domain/narracion.ts` con los valores de la traza:

```ts
readonly razon: string | null; // el porqué que `frase` no dice; null si ya lo dice
readonly memoria: string;      // qué cambió o se mantuvo en memoria
readonly consola: string;      // qué cambió o se mantuvo en la salida
```

`src/domain/explicacion.ts` ofrece lo que se muestra, se anuncia y se cronometra:

```ts
export interface Explicacion { frase: string; razon: string | null; matiz: string | null; memoria: string; consola: string }
export function explicacionDe(capituloId: string, varianteId: string, cursor: number): Explicacion | null; // null en el paso 0
export function textoDe(e: Explicacion): string; // todo seguido, en el orden en que se ve
```

- P12. `razon` no repite la frase. Qué debe quedar dicho:

| Operación | Razón |
|---|---|
| Asignar un valor, crear lista, compartir, copiar, definir, agotar | `null` si la frase ya lo dice |
| Repetir texto | una cadena de dígitos no se convierte sola |
| Convertir | bien: se multiplican dos enteros; mal: `int()` exige que todo el texto represente un entero |
| Leer o escribir por índice | válido: se cuenta desde 0, o la cuenta con sus números si es negativo; no válido: las posiciones que hay (índice no negativo), el rango válido (negativo) o que no hay posiciones; al escribir, que asignar por índice no añade |
| Consultar por clave | va una clave, no una posición; si falta, qué claves hay y que Python no elige otra |
| Consultar posición de tupla | como al leer por índice: se cuenta desde 0; si falta, las posiciones que hay o el rango válido |
| Tomar | `for` toma los elementos en orden, uno por vuelta |
| Comparar | con igualdad, si el signo la incluye o no; sin igualdad, `null` |
| Comprobar vacía | cómo cuenta una lista vacía o con elementos, y que `not` da lo contrario |
| Agregar | cambia la misma lista |
| Llamar | la función recibe la misma lista, sin copiarla |
| Devolver | con división, de dónde salen la suma y la cantidad, y que `/` da un número con decimales; sin ella, entrega el valor a la línea que llamó y no lo muestra |
| Recibir | los nombres de la función dejan de existir |
| Imprimir | cómo muestra ese tipo; mostrar no cambia el dato |

- P13. `memoria` y `consola` dicen siempre algo, también «sin cambios» o «sigue vacía». Al comparar en un ciclo, `memoria` dice que la
  lista que recibe los `append` sigue en su valor; si la condición se cumple, que cambiará al ejecutar `append`, no al comparar.
  Al imprimir, que el valor guardado no cambia y qué es. Con excepción, qué no se creó o no cambió.
- P14. Nada de un paso futuro: ni valores ni desenlaces que la traza aún no haya mostrado.
- P15. `matiz` es la parte de la justificación propia del caso que el motor no puede deducir (por ejemplo, que el número leído es la
  posición vertical). Es un dato opcional de la variante, `demostracion?: { tras: PuntoTraza; texto: string }`, con el punto
  posterior a la pausa. Lo valida `validarCapitulo`. No se copia lo que la narración ya dice.
- P16. En la interfaz: «Qué ocurrió» con frase, razón y matiz; debajo, «Memoria:» y «Salida:» (así se llama la zona en pantalla); después,
  «Sigue». La espera de la reproducción se calcula con `textoDe`. La región viva anuncia ese mismo texto en los
  pasos dados por la persona y en el último, precedido del estado final («Programa terminado»). Durante la reproducción calla, como
  hasta ahora: los anuncios se pisarían.
- P17. Al pausar, retroceder o saltar, se ve la explicación del paso visible.

## 5. Interfaz en Presentación

- P18. `ZonaPregunta`: situación, datos, términos y, en el lugar de la pregunta, `variante.proposito`. La región se llama «Objetivo». La
  reserva de alto se hace solo con los propósitos. Recibe el foco igual que la pregunta.
- P19. `inicio`: solo «Qué observar». El objetivo ya está arriba.
- P20. `cierre`: explicación completa, «Idea clave», «Ver más» (regla, error frecuente y ejemplo), navegación y expresión. La
  expresión se lee entera sin pulsar: su introducción y una lista ordenada con cada tramo del código junto a lo que selecciona,
  sin botones. Sin reto y sin «Volver a intentar».
- P21. Ayuda: el objetivo es `variante.proposito`; sin la frase «aparecen después de la predicción».
- P22. Ayuda docente: qué señalar y cómo recorrerlo, sin pedir predicciones, pausas ni respuestas.
- P23. Opciones: Presentación, Estudiar, Autoevaluarme, en ese orden. Presentación: «Sigue la ejecución y lee la explicación de cada paso.»
- P24. Índice: «Sigue el programa paso a paso y observa cómo cambian los datos. Para practicar, elige Estudiar en Opciones.»
- P25. Una columna: tras un paso, dado o reproducido, deben verse las marcas del diagrama y el comienzo de «Qué ocurrió»; si caben,
  también la línea activa. Un solo desplazamiento, el mínimo, sin mover el foco, en todas las formas. Orden: explicación entera
  con todas las marcas; entera con las que quepan; si no cabe entera, su comienzo con las que quepan. Reproducir/Pausar está siempre a
  la vista, en la barra fija. Si durante la reproducción la persona desplaza la página o abre algo del contenido, la página deja de
  seguir los pasos hasta que vuelva a usar los controles.
- P26. A 1280×720 y 100 %, la explicación, el diagrama y la barra se ven sin desplazar en todos los pasos. Los controles no se mueven entre pasos.
- P27. Sin ramas por identificador de caso y sin ocultar la práctica con CSS: no se monta.
