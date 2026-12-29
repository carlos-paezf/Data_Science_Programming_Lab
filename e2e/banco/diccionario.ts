// Banco: un diccionario de dos claves, con una variante que pide una clave ausente (KeyError).
import type { Instruccion } from '../../src/domain/tipos';
import { type OpcionDef, prediccion, reto } from '../../src/content/redaccion';
import type { Capitulo, Variante } from '../../src/content/tipos';

const programa = (clave: string): Instruccion[] => [
  {
    id: 'L1',
    op: 'asignar-diccionario',
    nombre: 'horas_dia',
    entradas: [
      
      { clave: 'tardanza', valores: [-120, 930] },
      { clave: 'nocturno', valores: [720, 999] },
    ],
  },
  { id: 'L2', op: 'leer-clave', destino: 'turno_hoy', diccionario: 'horas_dia', clave },
  { id: 'L3', op: 'leer-posicion', destino: 'salida', tupla: 'turno_hoy', indice: 1 },
  { id: 'L4', op: 'imprimir', nombre: 'salida' },
];

const comun = (clave: string) => ({
  consigna: `¿Qué dato llega si se pide "${clave}"?`,
  instrucciones: programa(clave),
  anotaciones: {
    L1: 'Crea horas_dia: cada turno lleva a un par de minutos.',
    L2: `Busca la clave "${clave}" en horas_dia y da el nombre turno_hoy a lo que encuentre.`,
    L3: 'Pide la posición 1 de turno_hoy y la nombra salida.',
    L4: 'Muestra salida.',
  },
  datosPrevistos: [{ nombre: 'horas_dia', texto: '{"tardanza": (-120, 930), "nocturno": (720, 999)}' }],
});

const resultado = (opciones: readonly OpcionDef[], justificacion: string, salida: string | null, excepcion: 'KeyError' | null) =>
  prediccion({
    pausaTras: { linea: 'L1', visita: 1 },
    pregunta: '¿Qué ocurrirá al ejecutar el programa?',
    pistas: [
      'La línea 2 pide una clave: búscala entre las de horas_dia.',
      'En memoria se ve cada clave con su par.',
      'Ejecuta las líneas 2 y 3 y mira qué se señala.',
    ],
    evidenciaVisible: 'El diagrama muestra las claves de horas_dia y sus pares.',
    comprobacion: 'Ejecuta la línea 2 y mira qué ocurre antes de seguir.',
    opciones,
    justificacion,
    esperado: { salida, excepcion, listas: 0 },
  });

const codigoReto = (clave: string) => [
  'sillas = {"X": (3, 6), "Y": (4, 8)}',
  `fila = sillas["${clave}"]`,
  'print(fila[0])',
];

const tarde: Variante = {
  id: 'turno-b',
  version: '01',
  etiqueta: 'Turno tardanza',
  etiquetaNeutra: 'Versión 1',
  proposito: 'Seguir una clave hasta su par y leer una posición.',
  ...comun('tardanza'),
  prediccion: resultado(
    [
      ['salida recibe 930 min.', 'tardanza lleva a (-120, 930): la posición 1 es 930.', true],
      ['salida recibe -120 min.', 'Las posiciones se cuentan desde 0.'],
      ['Se detiene en la línea 3.', 'El par de la clave tardanza tiene posición 1.'],
      ['Se detiene en la línea 2.', 'La clave tardanza existe.'],
    ],
    'horas_dia["tardanza"] es (-120, 930) y su posición 1 es 930.',
    '930',
    null,
  ),
  cierre: { idea: 'La clave elige el par y la posición elige el dato.', siguiente: { varianteId: 'sin-turno', texto: 'Pedir un turno que no está' } },
  transferencia: reto({
    situacion: 'Un salón guarda pares de sillas por fila.',
    codigo: codigoReto('Y'),
    pregunta: '¿Qué imprime este programa?',
    opciones: [
      ['8', 'Es la posición 1.'],
      ['4', 'La clave Y lleva a (4, 8) y la posición 0 es 4.', true],
      ['3', 'Es de la clave X.'],
    ],
    esperado: '4',
  }),
};

