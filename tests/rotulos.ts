// R16.9 (b): copia de todo texto escrito en src/ui, agrupada por cuándo se ve. tests/literales.ts lee los
// originales y la prueba falla si falta alguno aquí o si aquí queda uno que la interfaz ya no tiene.

export interface Contexto {
  readonly forma: string;
  /** Las operaciones del programa, por su nombre. */
  readonly ops: ReadonlySet<string>;
  /** Las clases de `detalle` de su traza. */
  readonly detalles: ReadonlySet<string>;
  readonly primera: string;
  readonly conListas: boolean;
  readonly conExcepcion: boolean;
  readonly conIndiceNegativo: boolean;
  readonly conBloques: boolean;
  readonly comparable: boolean;
}

interface Grupo {
  readonly cuando: (x: Contexto) => boolean;
  readonly textos: readonly string[];
}

const si = (cuando: Grupo['cuando'], ...textos: string[]): Grupo => ({ cuando, textos });
const indice = (x: Contexto) => x.detalles.has('leer-indice') || x.detalles.has('escribir-indice');

export const ROTULOS: readonly Grupo[] = [
  si(() => true,
    // acerca, Ayuda, Barra, Cabecera, Dialogo, Opciones
    'Reproduce paso a paso programas ya preparados. No ejecuta Python. Las pruebas del proyecto contrastan los programas con el intérprete oficial de Python (CPython).',
    'Ayuda', 'Objetivo', 'Datos de entrada', 'Términos', 'Regla', 'Error frecuente', 'Ejemplo', 'Glosario', 'Ayuda docente',
    'La regla, el ejemplo y el glosario aparecen después de la predicción.', 'Ayuda para el docente',
    'Retroceder', 'Ver qué cambió', 'Reiniciar', 'Pausar', 'Repetir', 'Reproducir', 'Paso',
    'Volver al índice', 'Autoevaluación · Versión', 'Variante', 'Volver a estudiar', 'Opciones', 'Cerrar panel', 'Contenido del panel',
    'Estudiar', 'Presentación', 'Modo', 'Autoevaluarme', 'Estudiar:', 'ejecutas línea a línea, predices qué pasará y lees la explicación.',
    'Presentación:', 'sigue la ejecución y lee la explicación de cada paso.',
    'Autoevaluarme:', 'empiezas en la pregunta, con nombres que no adelantan la respuesta. Si ya te autoevaluaste en esta versión, sigues donde lo dejaste y puedes volver a intentarlo.',
    'Tamaño de texto', 'Velocidad', 'Copiar enlace', 'Enlace a esta página', 'Pantalla completa',
    'Atajos de teclado', 'Espacio: reproducir o pausar', 'Flecha derecha: ejecutar la línea siguiente', 'Flecha izquierda: retroceder',
    'R: reiniciar', 'F: pantalla completa', 'Esc: cerrar', 'Acerca del simulador',
    // Codigo, Escenario, descripcion
    'Código', 'Programa en Python', 'activa', 'Ver menos líneas', 'Ver las', 'líneas', 'No se completó.', 'Diagrama', 'En memoria',
    'Todavía no hay variables.', 'Salida', 'Sin salida', 'Sin salida todavía', 'La memoria está vacía.', 'Salida:', 'Sin salida.',
    'Todavía no hay salida.', 'vale', ', de tipo', 'es la', 'nuevo', 'recibe',
    // Detalles
    'Ver detalles: inspector, antes y después, historial y contadores', 'Inspector', 'Nombre', 'Tipo', 'Valor', 'ninguna', 'Excepción:',
    'excepción', 'salida', 'Antes y después', 'Ejecuta una operación para comparar.', 'Qué', 'Antes', 'Después', 'ya no existe', 'cambió',
    'no existe', 'Línea', 'Historial', 'Aún no hay operaciones.', 'No se completó', 'Contadores', 'impresión', 'impresiones', 'nombres',
    // PanelFase, PanelPregunta, PanelRespuesta, PanelCierre, Reto, Terminos, ZonaPregunta
    'Ejecuta la línea 1 y mira qué aparece en memoria.', 'Predicción', 'Explicación', 'Qué vas a lograr', 'Qué observar', 'Qué ocurrió',
    'Sigue:', 'volver a', 'ejecutar', 'la línea', 'Memoria:', 'Tu predicción ·', 'Pedir una pista',
    'Ver explicación', 'Pista', 'de', 'Elegiste:', 'Correcta.', 'No es correcta.', 'Viste la explicación sin responder.', 'Respuesta:',
    'Qué observar:', 'Ver más', 'Reto: aplica la idea en otra situación', 'Elige una opción para comprobarla.', 'Repetir el reto',
    'Comprobar el reto', 'El programa se detuvo', 'Programa terminado', 'Idea clave', 'Volver a intentar', 'Elegir otro caso',
    '¿Qué significa «', '¿Qué significa?', 'Menos términos', 'Más términos', 'Pregunta',
    // VistaCaso, VistaIndice
    'No se pudo copiar. Selecciona el enlace y cópialo.', 'El capítulo o la variante de la sesión no existen', 'Ir a las opciones',
    'Comprobar mi respuesta', 'Ver la idea clave', 'Volver a la línea', 'La pantalla completa no está disponible. Gira el dispositivo o reduce el tamaño del texto.',
    'La pantalla completa no está disponible. Usa la tecla F11 del navegador.', 'Enlace copiado.', 'El programa se detuvo en la línea',
    'Se ejecutó la línea', 'Programa terminado.', 'Ejecutar línea', 'Data Science Programming Lab',
    '=', '= ?', 'Abrir simulación', 'caso', 'casos',
    'Sigue el programa paso a paso y observa cómo cambian los datos.', 'Acerca', 'del simulador',
    'Cada caso es independiente. Si empiezas con Python, prueba primero «Tipos de datos». Para practicar, elige Estudiar en Opciones.',
  ),
  si((x) => x.conIndiceNegativo, '+ ('),
  si((x) => x.conBloques, 'Con sangría de nivel', 'próxima', 'sigue'),
  // PanelFase: el aviso antes de la línea 1, según lo que ella crea.
  si((x) => x.primera === 'asignar-lista', 'Al ejecutar la línea 1, en memoria aparecerá una lista y el nombre', ', con una flecha hasta ella.'),
  si((x) => x.primera === 'asignar-literal', 'Al ejecutar la línea 1, en memoria aparecerá el nombre', 'con su valor y su tipo.'),
  si((x) => x.primera === 'asignar-diccionario', 'Al ejecutar la línea 1, en memoria aparecerá un diccionario y el nombre', ', con una flecha hasta él.'),
  si((x) => x.primera === 'definir', 'Al ejecutar la línea 1, en memoria aparecerá el nombre', ', que guarda una función. Las líneas con sangría todavía no se ejecutan.'),
  si((x) => x.conListas, 'lista', 'listas', 'lista sin elementos', 'en curso', 'apunta a la', 'sin elementos', 'Lista'),
  // descripcion.ts: con ciclo o función las celdas se nombran por «posición», no por «índice».
  si((x) => x.conListas && (x.forma === 'ciclo' || x.forma === 'funcion'), 'posición'),
  si((x) => x.conListas && x.forma !== 'ciclo' && x.forma !== 'funcion', 'índice'),
  si((x) => x.ops.has('copiar'), 'copia de'),
  si((x) => x.ops.has('compartir'), 'misma lista'),
  si((x) => x.conExcepcion, 'Excepción del programa de ejemplo', 'en la línea', 'Es una excepción esperada del ejemplo, no un fallo del sitio.'),
  si(indice, 'Ver la comprobación del rango', 'Una lista vacía no tiene índices válidos.', 'Los índices válidos van de', '. Con el índice', 'no se cumple', 'se cumple', 'Posición'),
  si((x) => x.detalles.has('repetir-texto'), 'repite el texto', 'str'),
  si((x) => x.detalles.has('convertir-multiplicar'), 'La conversión falla y no hay producto', 'Primero convierte, después multiplica', 'int()', 'no es un entero', 'int'),
  // Comparador y TablaComparacion
  si((x) => x.comparable,
    'Al comparar verás el resultado de los dos programas.', 'La línea', 'no se ejecuta', 'en este lado',
    'Todavía no se ha ejecutado ninguna línea.', 'Cerrar comparación', 'No quedan pasos en ninguna de las dos ejecuciones.', 'Ejecutar línea',
    '▶ Ejecutar línea', 'sin crear', 'Sin ejecutar', 'se ejecuta', 'sin salida', 'Línea', 'Regla', 'Salida',
  ),
  si((x) => x.comparable && x.ops.has('para'), 'en esta vuelta'),
  si((x) => x.comparable && x.conExcepcion, 'no se ejecuta porque la línea', 'lanzó'),
  // Decision
  si((x) => x.forma === 'ciclo', 'aún sin empezar', 'ciclo terminado sin vueltas', 'ciclo terminado', 'en', 'sin decidir', 'todavía no',
    'ninguno en esta vuelta', '· vuelta', 'Vuelta en curso', 'Registro leído'),
  si((x) => x.forma === 'ciclo' && x.ops.has('si'), '· sin evaluar', 'verdadero', 'falso', 'no aplica', 'Condición'),
  si((x) => x.forma === 'ciclo' && x.ops.has('agregar'), 'Elemento agregado'),
  si((x) => x.forma === 'diccionario', 'apunta al diccionario.', ', la misma de la clave', 'apunta a la tupla', 'Clave', 'clave', 'posición',
    'índice', 'tupla de la clave', 'tupla', 'tuplas', 'diccionario', 'diccionarios', 'lee'),
  si((x) => x.forma === 'funcion', 'Devuelto', 'Devuelto:', 'devuelto', 'Dentro de', ', dentro de', 'Fuera', 'función', 'Partes de la línea'),
  si((x) => x.ops.has('convertir-multiplicar'), 'Partes de la línea'),
];

