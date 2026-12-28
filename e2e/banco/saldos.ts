// Banco: el ciclo con condición en los límites de tamaño (LIMITES): cuatro elementos, nombres de doce y enteros de
// cuatro cifras. Solo datos; se ve únicamente en /banco/.
import { prediccion, reto } from '../../src/content/redaccion';
import type { Capitulo, Variante } from '../../src/content/tipos';

const SALDOS = [-999, 100, -100, 888];
const QUEDAN = 'Queda la lista [100, 888].';

const corte: Variante = {
  id: 'corte-estricto',
  version: '01',
  etiqueta: 'Más de -100',
  etiquetaNeutra: 'Versión 1',
  proposito: 'Seguir una condición con números negativos.',
  consigna: 'Con «más de -100», ¿qué llega a aprobados?',
  instrucciones: [
    { id: 'L1', op: 'asignar-lista', nombre: 'saldo_dia', elementos: SALDOS },
    { id: 'L2', op: 'asignar-lista', nombre: 'aprobados', elementos: [] },
    {
      id: 'L3',
      op: 'para',
      variable: 'saldo',
      lista: 'saldo_dia',
      cuerpo: [
        {
          id: 'L4',
          op: 'si',
          condicion: { clase: 'comparar', nombre: 'saldo', operador: '>', umbral: -100 },
          cuerpo: [{ id: 'L5', op: 'agregar', lista: 'aprobados', elemento: 'saldo' }],
        },
      ],
    },
    { id: 'L6', op: 'imprimir', nombre: 'aprobados' },
  ],
  anotaciones: {
    L1: 'Crea la lista saldo_dia.',
    L2: 'Crea una lista vacía y la nombra aprobados.',
    L3: 'Toma el siguiente saldo; si no queda ninguno, termina el ciclo.',
    L4: 'Pregunta si saldo es mayor que -100.',
    L5: 'Agrega saldo al final de aprobados.',
    L6: 'Muestra aprobados.',
  },
  datosPrevistos: [{ nombre: 'saldo_dia', texto: `[${SALDOS.join(', ')}]` }],
  prediccion: prediccion({
    pausaTras: { linea: 'L3', visita: 2 },
    pregunta: '¿Qué habrá en aprobados al terminar?',
    pistas: ['Mira qué dato tiene ahora saldo.', 'Entre negativos, es mayor el más cercano a cero.', 'Compara cada saldo con -100.'],
    evidenciaVisible: 'El diagrama muestra las dos listas y saldo.',
    comprobacion: 'Ejecuta la línea 4 y sigue avanzando: mira qué entra en aprobados.',
    opciones: [
      [QUEDAN, '-999 y -100 no son mayores que -100.', true],
      ['Quedan [-100, 100, 888].', 'Un dato igual no es mayor que -100.'],
      ['Queda la lista [-999, -100].', 'Esos dos datos no cumplen la condición.'],
      ['No queda ningún saldo en ella.', 'Dos saldos sí cumplen la condición.'],
    ],
    justificacion: 'Solo 100 y 888 son mayores que -100.',
    esperado: { salida: '[100, 888]', excepcion: null, listas: 2 },
  }),
  cierre: { idea: 'Entre negativos, es mayor el que está más cerca de cero.', siguiente: null },
  transferencia: reto({
    situacion: 'Otra bodega revisa dos saldos.',
    codigo: ['for s in [-5, 2]:', '    if s > -5:', '        print(s)'],
    pregunta: '¿Qué imprime este programa?',
    opciones: [
      ['2', 'Solo 2 es mayor que -5.', true],
      ['-5', '-5 no es mayor que -5.'],
      ['-5\n2', 'La condición deja fuera el primero.'],
    ],
    esperado: '2',
  }),
};

export const saldos: Capitulo = {
  id: 'balance-de-bodega',
  titulo: 'Saldos de una bodega',
  tema: 'Estructuras, decisiones y funciones',
  situacion: 'Una bodega anota cuatro saldos y aparta los que superan un corte.',
  terminos: [
    { termino: 'variable', definicion: 'Un nombre que el programa da a un dato y que permite consultarlo después. Se dice que apunta a ese dato.' },
    { termino: 'tipo', definicion: 'La clase de un dato, como texto o número entero. Decide qué se puede hacer con él.' },
    { termino: 'int', definicion: 'Número entero, sin decimales. Junto a un valor en memoria, int es su tipo. Se escribe con dígitos, las cifras del 0 al 9.' },
    { termino: 'excepción', definicion: 'Aviso de error de Python. Cuando aparece, el programa ya no sigue con las líneas que faltan. Se dice que el programa la lanza.' },
    { termino: 'lista', definicion: 'Grupo ordenado de elementos, escrito entre corchetes. [] es una lista sin elementos.', lineas: ['L1', 'L2'] },
    { termino: 'for … in', definicion: 'Instrucción que toma, uno por uno, los elementos de una lista y ejecuta por cada uno las líneas con sangría. Así la recorre.', lineas: ['L3'] },
    { termino: 'ciclo', definicion: 'Parte del programa que se ejecuta por vueltas.', lineas: ['L3'] },
    { termino: 'condición', definicion: 'Pregunta que se responde con verdadero o falso.', lineas: ['L4'] },
    { termino: 'sangría', definicion: 'Espacios al comienzo de una línea: depende de la de arriba.', lineas: ['L4', 'L5'] },
    { termino: 'bloque', definicion: 'Las líneas con sangría que dependen juntas de la línea de arriba. La de arriba termina en dos puntos (:).', lineas: ['L4', 'L5'] },
    { termino: 'vuelta', definicion: 'Cada pasada del ciclo, con un dato de la lista.', lineas: ['L3'] },
    { termino: 'if', definicion: 'Instrucción que ejecuta las líneas con sangría solo cuando la condición es verdadera.', lineas: ['L4'] },
    { termino: 'append', definicion: 'Operación de una lista que agrega un elemento al final.', lineas: ['L5'] },
    { termino: '=', definicion: 'El signo de asignar: deja en lo de la izquierda lo que resulta a la derecha. A la izquierda va un nombre o una posición.' },
    { termino: 'ejecutar', definicion: 'Hacer que Python cumpla lo que dice una línea del programa.' },
    { termino: 'memoria', definicion: 'Donde Python guarda los datos mientras el programa funciona. El dibujo la muestra.' },
    { termino: 'print()', definicion: 'Orden que muestra en el cuadro «Salida» lo que recibe entre paréntesis ( ).', lineas: ['L6'] },
    { termino: 'saldo_dia', definicion: 'Nombre de la lista con los saldos.', lineas: ['L1', 'L3'] },
    { termino: 'aprobados', definicion: 'Nombre de la lista donde se apartan saldos.', lineas: ['L2', 'L5', 'L6'] },
    { termino: 'saldo', definicion: 'Nombre que recibe un saldo en cada vuelta.', lineas: ['L3', 'L4', 'L5'] },
    { termino: '>', definicion: 'Comparación «mayor que». Responde verdadero o falso.', lineas: ['L4'] },
  ],
  invitacion: '¿Qué saldos pasan un corte negativo?',
  conceptos: ['Recorrido con for'],
  objetivo: 'Seguir un ciclo que aparta datos con una condición.',
  variantePredeterminada: 'corte-estricto',
  variantes: [corte],
  ampliacion: {
    regla: 'a > b es verdadero solo si a es mayor que b.',
    errorFrecuente: 'Creer que -999 es mayor que -100 por tener cifras más grandes.',
    ejemplo: '-1 > -2 es verdadero.',
  },
  ayudaDocente: ['Pide ubicar los saldos en una recta numérica.'],
};
