# Sistema de diseño

Reglas vigentes de la interfaz. El porqué y el detalle de estados están en [docs/diseno-1.2.md](docs/diseno-1.2.md); si algo difiere, corrige ambos.

Cada pantalla debe responder tres preguntas: **¿Qué estoy intentando comprender? ¿Qué cambió al ejecutar esta instrucción? ¿Qué puedo intentar ahora?**

## Jerarquía

Orden único en DOM, lectura y móvil:

| Zona | Responde a | Componente |
|---|---|---|
| Cabecera: volver, título, variante, Ayuda, Opciones | Dónde estoy | `Cabecera` |
| Pregunta vigente, situación, datos, términos | Qué intento comprender | `ZonaPregunta`, `Terminos` |
| Programa, con la línea ejecutada | Qué se ejecutó | `Codigo` |
| Memoria, salida y notas | Qué cambió | `Escenario`, `Lista`, `Notas` |
| Panel según la fase | Por qué, y qué intento | `PanelFase`, `PanelPregunta`, `PanelRespuesta`, `PanelCierre`, `Reto` |
| Detalles, plegado | Para profundizar | `Detalles` |
| Barra | Qué puedo hacer ahora | `Barra` |

- La pregunta aparece una sola vez.
- Hay **una** acción principal por estado, siempre en la barra. Lo demás es botón secundario o enlace. Ningún estado termina en un botón inactivo.
- El color nunca es la única señal: lo acompaña un rótulo («nuevo», «lee», «cambió 1 → 0»).

## Estados de estudio

Los decide `faseDe` y la acción principal, `principalDe` (`src/domain/estudio.ts`). La interfaz no deduce estados por su cuenta.

| Fase | Panel | Acción principal |
|---|---|---|
| `inicio` | Qué vas a lograr y qué observar | Ejecutar línea 1 |
| `avance` | Qué ocurrió y por qué | Ejecutar línea N |
| `pregunta` | Opciones, pista, «Ver explicación» | Comprobar mi respuesta (o «Ir a las opciones» si no se ven). En Presentación, Ejecutar línea N |
| `respuesta` | Elección, causa, qué hizo la línea ya ejecutada, qué observar, volver a intentar | Ejecutar línea N |
| `cierre` | Idea clave, reto, volver a intentar, otro caso | La variante siguiente, o «Elegir otro caso» (o «Ver la idea clave» si no se ve) |

Antes de responder, nada de lo visible, del nombre accesible ni del DOM anticipa el resultado.

## Variables

En `:root` de `src/ui/estilos.css`. Usa la variable, no el valor.

| Función | Variable | Valor |
|---|---|---|
| Fondo, superficie, hueco | `--fondo`, `--superficie`, `--hundido` | `#080c12`, `#111925`, `#03060a` |
| Texto, texto secundario | `--texto`, `--secundario` | `#f5f7fa`, `#b6c4d4` |
| Borde, línea suave | `--borde`, `--linea-suave` | `#5f738c`, `#243246` |
| Acción y lectura | `--accion`, `--lectura` | `#4fd8ee` |
| Nuevo, cambiado, acierto | `--cambio` | `#62dc98` |
| Predicción y aviso | `--aviso` | `#ffc456` |
| Excepción | `--fallo` | `#ff8589` |
| Espacio | `--e1`…`--e7` | 4, 8, 12, 16, 24, 32, 48 px, escalados con `--u` |
| Margen de página | `--margen` | 12 a 24 px |
| Letra | `--texto-pregunta`, `--texto-cuerpo`, `--texto-codigo`, `--texto-auxiliar` | 20, 16, 17, 14 px en 1280×720; mínimos 18, 14, 14, 12 |
| Zona táctil | `--toque` | 44 px o más |
| Radio | `--radio` | 8 px |

El contenedor fija la separación con `gap`; los hijos no llevan márgenes externos. Texto normal con contraste de 4,5:1 o más.
Tamaño de texto (85 a 140 %): `--k` multiplica toda la letra, también la del diagrama.

## Reorganización

El caso es un contenedor (`caso`) y se mide en `em` de su propia letra: ampliar el texto reorganiza igual que estrechar la ventana.