/** Textos de src/ui que no se ven: identificadores, clases, teclas, trazos de dibujo y selectores. */
export const CODIGO: ReadonlySet<string> = new Set([
  'px',
  'ArrowRight',
  'ArrowUp',
  'ArrowDown',
  'PageDown',
  'Home',
  'wheel',
  'touchmove',
  'keydown',
  'click',
  'focusin',
  'pointerdown',
  'persona',
  'PageUp',
  'End',
  'variante',
  'ayuda',
  'docente',
  'opciones',
  'cadena',
  'numero',
  'funcion',
  'operador',
  'versiones',
  'repr',
  'comparador',
  'avanzar',
  'retroceder',
  'volver-al-retorno',
  'leido',
  'condicion',
  'agregado',
  'col',
  'row',
  'nombre',
  'variable',
  'objeto',
  'programa',
  'panel contadores',
  'anima',
  'lectura',
  'enlaza',
  'button, a, summary, label, input, select',
  'escenario',
  'releva',
  'cubierto',
  'auto',
  'url(#',
  'M6 5l9 7-9 7zM18 5v14',
  'M18 5l-9 7 9 7zM6 5v14',
  'M12 3l10 18H2zM12 10v5M12 18v.100',
  'false',
  'celda cambio recien',
  'celda cambio',
  'celda lee',
  'celda curso',
  'celda',
  'function',
  'anchas',
  'estrechas',
  'exploracion',
  'presentacion',
  'modo',
  'velocidad',
  'reintentar',
  'elegir',
  'pedir-pista',
  'ver-explicacion',
  '.caso > main .escenario :is(.celda.cambio, .celda.fantasma, .nombre.nuevo, .devuelto.cambio, .senal.cambio, .salida.cambio, .excepcion)',
  '.caso > main .escenario :is(.lee, .nuevo, .cambio, .rotulo-lee, .rotulo-cambio, .celda.fantasma, .excepcion)',
  '.caso > main .codigo li.activa',
  '.caso > main .panel-fase h2',
  '.caso > main .panel-fase .frase',
  '.caso > main .panel-fase .salida-del-paso',
  '.caso > main .pregunta-vigente',
  'respuesta',
  'pregunta',
  'ciclo',
  '.panel-fase [data-clave]',
  'tic',
  '.caso .panel-fase .opcion',
  '.caso [data-idea]',
  'center',
  'ir-opciones',
  '.panel-fase .opcion input',
  'nearest',
  'comprobar',
  'ver-idea',
  'siguiente',
  'otro-caso',
  'pausar',
  'reproducir',
  'reiniciar',
  'volver-a-estudiar',
  'evaluacion',
  'saltar',
  'asignar-literal',
  'imprimir',
  'repetir',
  'convertir-multiplicar',
  'leer-indice',
  'asignar-lista',
  'compartir',
  'copiar',
  'escribir-indice',
  'leer-clave',
  'asignar-diccionario',
  'leer-posicion',
  'si',
  'para',
  'llamar',
]);

// Las etiquetas de tipo (`list`, `tuple`, `dict`, `entero`, `decimal`, `texto`) las calcula la prueba: según el
// vocabulario del caso se ve el nombre de Python o el castellano.
