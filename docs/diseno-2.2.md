# Diseño de DSP-2.2 · Identidad visual

Base: `d81acf5`. Cambia el aspecto del índice y del simulador; no cambia modos, rutas, progreso, traza ni explicaciones.
Las reglas de uso están en [DESIGN.md](../DESIGN.md), «Identidad visual» y «Variables». Aquí, el porqué.

## Qué se adoptó

El lenguaje de Data Visual Lab: fondo casi negro, paneles con borde fino, cian para lo activo y verde para abrir o para lo hecho.
Solo se toma la pila tipográfica: no hay fuentes ni paquetes nuevos. Si `Inter` o `JetBrains Mono` no están instaladas, se usa la del sistema.

## Decisiones

- V1. **Los nombres de las variables se conservan y cambian sus valores.** Se añaden las que faltaban (`--superficie-2`, `--borde-panel`,
  `--sobre`, `--accion-tenue`…) y desaparecen `--cian`, alias de `--accion`, y `--hundido`, que pasa a `--fondo`.
- V2. **Cian significa activo, foco o lectura.** Las funciones del código pasan a azul y las palabras clave a violeta para no competir con la línea activa.
  El foco pasa de ámbar a cian; el ámbar queda para predicción y aviso.
- V3. **La tarjeta entera es el enlace.** Antes el enlace era el título, extendido con un pseudoelemento. Se nombra con el título y se describe con
  la pregunta, para que un lector de pantalla no lea el código y las etiquetas en cada salto.
- V4. **El ejemplo son una o dos líneas del programa** (`vistaPrevia.ts`, una regla por forma, sin mirar el caso). Ya no se dibujan celdas con posiciones.
  «= ?» acompaña solo a una expresión suelta; tras una asignación completa no se escribe.
- V5. **Sin estado «Disponible».** Todos los casos lo están: repetirlo no informa. El verde queda en el borde y en «Abrir simulación».
- V6. **La línea activa lleva icono, borde, fondo y el rótulo «activa».** El rótulo va en la fila de la nota, bajo el número, donde no había nada:
  no estrecha el código ni cambia el alto. Donde no hay nota (Autoevaluarme sin responder y la comparación) queda el icono.
  La próxima y la que sigue van con trazo discontinuo y neutro.
- V7. **El borde de Programa y Memoria se pinta hacia dentro** (`outline`): no ocupa sitio. A 1280×720 cada paso cabe sin desplazar y un borde
  corriente gastaría ese margen.
- V8. **La cabecera del caso baja de 53 a 47 px**; parte de lo ganado separa el objetivo. En teléfono «Volver al índice» y los botones comparten fila si caben.
- V9. **La barra sigue en el flujo y pegada abajo.** Reserva su alto, y lo que recibe el foco se detiene sobre ella (`--barra`). Los botones
  conservan 44 px, no los 34 de la referencia, porque es el mínimo táctil del proyecto.
- V10. **El contador sigue junto a la acción principal**, no bajo la línea de tiempo: allí daría otro renglón a la barra. En mono de 12 px y con
  13em reservados cabe siempre en un renglón a 1280×720. La barra son tres grupos separados por una línea: avanzar, reproducir y recorrido.
- V11. **Un solo encabezado pequeño, `Rotulo`,** para temas y paneles. «Programa en Python» vuelve a verse al proyectar. Dentro de «Ver detalles» los
  encabezados siguen sin versalitas: `text-transform` cambia lo que recibe el lector de pantalla («CONTADORES») y R15 compara esos textos.
- V12. **La salida es una consola dentro de Memoria:** franja con su rótulo y, debajo, lo impreso. A 1280×720 mide 50 px y antes 34; los 16 px los cede
  la ampliación del diagrama (en `demoras`, de 1,34 a 1,28) y sigue sin desplazarse nada. Conserva su reserva de renglones.
- V13. **El panel de fase lleva filete cian en los tres modos.** Lo que distingue la predicción es su rótulo ámbar, no el borde.
- V14. **El índice deja ver las tarjetas pronto.** Cabecera de 77 px en escritorio; en teléfono, marca, título y «Acerca» en una fila y la primera tarjeta
  a 196 px. La orientación y cómo practicar van en una nota bajo la cabecera. «Acerca» no se mueve al abrirse.
- V15. **Límite conocido, heredado de DSP-2.1:** si el alto de la página tiene decimales, al llegar al final la barra se separa del borde hasta
  medio píxel. Se probó a recortar la página en vertical y se descartó: tapaba el recorrido en una columna y la auditoría lo da por texto recortado.
- V16. **El rótulo de la acción principal cabe en dos renglones también con DejaVu,** la fuente habitual en Linux. «Probar con tres paradas y el índice 0»
  ocupaba tres por 3 px y la barra pasaba de 44 a 54,5 px (ya ocurría en DSP-2.1). El botón conserva su ancho; su relleno lateral baja de 12 a 8 px.

## Qué no se copió

La franja de explicación a todo el ancho: tiene su aspecto, pero sigue bajo el programa, porque a todo el ancho quitaría alto al diagrama. Tampoco los
grupos de velocidad y tamaño en el pie: siguen en Opciones.

## Comprobación

`e2e/dsp22.spec.ts` recorre el catálogo y el banco. Capturas: `node tools/capturas.mjs <carpeta>`; antes y después, en `evidencias/dsp-2.2/`.