| Ancho | Composición |
|---|---|
| 56em o más | Dos columnas, 5/12 y 7/12: programa y panel, memoria |
| Menos de 56em | Una columna. En la barra solo quedan fijos Retroceder, la acción principal y el contador |
| Menos de 40em | Programa recogido a la línea ejecutada y la siguiente, con «Ver las N líneas» |
| Menos de 26em | Retroceder solo con icono |

Escritorio (1280×720) y móvil (390×844):

```text
┌ Volver · Título ───── Variante Ayuda Opciones ┐   ┌ Volver     Ayuda Opciones ┐
│ Pregunta vigente          Situación y datos   │   │ Título · Variante         │
│ ¿Qué significa? [..][..]                      │   │ Pregunta vigente          │
│ ┌ Programa ──────┐ ┌ En memoria ────────────┐ │   │ [¿Qué significa?]         │
│ │ ▶ línea 2      │ │  cupos ──▶ [2][1][3]   │ │   │ Programa: 2 líneas        │
│ └────────────────┘ │  prueba ─┘             │ │   │ En memoria                │
│ ┌ Panel ─────────┐ │                        │ │   │ Salida                    │
│ │ según la fase  │ │  Salida · notas        │ │   │ Panel · Detalles          │
│ └────────────────┘ └────────────────────────┘ │   │ Reiniciar Reproducir Paso │
│ Retroceder [PRINCIPAL] Línea 2 de 4   …       │   │ ◀ [PRINCIPAL] Línea 2 de 4│
└───────────────────────────────────────────────┘   └───────────────────────────┘
```

Si falta espacio, por este orden: se plega lo auxiliar, se apila, se envuelve el texto y, al final, se desplaza la página en vertical.
Nunca se reduce la fuente, se corta contenido, se oculta un desborde ni se desplaza la página en horizontal.
El diagrama y la salida no cambian de sitio entre pasos (en una columna, desde la línea 1, cuando se recoge la situación): las medidas se reservan con los datos de todas las variantes (`src/ui/medidas.ts`).

## Foco y entrada

- Foco visible en todo control. Ningún elemento enfocado queda bajo la barra.
- Resolver lleva el foco a la explicación; reintentar, cambiar de variante o de vista, a la pregunta; cerrar un diálogo, al botón que lo abrió.
- La página no se desplaza sola al ejecutar una línea. Si el cambio no se ve, la barra ofrece «Ver qué cambió».
- Una tanda de pulsaciones seguidas sobre la acción principal solo repite la acción con la que empezó: no encadena comprobar con ejecutar, no cruza la
  predicción ni cambia de ejercicio. Para otra acción hay que parar: medio segundo con el dedo,
  el plazo de doble clic del sistema con el ratón (`VistaCaso`, `src/ui/doble.ts`). Con teclado, cada Intro cuenta como una decisión; solo se ignora la tecla mantenida. Cambiar de ejercicio exige además
  que la acción lleve 700 ms ofrecida.
- Todo funciona con teclado, con toque y con movimiento reducido.

## Decisión, componente, prueba y ejemplo

| Decisión | Componente | Prueba | Ejemplo |
|---|---|---|---|
| Estados y acción principal | `src/domain/estudio.ts`, `Barra` | `tests/estudio.test.ts`, `e2e/estudio.spec.ts` | Cualquier caso |
| No anticipar la respuesta | `src/content/`, `Escenario`, `Detalles` | `tests/fugas-contenido.test.ts`, `e2e/fugas.spec.ts` | `indices`, las cuatro variantes |
| Reorganización y texto ampliado | `estilos.css` (`caso`) | `e2e/matriz.spec.ts`, `e2e/incidencias.spec.ts` | `referencias` a 390×844 y 140 % |
| Diagrama por datos | `medidas.ts`, `Escenario` | `e2e/banco.spec.ts` | `e2e/banco/` |
| Gestos sobre una acción que cambia | `VistaCaso`, `doble.ts` | `e2e/candidata1.spec.ts` | `indices`, índice -1 |
| Comparación | `Comparador`, `TablaComparacion` | `e2e/comparacion.spec.ts` | `referencias`, índice 1 |
| Caso nuevo sin código propio | `src/content/tipos.ts` | `e2e/banco.spec.ts` | `e2e/banco/ejemplo.ts` |

## Añadir un patrón

Primero, busca un componente de la tabla. Si ninguno sirve: escribe aquí el motivo, usa las variables, no añadas CSS por capítulo y añade una prueba que recorra el catálogo y el banco.
