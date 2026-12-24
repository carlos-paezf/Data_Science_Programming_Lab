# Matriz de pruebas · DSP-1.2

> Análisis previo a escribir las pruebas (inventario de la suite 1.1 frente al contrato). No describe el estado actual: ver `pruebas-1.2.md`.

Fuentes: §1 a §5 de `docs/diseno-1.2.md` y los 21 archivos `e2e/*.spec.ts`. No se han leído `e2e/apoyo.ts`, `e2e/contrato.ts` ni `e2e/auditoria.ts`; ver dudas 1 y 2.

Leyenda de T (§1): T1 entrada en Estudiar · T2 opciones en la pausa y «Comprobar mi respuesta» con una activación · T3 sin bloqueo, aviso ni conflicto · T4 glosario tras resolver · T5 una sola acción principal · T6 una zona de pregunta arriba · T7 panel bajo el código y cortes en em · T8 cabecera reducida (sin selector de capítulo ni menú) · T9 contadores y fórmula a demanda · T10 comparación en las cuatro variantes de referencias.

Filas: 165 (164 llamadas `test(` más 1 prueba declarada con `conBarra(` en `barra.spec.ts`; ver duda 8). Títulos copiados tal cual del código; los que se generan en bucle aparecen con sus `${...}`.

| archivo | prueba | qué garantía protege | choca con | acción propuesta |
|---|---|---|---|---|
| e2e/barra.spec.ts | el selector de capítulo no recorta «${capitulo}» a 320px, 140 %, Verdana y barra visible | selectores de cabecera sin recortes con texto grande | T8 | reemplazar: el título y el selector Variante no se recortan a 320 px, 140 %, con barra visible |
| e2e/comparacion.spec.ts | comparación desde ${origen}: L2 a L4, retrocesos y flechas | la comparación sigue asignación y copia paso a paso | ninguna | conservar |
| e2e/comparacion.spec.ts | comparación desde ${origen}: el origen queda intacto y el foco vuelve | cerrar la comparación no altera el origen y devuelve el foco | ninguna | conservar |
| e2e/comparacion.spec.ts | no disponible antes de L3, en la pausa, reproduciendo, en evaluación ni en índice 3 | la comparación solo aparece desde L3 fuera de pausa y evaluación | T10, T2, T5 | reemplazar: en alias-fuera y copia-fuera aparece desde L3; sigue ausente en pausa, reproducción y evaluación |
| e2e/comparacion.spec.ts | cambiar de caso o modo por hash cierra la comparación (${hash}) | un cambio de ruta por hash cierra la comparación | ninguna | conservar |
| e2e/comparacion.spec.ts | en Exploración también; el fondo no lleva aria-current mientras está abierta | la comparación funciona en Exploración; el fondo no marca aria-current | T1 | adaptar: el modo «Exploración» pasa a «Estudiar»; actualizar el título |
| e2e/comparacion.spec.ts | comparación a ${ancho}px: sin solapes; en estrecho se apila | los dos lados no se solapan y se apilan en estrecho | T7 | adaptar: el umbral de 700 px pasa a un corte en em |
| e2e/controles.spec.ts | reproducir, pausa en la predicción, continuar, final y «Repetir» | la reproducción se pausa en la predicción y termina en «Repetir» | T2 | adaptar: en la pausa de Estudiar aparecen las opciones; invertir la aserción de radiogroup ausente |
| e2e/controles.spec.ts | velocidad ${valor} sin pausa: cambia el ritmo, no los valores | la velocidad cambia el ritmo y no los valores | ninguna | conservar |
| e2e/controles.spec.ts | cambiar variante o modo durante la reproducción la detiene y no quedan temporizadores | cambiar variante o modo detiene la reproducción | T1, T8 | adaptar: el modo «Exploración» pasa a «Estudiar» y está dentro de Opciones |
| e2e/controles.spec.ts | cambiar la velocidad entre reproducciones cambia el ritmo desde ese momento | la nueva velocidad se aplica desde la siguiente reproducción | ninguna | conservar |
| e2e/controles.spec.ts | cambiar de capítulo durante la reproducción: empieza en 0, detenido y sin temporizadores | cambiar de caso durante la reproducción lo detiene y reinicia | T8 | reemplazar: volver al índice durante la reproducción lo detiene; al abrir otro caso empieza en 0 sin temporizadores |
| e2e/controles.spec.ts | teclado: Espacio, flechas, R, F y Esc | atajos de paso, reinicio, pantalla completa y cierre de panel | T8 | adaptar: «Guía de repaso» pasa a «Ayuda» |
| e2e/controles.spec.ts | teclado: sin efecto en controles de formulario ni con modificadores; Espacio activa el botón una vez | los atajos no actúan en formularios ni con modificadores | T8 | adaptar: el selector «Capítulo» ya no existe; usar otro selector |
| e2e/controles.spec.ts | todos los controles se alcanzan con Tab y muestran foco visible | todos los controles son alcanzables con Tab y tienen foco visible | T1, T8 | adaptar: quitar «Capítulo», «Guía de repaso» e «Iniciar evaluación»; añadir «Ayuda» y «Autoevaluarme» |
| e2e/controles.spec.ts | paneles: Exploración muestra historial hasta el cursor; Presentación los abre bajo demanda | el historial sigue al cursor y los paneles se abren bajo demanda | T1, T8, T9 | reemplazar: en cualquier vista, historial e inspector se ven al abrir Detalles, y el historial llega hasta el cursor |
| e2e/controles.spec.ts | portapapeles y pantalla completa no disponibles: aviso y enlace seleccionable | sin portapapeles ni pantalla completa, el enlace queda seleccionable con aviso | T8 | adaptar: abrir Opciones antes de «Copiar enlace»; el aviso sale en la barra (§5) |
| e2e/criticos.spec.ts | índice → tres casos → vuelta | el índice abre los tres casos y vuelve | ninguna | conservar |
| e2e/criticos.spec.ts | ejecutar el programa: ${nombre} | cada programa se ejecuta línea a línea con marcas y salida | T5 | adaptar: al final la principal es «siguiente», no «Programa terminado» desactivado |
| e2e/criticos.spec.ts | evaluación por enlace: ${nombre} | el enlace de evaluación abre bloqueado y avanza tras resolver | T2, T5 | adaptar: resolver con una activación y avanzar con la principal |
| e2e/criticos.spec.ts | iniciar, bloquear, recargar y salir | iniciar, recargar con la opción y salir de la evaluación | T1, T8 | adaptar: «Iniciar» pasa a «Autoevaluarme» y «Salir» a «Volver a estudiar», que lleva a Estudiar |
| e2e/criticos.spec.ts | conflicto de versión | pedir otra versión muestra un enlace de conflicto | T3 | reemplazar: pedir otra versión por hash abre la versión pedida, sin aviso ni enlace |
| e2e/criticos.spec.ts | comparación | la comparación desde Presentación responde a flechas y Escape | ninguna | conservar |
| e2e/criticos.spec.ts | ruta no válida y recuperación | la ruta inválida muestra error y ofrece valores predeterminados | ninguna | conservar |
| e2e/desplazamiento.spec.ts | sin desplazamiento ${ancho}×${alto} en evaluación: ${caso.nombre} | la evaluación no desborda a 1280×720 ni 1366×768 | T2 | reemplazar: sin desplazamiento en bloqueada y en respuesta comprobada, sin pasar por confirmación |
| e2e/detalle.spec.ts | repetición: tres bloques y el resultado | la repetición dibuja tres bloques y su resultado | ninguna | conservar |
| e2e/detalle.spec.ts | conversión: texto, entero, factor y producto; la inválida no produce número | cada bloque de la conversión, y la inválida sin número | ninguna | conservar |
| e2e/detalle.spec.ts | celda resaltada y «cambió»: ${capitulo}/${variante} | celdas leída y escrita, y rótulo «cambió», correctos | ninguna | conservar |
| e2e/detalle.spec.ts | rótulos «lee», «nuevo», «mismo objeto» y «copia de A»: ${caso.nombre} | rótulos del diagrama y frase de lectura por paso | T8 | adaptar: la frase se busca en el panel de avance, no en «Guía de repaso» |
| e2e/enlaces.spec.ts | ${base ? 'subruta' : 'raíz'}: enlace copiado abre el mismo programa en un contexto limpio (${v.nombre}) | el enlace copiado abre el mismo programa en contexto limpio | T2, T8 | adaptar: «Revelar» pasa a «Comprobar mi respuesta»; «Iniciar» y «Copiar enlace» van dentro de Opciones |
| e2e/enlaces.spec.ts | las versiones van intercaladas y el selector de evaluación se ordena por versión | el selector de evaluación ordena las versiones | T2 | adaptar: la aserción de bloqueada usa «Revelar respuesta» |
| e2e/enlaces.spec.ts | sin nada guardado: con versión, sin versión y enlace antiguo con y sin variante | la URL se normaliza a v sin estado guardado | T2 | adaptar: la aserción de bloqueada usa «Revelar respuesta» |
| e2e/enlaces.spec.ts | las opciones no distinguen entre versiones hermanas | las versiones hermanas muestran opciones idénticas | ninguna | conservar (ver duda 2) |
| e2e/enlaces.spec.ts | bloqueada X, llega la evaluación de X: conserva la selección y no avisa | recargar conserva la selección sin aviso | ninguna | conservar (ver duda 2) |
| e2e/enlaces.spec.ts | ${base ? 'subruta' : 'raíz'}: bloqueada X resiste sin versión, otro modo, ruta no válida, historial y recarga, con aviso | la evaluación resiste rutas sin versión, historial y recarga | T3, T2 | reemplazar: sin versión o con otro modo, la ruta pedida gana y abre sesión nueva; con v, atrás y recarga restauran la evaluación |
| e2e/enlaces.spec.ts | ${base ? 'subruta' : 'raíz'}: conflicto al pedir otra versión (${nombre}): aviso, pestaña aislada y recarga | pedir otra versión con evaluación activa avisa y aísla la pestaña | T3 | reemplazar: pedir otra versión por hash muestra la versión pedida, sin aviso, enlace ni estado previo |
| e2e/enlaces.spec.ts | el conflicto desaparece al revelar y al cambiar de versión | el aviso de conflicto desaparece al resolver o al cambiar de versión | T3, T2 | reemplazar: tras pedir otra versión, cambiarla muestra la pedida sin rastro del estado anterior |
| e2e/enlaces.spec.ts | revelada X, llega ${nombre} | llegar desde una revelada a otra versión cae en la correcta | T2, T3 | reemplazar: con v explícita restaura «comprobada»; sin versión abre «pendiente» sin opción |
| e2e/enlaces.spec.ts | revelada X, llega otro modo: se abre y la revelación se olvida | cambiar de modo olvida la revelación al volver | T1, T2 | adaptar: modo «Exploración» pasa a «Estudiar»; «Revelar» pasa a «Comprobar mi respuesta» |
| e2e/enlaces.spec.ts | revelada X y ruta no válida: se muestra el error y se conserva lo guardado | la ruta inválida muestra error y conserva lo guardado | T2 | adaptar: «Nueva predicción» pasa a «Volver a intentar» |
| e2e/enlaces.spec.ts | salir de la evaluación solo revelada: pasa a Presentación y conserva la línea | al salir conserva la línea y pasa a Presentación | T1, T8 | reemplazar: «Volver a estudiar» pasa a Estudiar con la misma variante, cursor y resolución |
| e2e/enlaces.spec.ts | ${base ? 'subruta' : 'raíz'}: ${nombre} es un error recuperable | los parámetros de versión inválidos dan error recuperable | ninguna | conservar |
| e2e/enlaces.spec.ts | v también vale fuera de la evaluación | el parámetro v funciona en Presentación y Exploración | ninguna | conservar |
| e2e/enlaces.spec.ts | las flechas en «Modo» desde ${inicial} nunca entran en evaluación | las flechas en el grupo Modo no abren la evaluación | T1, T8 | adaptar: el grupo Modo está en Opciones y con etiquetas nuevas |
| e2e/enlaces.spec.ts | «Iniciar evaluación» con ${tecla} mantenida lleva a la pregunta y no encadena | una tecla mantenida al entrar en evaluación no encadena acciones | T8, T2 | adaptar: el botón pasa a «Autoevaluarme»; la aserción usa «Revelar» |
| e2e/evaluacion.spec.ts | fugas: ${caso.nombre} bloqueada, del paso 0 a p* | la evaluación bloqueada no filtra resultados en ningún paso | T2 | adaptar: la aserción de bloqueada usa «Revelar respuesta» |
| e2e/evaluacion.spec.ts | entrar en evaluación desde el final de Exploración no deja rastro del caso resuelto | entrar en evaluación tras el final no arrastra el caso resuelto | T8 | adaptar: «Guía de repaso» pasa a «Ayuda»; «Copiar enlace» va dentro de Opciones |
| e2e/evaluacion.spec.ts | el bloqueo resiste la acción principal, deslizador, atajos, Reproducir, reloj y sin controles de modo | la evaluación resiste principal, deslizador, atajos y reloj | T5, T2, T8 | adaptar: la principal en p* es «Comprobar mi respuesta» (no desactivada); sin «Guía» ni «Salir» |
| e2e/evaluacion.spec.ts | ${base ? 'subruta' : 'raíz'}: el bloqueo resiste hash editado, atrás, índice, otro capítulo y recarga | el bloqueo sobrevive a hash editado, atrás, índice y recarga | T3, T8 | reemplazar: la ruta pedida gana al editar el hash; con v explícita, atrás y recarga restauran la evaluación |
| e2e/evaluacion.spec.ts | cambiar de variante dentro de la evaluación crea otra predicción bloqueada | cambiar de variante inicia una predicción nueva bloqueada | T2 | adaptar: opciones y «Revelar» con nombres y pasos nuevos |
| e2e/evaluacion.spec.ts | pestaña nueva con el enlace copiado y ventana abierta desde la bloqueada | el enlace copiado y una ventana nueva muestran el mismo programa | T2, T3 | reemplazar: una ventana con ruta de presentación muestra presentación y no hereda la evaluación |
| e2e/evaluacion.spec.ts | revelar exige confirmación; después se comprueba paso a paso y se puede volver a bloquear | revelar exige confirmación y se puede volver a bloquear | T2, T5 | reemplazar: «Comprobar mi respuesta» resuelve con una activación; «Volver a intentar» vuelve a pendiente sin opción |
| e2e/evaluacion.spec.ts | revelada: salir de la evaluación conserva el cursor | salir de la evaluación conserva el cursor | T1, T8 | adaptar: «Salir» pasa a «Volver a estudiar»; el modo esperado es Estudiar |
| e2e/geometria.spec.ts | 1363×936 revelada ${variante}, ${orden}: «cambió» no cruza la comprobación | el rótulo «cambió» no cruza la comprobación al revelar | T2, T5, T9 | adaptar: revelar con una activación; avanzar con la principal; la comprobación queda plegada |
| e2e/geometria.spec.ts | ${ancho}×${alto} al ${t} %: sin solapes, recortes ni desplazamiento horizontal | sin solapes, recortes ni desplazamiento en todos los estados | T2, T7 | adaptar: estado «revelada» nuevo; re-medir con la composición en em |
| e2e/geometria.spec.ts | 390×844 al 100 %: consigna, línea, dato y acción juntos (${capitulo}/${variante}) | en móvil, pregunta, línea, dato y acción visibles juntos | T5, T7 | adaptar: la acción en pausa pasa a «Comprobar mi respuesta» o «Ir a las opciones» |
| e2e/geometria.spec.ts | 1280×720 revelada en L3 sin desplazamiento vertical (${variante}) | la revelada en L3 cabe a 1280×720 sin desplazarse | T2, T5 | adaptar: revelar con una activación; avanzar con la principal |
| e2e/geometria.spec.ts | comparación ${ancho}×${alto} al ${t} % | la comparación sin solapes ni recortes en móvil y con texto grande | ninguna | conservar |
| e2e/geometria.spec.ts | 1280×720 al 100 %: la escena cabe sin desplazarse en pausa y en el último paso | la escena cabe a 1280×720 en pausa y al final | T7 | adaptar: re-medir con el panel bajo el código |
| e2e/indice.spec.ts | ${base ? 'subruta' : 'raíz'}: el índice abre cada caso en un clic y no resuelve nada | el índice muestra invitaciones y no resuelve casos | ninguna | conservar (ver duda 12) |
| e2e/indice.spec.ts | paso cero: ${v.nombre} | el paso 0 muestra datos, memoria vacía y «Ejecutar línea 1» | ninguna | conservar |
| e2e/indice.spec.ts | cada control visible hace algo | cada control visible responde | T1, T8, T9 | adaptar: «Guía de repaso» pasa a «Ayuda»; Inspector a demanda; «Iniciar» pasa a «Autoevaluarme»; «Copiar enlace» dentro de Opciones |
| e2e/indice.spec.ts | bloqueada: sin guía ni ayuda; Opciones sin pausa en la predicción | la evaluación bloqueada no ofrece guía ni ayuda con resultado | T4, T8 | reemplazar: en bloqueada, Ayuda muestra situación, objetivo, datos y términos neutrales; regla, error y ejemplo no |
| e2e/indice.spec.ts | revelada errada: elección, respuesta, comprobación y alternativas plegadas (S11) | respuesta errada: elección, causa y alternativas plegadas | T2, T5 | adaptar: revelar con una activación; «Nueva predicción» pasa a «Volver a intentar» |
| e2e/indice.spec.ts | revelada sin elección: se omite «Elegiste» | sin elección no aparece «Elegiste» | T2 | reemplazar: al ver la explicación sin responder aparece «Viste la explicación sin responder.» y no «Elegiste» |
| e2e/indice.spec.ts | ensayo tras el fallo cambia de variante (${origen}); no en evaluación | tras el fallo, un botón lleva a otra variante | §4, T5 | reemplazar: al cerrar un caso con fallo, «siguiente» abre la variante indicada en Presentación; no aparece en evaluación |
| e2e/movimiento.spec.ts | ${capitulo}: ${gesto} a mitad de secuencia deja el estado final | interrumpir la animación deja el estado final correcto | T8 | reemplazar: «cambiar de caso» pasa a «volver al índice» a mitad de secuencia, con el mismo estado final; «abrir la guía» pasa a «Ayuda» |
| e2e/movimiento.spec.ts | ${capitulo}: saltar no anima y pulsar rápido sustituye la secuencia | saltar no anima y pulsar rápido sustituye la secuencia | ninguna | conservar |
| e2e/movimiento.spec.ts | ${capitulo}: movimiento reducido sin animaciones y con los mismos textos | movimiento reducido sin animaciones y con el mismo texto | ninguna | conservar |
| e2e/movimiento.spec.ts | ritmo automático a ${v}× (${capitulo}/${variante}) | el ritmo automático sigue la fórmula de lectura por velocidad | ninguna | conservar (ver duda 14) |
| e2e/preguntas.spec.ts | ${modoCaso}: ${bien} y ${mal} no se distinguen antes de responder | éxito y fallo no se distinguen antes de responder | ninguna | conservar |
| e2e/preguntas.spec.ts | contador por líneas y salto al final: ${v.nombre} | contador de líneas y salto al final | T5 | adaptar: al final la principal es «siguiente», no «Programa terminado» desactivado |
| e2e/preguntas.spec.ts | consigna al abrir y una sola pregunta en la pausa: ${v.nombre} | una sola pregunta visible en cada momento | T2, T5 | adaptar: «Responde para continuar» y el botón desactivado cambian; revelar con una activación |
| e2e/preguntas.spec.ts | guía y ayuda abiertas en p* no dicen el resultado: ${v.nombre} | guía y ayuda en p* no revelan el resultado | T4, T8 | adaptar: «Guía de repaso» pasa a «Ayuda»; la frase esperada puede cambiar |
| e2e/preguntas.spec.ts | rótulos negativos solo tras L3, sin mover las celdas: ${v.nombre} | los índices negativos aparecen solo tras L3 y sin mover celdas | T2 | adaptar: en p* de Estudiar aparecen opciones; la aserción final de opciones ausentes falla |
| e2e/regresiones.spec.ts | R2-2 ${nombre} sobre «Revelar respuesta» no revela | un gesto repetido sobre revelar no revela | T2 | reemplazar: Enter mantenido o doble Enter sobre «Comprobar mi respuesta» sin opción no resuelve y avisa; con opción, la repetición no cruza la pausa |
| e2e/regresiones.spec.ts | R2-4 foco tras cancelar, confirmar y nueva predicción | foco útil tras cancelar, confirmar y reintentar | T2 | reemplazar: tras «Comprobar mi respuesta» el foco va a elección o respuesta; tras «Volver a intentar», a la pregunta |
| e2e/regresiones.spec.ts | R2-4 Espacio ${total + 1} veces sobre la acción principal no reinicia (${capitulo}/${variante}) | la repetición de Espacio sobre la principal no reinicia | T5 | adaptar: al llegar al final, la principal es «siguiente» |
| e2e/regresiones.spec.ts | R2-4 clic en la acción principal hasta el final y flecha izquierda retrocede | los clics en la principal y la flecha izquierda retroceden | T5 | adaptar: el cuarto clic al final activa «siguiente» |
| e2e/regresiones.spec.ts | R2-5 portapapeles rechazado: la alternativa no tapa los selectores y se cierra | la alternativa de enlace no tapa controles y se cierra | T8 | adaptar: quitar «Capítulo»; «Copiar enlace» va dentro de Opciones |
| e2e/regresiones.spec.ts | R2-6 panel modal ${ancho}px al ${valor} %: el foco no sale y ningún control enfocado queda tapado | el foco no sale de paneles modales ni queda tapado | T7, T8 | adaptar: la lista de paneles cambia («Guía de repaso» pasa a «Ayuda») |
| e2e/regresiones.spec.ts | R2-7 sessionStorage que no admite escritura: la predicción sigue bloqueada | sin almacenamiento, la aplicación sigue operativa | T3 | reemplazar: la ruta pedida gana; sin almacenamiento escribible nada se bloquea ni falla |
| e2e/regresiones.spec.ts | R2-9 el foco pasa a la vista nueva al navegar | el foco pasa a la vista nueva al navegar | ninguna | conservar |
| e2e/regresiones.spec.ts | R1-3 / R2-8 los textos fijos concuerdan con el estado | los textos fijos (evidencia, «Datos previstos») concuerdan con el estado | ninguna | conservar (ver duda 12) |
| e2e/regresiones.spec.ts | R1-4 historial: la operación que falla se marca (${caso.nombre}) | el historial marca la operación que falla | T9 | adaptar: abrir Detalles antes de leer el historial |
| e2e/regresiones.spec.ts | R1-5 / R2-1 el árbol accesible da el índice negativo de cada celda solo tras L3 (${variante}) | los índices negativos del árbol accesible aparecen solo tras L3 | ninguna | conservar |
| e2e/regresiones.spec.ts | «${nombre}» recupera el caso (${desde}) | tras un fallo de carga, reintentar o recargar recupera el caso | ninguna | conservar |
| e2e/regresiones.spec.ts | R1-1 «Por qué» del entero no afirma algo falso de los decimales | el «Por qué» del entero no afirma nada falso de decimales | T8 | adaptar: la guía pasa a «Ayuda» |
| e2e/regresiones.spec.ts | R1-2 con la lista vacía, la guía condiciona el último índice | con lista vacía, la guía condiciona el último índice | T8 | adaptar: la guía pasa a «Ayuda» |
| e2e/regresiones.spec.ts | R1-6 al modificar la copia se dice que copy() es superficial | se dice que copy() es superficial en L2 y L3 | T4, T8 | adaptar: la guía pasa a «Ayuda»; la frase de L2 puede estar en el panel de avance |
| e2e/regresiones.spec.ts | R2-3 las opciones no delatan la variante (${a} y ${b}) | las opciones no delatan la variante | ninguna | conservar |
| e2e/revision11.spec.ts | R2-1 «${parametro}» en ${modoCaso} es un error recuperable | los parámetros mal escritos dan error recuperable | ninguna | conservar |
| e2e/revision11.spec.ts | R2-2 la barra usa v y no nombra la variante: ${v.nombre} en ${modoCaso} | la barra usa v y no nombra la variante | ninguna | conservar |
| e2e/revision11.spec.ts | R3-1 diagrama quieto entre pasos: ${capitulo} a ${ancho}px | en móvil el diagrama no se mueve entre pasos | T7 | adaptar: según §5, en una columna la quietud se exige desde el paso 1 |
| e2e/revision11.spec.ts | R3-4 la comparación no salta entre pasos a ${ancho}px al ${t} % | la comparación no salta entre pasos en móvil | ninguna | conservar |
| e2e/revision11.spec.ts | R3-2 al escribir, la celda nunca queda vacía y el valor anterior sigue a la vista (${variante}) | la celda escrita nunca queda vacía durante L3 | ninguna | conservar |
| e2e/revision11.spec.ts | R3-8 al leer, la celda se resalta después de la comprobación y de n + i (${variante}) | el resaltado de lectura llega tras la comprobación | T9 | adaptar: la comprobación está plegada; abrirla antes de medir |
| e2e/revision11.spec.ts | R3-3 «nuevo» y «lee» no tapan la i (${variante} ${ancho}px, 85–140 %) | los rótulos «nuevo» y «lee» no tapan la i | ninguna | conservar |
| e2e/revision11.spec.ts | R3-7 referencias revelada en L3 con fuente ancha cabe a 1280×720 | la revelada en L3 con fuente ancha cabe a 1280×720 | T2, T5 | adaptar: revelar con una activación; avanzar con la principal |
| e2e/revision11.spec.ts | R1-01 la comprobación dice «índice» y no nombra i (${variante}) | la comprobación dice «índice» y no nombra i | T9 | adaptar: abrir «Ver la comprobación del rango» antes de leer |
| e2e/revision11.spec.ts | R1-05 las flechas quedan dentro del diagrama a 320px (${capitulo}/${variante}) | las flechas quedan dentro del diagrama a 320 px | ninguna | conservar |
| e2e/revision11.spec.ts | R2-6 ${tecla} mantenida no cruza la pausa (${capitulo}) | una tecla mantenida no cruza la pausa | T5 | adaptar: la acción principal de la pausa cambia |
| e2e/revision11.spec.ts | R1-06 ${clics} clics seguidos en «Ejecutar línea» no cruzan la pausa (${capitulo}) | los clics seguidos no cruzan la pausa | T5 | adaptar: en la pausa de Estudiar la principal es «Comprobar mi respuesta» |
| e2e/revision11.spec.ts | R2-4 doble clic en «Iniciar evaluación» deja el foco en la pregunta (${ancho}px) | un doble clic al entrar deja el foco en la pregunta | T8 | adaptar: «Autoevaluarme» dentro de Opciones |
| e2e/revision11.spec.ts | R2-5 doble clic en «Confirmar revelación» no abre las alternativas (${ancho}px) | el segundo clic no resuelve de nuevo ni abre alternativas | T2 | reemplazar: un doble clic sobre «Comprobar mi respuesta», con opción elegida, resuelve una sola vez y no abre alternativas |
| e2e/revision11.spec.ts | R2-4 doble clic en «Salir de la evaluación» no actúa sobre otro control (${ancho}px) | el segundo clic de «Salir» no actúa sobre otro control | T1, T8 | adaptar: «Volver a estudiar»; el destino es Estudiar |
| e2e/revision11.spec.ts | R2-7 foco tras revelar ${elige ? 'con' : 'sin'} elección (${capitulo}) | el foco tras revelar va a la elección o a la respuesta | T2 | reemplazar: sin elección, «Ver explicación» lleva el foco a «Viste la explicación sin responder.»; con elección, a «Elegiste:» |
| e2e/revision11.spec.ts | R3-5 foco tras cerrar el enlace manual con ${gesto} (${ancho}px) | cerrar el enlace manual no pierde el foco | T8 | adaptar: el enlace se abre desde Opciones |
| e2e/revision11.spec.ts | R3-6 a 320px al ${t} % el selector no recorta la variante elegida | el selector Variante no recorta a 320 px | ninguna | conservar |
| e2e/revision11b.spec.ts | R1-07 la flecha existente sigue a la vista durante L3 (${v}) | la flecha existente sigue visible durante L3 | ninguna | conservar |
| e2e/revision11b.spec.ts | R1-07 la flecha sigue a la vista durante L3 en la comparación (desde ${v}) | la flecha sigue visible durante L3 en la comparación | ninguna | conservar |
| e2e/revision11b.spec.ts | R1-08 la flecha de ${nombre} no aparece antes que su nombre (L${linea}, ${v}) | la flecha nueva no aparece antes que su nombre | ninguna | conservar |
| e2e/revision11b.spec.ts | ${base ? 'subruta' : 'raíz'}: R2-8 el DOM no distingue variantes hermanas (${modoCaso}, ${enPausa ? 'pausa' : 'paso 0'}) | el DOM no distingue variantes hermanas | T6 | adaptar: revisar los selectores de `estructura` (`.pregunta-prediccion`, `.prediccion`) con la zona única |
| e2e/revision11b.spec.ts | R2-8 las cajas miden igual entre hermanas (${modoCaso}, ${enPausa ? 'pausa' : 'paso 0'}, ${ancho}px) | las cajas reservadas miden igual entre hermanas | ninguna | conservar (ver duda 12) |
| e2e/revision11b.spec.ts | R3-9 el diagrama no se mueve tras revelar: ${v.nombre} a ${ancho}px | el diagrama no se mueve tras revelar hasta el final | T2, T5 | adaptar: revelar con una activación; avanzar con la principal |
| e2e/revision11b.spec.ts | R2-9 «${parametro}» no invalida el enlace en ${modoCaso} | los parámetros de rastreo no invalidan el enlace | ninguna | conservar |
| e2e/revision11b.spec.ts | R2-10 corregir enseguida a la opción contigua queda marcado (${ancho}px) | corregir enseguida a la opción contigua queda marcado | ninguna | conservar (ver duda 2) |
| e2e/revision11b.spec.ts | R3-10 doble toque en la pausa ejecuta una sola línea: ${nombre} a ${ancho}px | un doble toque en la pausa ejecuta una sola línea | T5 | adaptar: en Estudiar la principal de la pausa es «Comprobar mi respuesta» |
| e2e/revision11b.spec.ts | R2-11 «Salir de la evaluación» con ${gesto} deja un foco útil (${estado}, ${ancho}px) | salir con clic o Enter deja un foco útil | T2, T8 | adaptar: «Volver a estudiar»; revelar y avanzar con los nuevos nombres |
| e2e/revision11c.spec.ts | R3-11/12 salida y diagrama quietos: ${v.nombre}, ${modo}, ${ancho}×${alto}, ${t} %, ${fuente} | salida y diagrama quietos entre pasos y tras revelar | T2, T5 | adaptar: «Comprobar paso a paso» desaparece; avanzar con la principal |
| e2e/revision11c.spec.ts | R1-09 el contador no se adelanta al nombre en L2 (${variante}, ${v}×) | el contador de nombres no se adelanta al nombre en L2 | T9 | adaptar: abrir Detalles antes de medir el contador |
| e2e/revision11c.spec.ts | R1-10 contadores siempre reales: ${c.nombre} a ${v}× | los contadores muestran siempre valores reales | T9 | adaptar: abrir Detalles antes de leer los contadores |
| e2e/revision11c.spec.ts | ${base ? 'subruta' : 'raíz'}: R1-10 los contadores no bajan en L3 de referencias/alias | los contadores no bajan en L3 de referencias | T9 | adaptar: abrir Detalles |
| e2e/revision11c.spec.ts | R1-11 el contador cambia cuando aparece su elemento: ${c.nombre} a ${v}× | el contador cambia en el fotograma en que aparece su elemento | T9 | adaptar: abrir Detalles antes de medir |
| e2e/revision11c.spec.ts | R3-15 los paneles inferiores no quedan tapados: ${c.nombre} a ${ancho}×${alto} | los paneles inferiores no quedan tapados por la barra | T9, T7 | reemplazar: al abrir Detalles, el título y la primera fila de cada bloque quedan sobre la barra |
| e2e/ronda2.spec.ts | R1b-1 la pausa de predicción no adelanta nada: ${caso.nombre} | la pausa solo muestra la pregunta y «Se ejecutó Ln» | T2, T6 | adaptar: la región pasa de «Explicación» a «Predicción»; las opciones añaden texto |
| e2e/ronda2.spec.ts | R1b-2 «Por qué» de i en L2 es cierto (${variante}) | el «Por qué» de i en L2 es correcto | T8 | adaptar: «Guía de repaso» pasa a «Ayuda» |
| e2e/ronda2.spec.ts | R2b-1/2/6 la escena no cambia con el panel: ${capitulo}/${variante} ${ancho}px al ${valor} % | abrir un panel no mueve ni cambia la escena | T7, T8 | adaptar: la explicación se mueve bajo el código y los paneles cambian de nombre |
| e2e/ronda2.spec.ts | R2b-6 con el panel abierto a 1280×720 la explicación sigue dentro de la pantalla | la explicación queda dentro de la pantalla con el panel abierto | T7, T8 | adaptar: la explicación pasa bajo el código |
| e2e/ronda2.spec.ts | R2b-2 la flecha de cupos no entra en la caja B: ${variante} a ${ancho}px, 85–140 % | la flecha de cupos no entra en la caja B | T8 | adaptar: «Guía de repaso» pasa a «Ayuda» |
| e2e/ronda2.spec.ts | R2b-3 «Iniciar evaluación» con ${gesto} (${capitulo}) conserva un foco útil | entrar en evaluación deja un foco útil | T8, T2 | adaptar: «Autoevaluarme»; «Revelar» pasa a «Comprobar mi respuesta» |
| e2e/ronda2.spec.ts | R2b-4 dos ↓ en Variante con la predicción ${estado} (${capitulo}) | las flechas en Variante mantienen el foco en el selector | T2 | adaptar: la rama revelada usa el nuevo paso de resolución |
| e2e/ronda2.spec.ts | R3b-1 ↓ dos veces en Capítulo llega al tercero y vuelve (${titulo}) | las flechas entre casos recorren y vuelven con foco útil | T8 | reemplazar: en el índice, las flechas sobre los enlaces de caso llegan al tercero, vuelven y mantienen el foco visible |
| e2e/ronda2.spec.ts | R2b-5 revelar, avanzar y retroceder (${capitulo}/${variante}, ${gesto}) | tras revelar, avanzar y retroceder anuncian el estado correcto | T2, T5 | adaptar: el anuncio «Se reveló» y los botones cambian |
| e2e/ronda2.spec.ts | R2b-7 el aviso de ${aviso} no tapa controles (${ancho}px al ${valor} %) | el aviso temporal no tapa controles | T8, §5 | adaptar: el aviso va a la barra; «Copiar enlace» va dentro de Opciones |
| e2e/ronda2.spec.ts | se reintenta al abrir «${destino}» después | tras un fallo de carga, abrir de nuevo reintenta la descarga | ninguna | conservar |
| e2e/ronda2.spec.ts | «Volver al índice» desde el error de carga deja entrar de nuevo | volver al índice tras un error de carga permite entrar | ninguna | conservar |
| e2e/ronda2.spec.ts | doble y triple clic en «Revelar respuesta» no revelan (${ancho}px) | un doble o triple clic no revela | T2 | reemplazar: un doble o triple clic sobre «Comprobar mi respuesta» sin opción no resuelve y pide elegir una opción |
| e2e/ronda2.spec.ts | «Cerrar enlace» cierra la alternativa manual y devuelve el foco | cerrar el enlace manual devuelve el foco | T8 | adaptar: «Copiar enlace» va dentro de Opciones |
| e2e/ronda2.spec.ts | con un panel abierto Espacio, ←, →, R y F no mueven la simulación (${capitulo}/${variante}) | con un panel abierto, los atajos no mueven la simulación | T8 | adaptar: nombres de paneles (ver duda 10) |
| e2e/ronda2.spec.ts | abrir un panel durante la reproducción la pausa (${capitulo}/${variante}) | abrir un panel durante la reproducción la pausa | T8 | adaptar: nombres de paneles (ver duda 10) |
| e2e/ronda3.spec.ts | R1c-1 la flecha de paradas no apunta a una celda ni a i: ${variante} a ${ancho}px, 85–140 % | la punta de paradas señala la lista, no una celda ni i | ninguna | conservar |
| e2e/ronda3.spec.ts | R2c-2 aviso visible con el enlace manual abierto (${ancho}px, ${modoCaso}, ${gesto}) | el aviso de pantalla completa se ve con el enlace abierto | T8 | adaptar: el enlace y «Pantalla completa» van dentro de Opciones |
| e2e/ronda3.spec.ts | R2c-3 Atrás a otro capítulo con «${nombre}» abierto | Atrás con un panel abierto deja un foco útil | T8 | adaptar: cambiar de caso desde el índice, no desde el selector |
| e2e/ronda3.spec.ts | R2c-3 Atrás al índice con un panel abierto | Atrás al índice con un panel abierto deja un foco útil | T8 | adaptar: «Guía de repaso» pasa a «Ayuda» |
| e2e/ronda3.spec.ts | R3c-1 Atrás a otro capítulo con el enlace manual abierto | Atrás con el enlace manual abierto deja un foco útil | T8 | adaptar: el selector de capítulo desaparece y «Copiar enlace» va en Opciones |
| e2e/rutas.spec.ts | índice, enlaces a los tres capítulos y vuelta; título sin variante | el índice enlaza los tres casos y vuelve | ninguna | conservar |
| e2e/rutas.spec.ts | enlace directo, recarga, enlace copiado y valores predeterminados | enlace directo, recarga y valores predeterminados | T1 | reemplazar: sin modo, la ruta abre Estudiar con la variante predeterminada en cursor 0; el enlace copiado se normaliza |
| e2e/rutas.spec.ts | ruta inválida (${nombre}): explica y no inicia el caso | la ruta inválida explica el error y no inicia el caso | ninguna | conservar |
| e2e/rutas.spec.ts | las variantes no se acumulan en el historial | cambiar de variante no acumula entradas de historial | ninguna | conservar |
| e2e/rutas.spec.ts | sessionStorage corrupto o inaccesible: la aplicación continúa | el almacenamiento corrupto o inaccesible no rompe la aplicación | T2 | adaptar: la aserción final usa «Revelar respuesta» |
| e2e/rutas.spec.ts | solo se cargan recursos del origen y la vista del caso se carga de forma diferida | solo recursos del origen y carga diferida de la vista | ninguna | conservar |
| e2e/variantes.spec.ts | ${caso.nombre}: cada paso, retroceso y salto | cada paso y retroceso coinciden con la referencia CPython | T5, T9 | adaptar: métricas e inspector a demanda; el fin del programa muestra «siguiente» |
| e2e/variantes.spec.ts | índices: comprobación de límite, n + i y celda que no existe | la comprobación de límite y la celda inexistente aparecen tras L3 | T9 | adaptar: la comprobación del rango se abre antes de leerla |
| e2e/variantes.spec.ts | alias y copia: retroceder de L3 a L2 restaura el 1 sin perder las flechas | retroceder restaura la celda y conserva las flechas | ninguna | conservar |
| e2e/variantes.spec.ts | cambiar de capítulo y de variante desde los selectores | cambiar de caso y de variante actualiza URL y código | T1, T8 | reemplazar: cambiar de caso desde el índice y de variante con «Variante» actualiza URL y código |
| e2e/visual.spec.ts | Presentación 1280×720 sin desplazamiento y legible: ${caso.nombre} | Presentación a 1280×720 sin desplazamiento ni texto ilegible | ninguna | conservar (ver duda 16) |
| e2e/visual.spec.ts | ${ancho}×${alto}: legibilidad, contraste y capturas | legibilidad, contraste y auditoría en estados representativos | ninguna | conservar |
| e2e/visual.spec.ts | texto ${valor} % en ${ancho}×${alto}: sin recortes ni solapes | texto grande sin recortes ni solapes | ninguna | conservar |
| e2e/visual.spec.ts | 390 px: orden consigna, código, diagrama, explicación; los controles fijos no tapan el final | en móvil, orden de bloques y barra sin tapar el final | T7 | adaptar: selectores `.exploracion` y `.controles` y orden con el panel nuevo |
| e2e/visual.spec.ts | foco visible con contraste 3:1 | el foco visible cumple contraste 3:1 | ninguna | conservar |
| e2e/visual.spec.ts | movimiento reducido: sin animaciones y con la misma información | movimiento reducido sin animaciones y con el mismo texto | ninguna | conservar |
| e2e/visual.spec.ts | rendimiento en navegador: respuesta a un salto | un salto responde en menos de 200 ms (p95) | ninguna | conservar |
| e2e/visual.spec.ts | revelada y panel abierto ${ancho}×${alto} al ${valor} % | revelada y paneles abiertos sin salir de la ventana ni fuente pequeña | T2, T8 | adaptar: revelar con una activación; los paneles tienen nombres nuevos |
| e2e/visual.spec.ts | capturas de escenas | capturas de escenas clave para revisión | T2, T8 | adaptar: la captura revelada y «Guía de repaso» cambian |