const sinTurno: Variante = {
  id: 'sin-turno',
  version: '02',
  etiqueta: 'Turno festivos',
  etiquetaNeutra: 'Versión 2',
  proposito: 'Comprobar qué ocurre al pedir una clave que no está.',
  ...comun('festivos'),
  prediccion: resultado(
    [
      ['salida recibe 999, de nocturno.', 'Python no toma la clave más cercana.'],
      ['salida recibe None, sin minuto.', 'Pedir con corchetes una clave ausente no da None.'],
      ['Se detiene con KeyError en la línea 2.', 'No hay clave festivos: Python lanza KeyError.', true],
      ['Se detiene en la línea 3 sin salida.', 'El programa no llega a la línea 3.'],
    ],
    'No existe la clave festivos, así que la línea 2 lanza KeyError.',
    null,
    'KeyError',
  ),
  cierre: { idea: 'Pedir una clave ausente detiene el programa con KeyError.', siguiente: null },
  transferencia: reto({
    situacion: 'Un salón guarda pares de sillas por fila.',
    codigo: codigoReto('X'),
    pregunta: '¿Qué imprime este programa?',
    opciones: [
      ['6', 'Es la posición 1.'],
      ['3', 'La clave X lleva a (3, 6) y la posición 0 es 3.', true],
      ['4', 'Es de la clave Y.'],
    ],
    esperado: '3',
  }),
};

export const turnos: Capitulo = {
  id: 'turnos',
  titulo: 'Turnos de una portería',
  tema: 'Estructuras, decisiones y funciones',
  situacion: 'Una portería guarda el minuto de entrada y el de salida de cada turno.',
  terminos: [
    { termino: 'tipo', definicion: 'La clase de un dato, como texto o número entero. Decide qué se puede hacer con él.' },
    { termino: 'None', definicion: 'Valor especial de Python que significa «no hay un valor». No es el número 0. Su tipo es NoneType.' },
    { termino: 'horas_dia', definicion: 'Nombre del diccionario con los turnos.', lineas: ['L1', 'L2'] },
    { termino: 'diccionario', definicion: 'Datos guardados por clave, escritos entre llaves { }. Cada clave va con dos puntos (:) y su dato.', lineas: ['L1'] },
    { termino: 'clave', definicion: 'Lo que se escribe entre corchetes [ ] para pedir un dato del diccionario. Si es un texto, va entre comillas.', lineas: ['L1', 'L2'] },
    { termino: 'tupla', definicion: 'Grupo ordenado entre paréntesis ( ) que no cambia.', lineas: ['L1', 'L2', 'L3'] },
    { termino: 'índice', definicion: 'Número que señala una posición, contada desde 0. Va entre corchetes [ ].', lineas: ['L3'] },
    { termino: 'variable', definicion: 'Un nombre que el programa da a un dato. Una flecha muestra a qué apunta.', lineas: ['L1', 'L2'] },
    { termino: 'int', definicion: 'Tipo de un número entero. Se escribe con dígitos, las cifras del 0 al 9.', lineas: ['L3'] },
    { termino: 'KeyError', definicion: 'Excepción que aparece cuando se pide una clave que el diccionario no tiene.', lineas: ['L2'] },
    { termino: 'excepción', definicion: 'Aviso de error de Python. Cuando aparece, el programa ya no sigue con las líneas que faltan. Se dice que el programa la lanza.', lineas: ['L2'] },
    { termino: '=', definicion: 'El signo de asignar: deja en lo de la izquierda lo que resulta a la derecha. A la izquierda va un nombre o una posición.' },
    { termino: 'ejecutar', definicion: 'Hacer que Python cumpla lo que dice una línea del programa.' },
    { termino: 'memoria', definicion: 'Donde Python guarda los datos mientras el programa funciona. El dibujo la muestra.' },
    { termino: 'longitud', definicion: 'Cantidad de datos que guarda un grupo, como una tupla.' },
    { termino: 'print()', definicion: 'Orden que muestra en el cuadro «Salida» lo que recibe entre paréntesis ( ).', lineas: ['L4'] },
  ],
  invitacion: '¿Qué pasa al pedir un turno que no existe?',
  conceptos: ['Diccionario y tupla', 'Clave ausente'],
  objetivo: 'Seguir una consulta por clave y predecir qué ocurre con el dato pedido.',
  variantePredeterminada: 'turno-b',
  variantes: [tarde, sinTurno],
  ampliacion: {
    regla: 'd[clave] entrega el dato de esa clave o lanza KeyError.',
    errorFrecuente: 'Creer que una clave ausente da un valor vacío.',
    ejemplo: 'Con precios = {"pan": 2}, precios["pan"] es 2.',
  },
  ayudaDocente: ['Señala la clave en la línea 2 y la entrada que selecciona.'],
};
