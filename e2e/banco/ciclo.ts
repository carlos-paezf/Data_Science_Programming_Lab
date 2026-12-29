// Banco: un ciclo sin condición ni append. La franja solo puede mostrar «Registro leído».
import type { Instruccion } from '../../src/domain/tipos';
import { prediccion, reto } from '../../src/content/redaccion';
import type { Capitulo, Variante } from '../../src/content/tipos';

const programa: Instruccion[] = [
  { id: 'L1', op: 'asignar-lista', nombre: 'piezas_ya', elementos: [-999, -999, 888] },
  { id: 'L2', op: 'para', variable: 'medida', lista: 'piezas_ya', cuerpo: [{ id: 'L3', op: 'imprimir', nombre: 'medida' }] },
];

const unica: Variante = {
  id: 'tres-piezas',
  version: '01',
  etiqueta: 'Tres piezas',
  etiquetaNeutra: 'Versión 1',
  proposito: 'Seguir un ciclo que muestra cada elemento.',
  consigna: '¿Cuántas líneas se van a imprimir?',
  instrucciones: programa,
  anotaciones: {
    L1: 'Crea la lista piezas_ya.',
    L2: 'Toma la siguiente medida; si no queda ninguna, termina el ciclo.',
    L3: 'Muestra medida.',
  },
  datosPrevistos: [{ nombre: 'piezas_ya', texto: '[-999, -999, 888]' }],
  prediccion: prediccion({
    pausaTras: { linea: 'L2', visita: 2 },
    pregunta: '¿Qué habrá en la salida al terminar?',
    pistas: ['Mira qué dato tiene ahora medida.', 'Cada posición se recorre una vez.', 'Cuenta los elementos de piezas_ya.'],
    evidenciaVisible: 'El diagrama muestra piezas_ya y el dato de medida.',
    comprobacion: 'Ejecuta la línea 3 y sigue avanzando: cuenta las líneas de Salida.',
    opciones: [
      ['-999, -999 y luego 888.', 'for toma cada posición, también las repetidas.', true],
      ['Solo salen -999 y -999.', 'for también toma la última posición.'],
      ['Solo el último dato sale.', 'print() se ejecuta en cada vuelta.'],
      ['Una sola línea, la lista.', 'Se imprime medida, no la lista.'],
    ],
    justificacion: 'La línea 3 se ejecuta tres veces, una por posición.',
    esperado: { salida: '-999\n-999\n888', excepcion: null, listas: 1 },
  }),
  cierre: { idea: 'for ejecuta su bloque una vez por cada posición.', siguiente: null },
  transferencia: reto({
    situacion: 'Otra caja tiene dos piezas iguales.',
    codigo: ['caja = [2, 2]', 'for x in caja:', '    print(x)'],
    pregunta: '¿Cuántas líneas imprime?',
    opciones: [
      ['2\n2', 'Una por posición.', true],
      ['2', 'for no salta valores repetidos.'],
      ['[2, 2]', 'Se imprime x, no la lista.'],
    ],
    esperado: '2\n2',
  }),
};

export const piezas: Capitulo = {
  id: 'ferreteria',
  titulo: 'Piezas de una caja',
  tema: 'Estructuras, decisiones y funciones',
  situacion: 'Una caja guarda tres piezas medidas y un programa las muestra una por una.',
  terminos: [
    { termino: 'tipo', definicion: 'La clase de un dato, como texto o número entero. Decide qué se puede hacer con él.' },
    { termino: 'excepción', definicion: 'Aviso de error de Python. Cuando aparece, el programa ya no sigue con las líneas que faltan. Se dice que el programa la lanza.' },
    { termino: 'piezas_ya', definicion: 'Nombre de la lista con las medidas.', lineas: ['L1', 'L2'] },
    { termino: 'medida', definicion: 'Nombre que recibe una medida en cada vuelta.', lineas: ['L2', 'L3'] },
    { termino: 'variable', definicion: 'Un nombre que el programa da a un dato. Una flecha muestra a qué lista apunta.', lineas: ['L1'] },
    { termino: 'lista', definicion: 'Grupo ordenado de elementos entre corchetes [ ].', lineas: ['L1'] },
    { termino: 'for … in', definicion: 'Instrucción que toma, uno por uno, los elementos de una lista. Así la recorre.', lineas: ['L2'] },
    { termino: 'ciclo', definicion: 'Parte del programa que se ejecuta por vueltas.', lineas: ['L2'] },
    { termino: 'vuelta', definicion: 'Cada pasada del ciclo.', lineas: ['L2'] },
    { termino: 'sangría', definicion: 'Espacios al comienzo de una línea: depende de la de arriba.', lineas: ['L3'] },
    { termino: 'bloque', definicion: 'Las líneas con sangría que dependen juntas de la línea de arriba. La de arriba termina en dos puntos (:).', lineas: ['L3'] },
    { termino: 'int', definicion: 'Tipo de un número entero. Se escribe con dígitos, las cifras del 0 al 9.', lineas: ['L2'] },
    { termino: '=', definicion: 'El signo de asignar: deja en lo de la izquierda lo que resulta a la derecha. A la izquierda va un nombre o una posición.' },
    { termino: 'ejecutar', definicion: 'Hacer que Python cumpla lo que dice una línea del programa.' },
    { termino: 'memoria', definicion: 'Donde Python guarda los datos mientras el programa funciona. El dibujo la muestra.' },
    { termino: 'print()', definicion: 'Orden que muestra en el cuadro «Salida» lo que recibe entre paréntesis ( ).', lineas: ['L3'] },
  ],
  invitacion: '¿Qué imprime un ciclo que muestra cada pieza?',
  conceptos: ['Recorrido con for'],
  objetivo: 'Seguir un ciclo que imprime cada elemento.',
  variantePredeterminada: 'tres-piezas',
  variantes: [unica],
  ampliacion: {
    regla: 'for visita cada posición de la lista, en orden.',
    errorFrecuente: 'Creer que un valor repetido se visita una sola vez.',
    ejemplo: 'Con notas = [3, 3], un for da dos vueltas.',
  },
  ayudaDocente: ['Cuenta en voz alta las vueltas mientras avanza el ciclo.'],
};