## Conteo por acción

| acción | filas |
|---|---|
| conservar | 54 |
| adaptar | 83 |
| reemplazar | 28 |
| **total** | **165** |

Por archivo (conservar / adaptar / reemplazar): barra 0/0/1 · comparacion 3/2/1 · controles 2/6/2 · criticos 3/3/1 · desplazamiento 0/0/1 · detalle 3/1/0 · enlaces 4/7/5 · evaluacion 0/5/3 · geometria 1/5/0 · indice 2/2/3 · movimiento 3/0/1 · preguntas 1/4/0 · regresiones 5/8/3 · revision11 7/9/2 · revision11b 6/4/0 · revision11c 0/5/1 · ronda2 2/12/2 · ronda3 1/4/0 · rutas 4/1/1 · variantes 1/2/1 · visual 6/3/0.

## Dudas

1. `e2e/apoyo.ts`, `e2e/contrato.ts` y `e2e/auditoria.ts` no se han leído. Los helpers (`opciones`, `revelar`, `desplegar`, `iniciar`, `sinPausa`, `velocidad`, `tamano`, `ejecutar`, `PANELES`, `ERRORES_DEL_ABORTO`) pueden codificar el flujo antiguo; si lo hacen, algunas filas marcadas «conservar» cambian a «adaptar».
2. Las filas de opciones (enlaces «no distinguen», «bloqueada X… no avisa», revision11b «R2-10») suponen que `opciones()` localiza el grupo «Tu predicción» dentro de la zona de pregunta. Si sigue apuntando al diálogo Opciones, pasan a «adaptar».
3. §2 y §5 no dicen qué acción principal aparece después de «Comprobar mi respuesta» (en Estudiar y en evaluación). Varias filas de reemplazo («revelar exige confirmación», «salida de la evaluación») dependen de esa respuesta.
4. §5 da «Comprobar mi respuesta» como principal en la pausa, pero también menciona «Ir a las opciones» en anchos estrechos. No queda claro qué texto debe tener la principal en cada ancho para los tests que usan `ejecutar()` en la pausa.
5. Nombres de controles sin fijar en §5: «Ayuda», «Autoevaluarme» (¿botón o casilla?), «Volver a estudiar», «Volver a intentar» (sustituye a «Nueva predicción») y la etiqueta «Estudiar». Las filas los usan tal como aparecen en el diseño.
6. Los títulos conservan palabras que el diseño elimina («Exploración», «Presentación» como modo por defecto, «Iniciar evaluación», «Guía de repaso», «Capítulo»). Se han copiado tal cual, como se pidió, y quedan desactualizados.
7. Títulos generados en bucle: una fila por `test(`, aunque el bucle produzca varias pruebas (p. ej. «revelada X, llega ${nombre}» produce 6 y «R2-8 el DOM…» produce 12). El conteo de 165 filas no equivale al número de ejecuciones.
8. `e2e/barra.spec.ts` declara su prueba con `conBarra(` (alias de `test.extend`), no con `test(`. Se incluye como fila; si el criterio es solo `test(` literal, hay que quitarla (164 filas).
9. §5 pone «Ver detalles: inspector, antes y después, historial y contadores» como `<details>` en las tres vistas, y la comprobación del rango dentro de «Notas». Supongo que la fórmula queda plegada también en Presentación; no está dicho para «Historial».
10. La lista `PANELES` de `apoyo.ts` no está confirmada. Si incluye «Inspector» o «Historial», las filas de R2-6, R2b, R2c-3, ronda2 y revision11c cambian.
11. La frase «Se leyó la posición…» (detalle, LECTURAS) se busca en la guía. §5 la sitúa en el panel de avance («Qué ocurrió»). Confirmar dónde debe aparecer.
12. El índice (§5) no describe la «previa»; `indice` #1 espera «= ?», «paradas[-1]» y «prueba = cupos» en el índice. Además, «Datos previstos» y «evidenciaVisible» no aparecen en §4 ni §5. Confirmar ambos.
13. Comparación «en índice 3»: asumo que se refiere a las variantes `-fuera` y que T10 las incluye. Confirmar.
14. El ritmo automático (movimiento) usa la longitud de `frase`. Si T4 cambia el texto de las frases, la fórmula no cambia, pero sí el tiempo de lectura. No está comprobado.
15. «Sin modo» (§3, `exploracion`): la fila de rutas («valores predeterminados») asume que la variante predeterminada no cambia (`v=03` en referencias). Confirmar.
16. Las medidas a 1280×720 (desplazamiento, cabe sin desplazarse, escena) dependen de la altura del panel bajo el código (T7). Sin el código nuevo no puedo saber si siguen cumpliéndose; se marcan como «conservar» o «adaptar» según el caso.
17. Selectores que pueden haber desaparecido: `.pie`, `.notas`, `.resultados` (revision11b), `[data-metrica]` (variantes, revision11c), `.pregunta-prediccion` y `.prediccion` (revision11b). §5 solo menciona `.cap-<id>` y `.pie-<id>`.
18. Regla de «reemplazar»: en filas con varias instancias (p. ej. «revelada X, llega ${nombre}»), solo algunas instancias pierden la conducta. Las he marcado como «reemplazar» porque la conducta desaparece en parte. Si se prefiere dividirlas, hay que separar las instancias.
