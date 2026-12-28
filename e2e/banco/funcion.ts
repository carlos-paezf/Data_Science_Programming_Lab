// Banco: un caso con función, con otro nombre de función, parámetro distinto del argumento y media con decimales.
// Solo datos; se ve únicamente en /banco/ y nunca entra en dist/.
import type { Instruccion } from '../../src/domain/tipos';
import { type OpcionDef, prediccion, reto } from '../../src/content/redaccion';
import type { Capitulo, Variante } from '../../src/content/tipos';

const programa = (temperaturas: readonly number[]): Instruccion[] => [
  {
    id: 'L1',
    op: 'definir',
    funcion: 'media_dia',
    parametro: 'lecturas',
    cuerpo: [
      { id: 'L2', op: 'si', condicion: { clase: 'vacia', nombre: 'lecturas' }, cuerpo: [{ id: 'L3', op: 'devolver-none' }] },
      { id: 'L4', op: 'devolver-media', lista: 'lecturas' },
    ],
  },
  { id: 'L5', op: 'asignar-lista', nombre: 'temp_hoy', elementos: temperaturas },
  { id: 'L6', op: 'llamar', destino: 'resumen', funcion: 'media_dia', argumento: 'temp_hoy' },
  { id: 'L7', op: 'imprimir', nombre: 'resumen' },
];

const comun = (temperaturas: readonly number[]) => ({
  consigna: '¿Qué devolverá media_dia() con temp_hoy?',
  instrucciones: programa(temperaturas),
  anotaciones: {
    L1: 'Define la función media_dia, que recibe lecturas.',
    L2: 'Pregunta si lecturas no tiene elementos.',
    L3: 'Devuelve None y sale de la función.',
    L4: 'Devuelve la suma de lecturas dividida entre su cantidad.',
    L5: 'Crea la lista temp_hoy.',
    L6: 'Asigna a resumen lo que devuelve la llamada media_dia(temp_hoy).',
    L7: 'Muestra resumen.',
  },
  datosPrevistos: [{ nombre: 'temp_hoy', texto: `[${temperaturas.join(', ')}]` }],
});

const resultado = (opciones: readonly OpcionDef[], justificacion: string, salida: string) =>
  prediccion({
    pausaTras: { linea: 'L6', visita: 1 },
    pregunta: '¿Qué devolverá la función?',
    pistas: [
      'Mira qué lista recibe el nombre lecturas.',
      'La línea 2 decide cuál return se ejecuta.',
      'Cuenta los elementos de lecturas y sigue la línea con return que corresponda.',
    ],
    evidenciaVisible: 'El diagrama muestra que temp_hoy y lecturas llegan a la misma lista.',
    comprobacion: 'Ejecuta la línea 2 y sigue avanzando hasta que aparezca el valor devuelto.',
    opciones,
    justificacion,
    esperado: { salida, excepcion: null, listas: 1 },
  });

const codigoReto = (datos: string) => [
  'def media_dia(lecturas):',
  '    if not lecturas:',
  '        return None',
  '    return sum(lecturas) / len(lecturas)',
  `viento = ${datos}`,
  'print(media_dia(viento))',
];

const conLecturas: Variante = {
  id: 'con-lecturas',
  version: '01',
  etiqueta: 'Tres lecturas',
  etiquetaNeutra: 'Versión 1',
  proposito: 'Seguir una llamada hasta un promedio con decimales.',
  ...comun([-999, -998, -997]),
  prediccion: resultado(
    [
      ['Devuelve -998.0: la suma entre la cantidad.', 'La suma es -2994 y hay 3 lecturas: -2994 / 3 da -998.0.', true],
      ['Devuelve -2994: la suma de las lecturas.', 'Falta dividir entre la cantidad.'],
      ['Devuelve -998: un entero, sin decimales.', 'El signo / da siempre un número con decimales.'],
      ['Se detiene porque le falta un return.', 'La línea 4 tiene return y se ejecuta.'],
    ],
    'lecturas tiene elementos, así que la línea 4 calcula -2994 / 3.',
    '-998.0',
  ),
  cierre: {
    idea: 'El parámetro es el nombre que usa la función.',
    siguiente: { varianteId: 'sin-lecturas', texto: 'Probar con un día sin lecturas' },
  },
  transferencia: reto({
    situacion: 'Una veleta anota dos velocidades.',
    codigo: codigoReto('[5, 6]'),
    pregunta: '¿Qué imprime este programa?',
    opciones: [
      ['11', 'Falta dividir entre 2.'],
      ['5.5', 'La suma, 11, entre 2.', true],
      ['5', 'El signo / conserva los decimales.'],
    ],
    esperado: '5.5',
  }),
};

const sinLecturas: Variante = {
  id: 'sin-lecturas',
  version: '02',
  etiqueta: 'Sin lecturas',
  etiquetaNeutra: 'Versión 2',
  proposito: 'Observar qué devuelve la función cuando no recibe datos.',
  ...comun([]),
  prediccion: resultado(
    [
      ['Devuelve 0: no hay nada que sumar.', 'La función sale antes de sumar.'],
      ['Devuelve None: no hay lecturas.', 'La lista está vacía: se ejecuta return None.', true],
      ['Se detiene: divide entre cero.', 'return None sale antes de dividir.'],
      ['Devuelve 0.0: la media de nada.', 'La línea 3 devuelve otro valor.'],
    ],
    'not lecturas es verdadero: la línea 3 devuelve None.',
    'None',
  ),
  cierre: { idea: 'None indica que no hay un resultado.', siguiente: null },
  transferencia: reto({
    situacion: 'Una veleta no registró nada.',
    codigo: codigoReto('[]'),
    pregunta: '¿Qué imprime este programa?',
    opciones: [
      ['0', 'No llega a sumar.'],
      ['None', 'La lista vacía lleva a return None.', true],
      ['0.0', 'No llega a dividir.'],
    ],
    esperado: 'None',
  }),
};

export const estacion: Capitulo = {
  id: 'estacion',
  titulo: 'Lecturas de una estación del clima',
  tema: 'Estructuras, decisiones y funciones',
  situacion: 'Una estación guarda las temperaturas de un día. Puede no haber registrado ninguna.',
  terminos: [
    { termino: 'tipo', definicion: 'La clase de un dato, como texto o número entero. Decide qué se puede hacer con él.' },
    { termino: 'excepción', definicion: 'Aviso de error de Python. Cuando aparece, el programa ya no sigue con las líneas que faltan. Se dice que el programa la lanza.' },
    { termino: 'temp_hoy', definicion: 'Lecturas del día. En el programa, el nombre de la lista que las guarda.', lineas: ['L5', 'L6'] },
    { termino: 'resumen', definicion: 'Nombre que la línea 6 da a lo devuelto.', lineas: ['L6', 'L7'] },
    { termino: 'función', definicion: 'Líneas guardadas bajo un nombre, que se ejecutan al llamarlas.', lineas: ['L1', 'L6'] },
    { termino: 'def', definicion: 'Palabra con la que se define una función.', lineas: ['L1'] },
    { termino: 'parámetro', definicion: 'Nombre que la función usa para lo que recibe. Aquí es lecturas.', lineas: ['L1', 'L2', 'L4'] },
    { termino: 'llamada', definicion: 'Pedir que una función se ejecute.', lineas: ['L6'] },
    { termino: 'return', definicion: 'Orden que entrega un valor a la llamada y sale de la función.', lineas: ['L3', 'L4'] },
    { termino: 'if', definicion: 'Orden que ejecuta las líneas con sangría solo si la condición es verdadera.', lineas: ['L2'] },
    { termino: 'not', definicion: 'Palabra que invierte una condición. Ante una lista vacía el resultado es verdadero.', lineas: ['L2'] },
    { termino: 'None', definicion: 'Valor que significa «no hay un valor». No es 0. Su tipo es NoneType.', lineas: ['L3'] },
    { termino: 'sum()', definicion: 'Función que suma los números de una lista.', lineas: ['L4'] },
    { termino: 'len()', definicion: 'Función que cuenta los elementos de una lista.', lineas: ['L4'] },
    { termino: '/', definicion: 'División. Su resultado es un float, un número con decimales.', lineas: ['L4'] },
    { termino: '=', definicion: 'El signo de asignar: deja en lo de la izquierda lo que resulta a la derecha. A la izquierda va un nombre o una posición.' },
    { termino: 'ejecutar', definicion: 'Hacer que Python cumpla lo que dice una línea del programa.' },
    { termino: 'memoria', definicion: 'Donde Python guarda los datos mientras el programa funciona. El dibujo la muestra.' },
    { termino: 'print()', definicion: 'Orden que muestra en el cuadro «Salida» lo que recibe entre paréntesis ( ).', lineas: ['L7'] },
    { termino: 'variable', definicion: 'Un nombre que el programa da a un dato. Una flecha muestra a qué lista apunta.', lineas: ['L5', 'L6'] },
    { termino: 'lista', definicion: 'Grupo ordenado de elementos entre corchetes. [] es una lista vacía.', lineas: ['L2', 'L4', 'L5'] },
    { termino: 'condición', definicion: 'Pregunta que se responde con verdadero o falso.', lineas: ['L2'] },
    { termino: 'sangría', definicion: 'Espacios al comienzo de una línea: depende de la de arriba.', lineas: ['L2', 'L3', 'L4'] },
    { termino: 'bloque', definicion: 'Las líneas con sangría que dependen juntas de la línea de arriba. La de arriba termina en dos puntos (:).', lineas: ['L1', 'L2', 'L3'] },
    { termino: 'nombre local', definicion: 'Nombre que solo existe mientras la función trabaja, como lecturas.', lineas: ['L1', 'L4'] },
    { termino: 'float', definicion: 'Número con parte decimal, escrito con punto.', lineas: ['L4', 'L6', 'L7'] },
  ],
  invitacion: '¿Qué cambia cuando un día no tiene lecturas?',
  conceptos: ['Función y parámetro', 'Ausencia de datos'],
  objetivo: 'Seguir una llamada y predecir qué devuelve con datos y sin ellos.',
  variantePredeterminada: 'con-lecturas',
  variantes: [conLecturas, sinLecturas],
  ampliacion: {
    regla: 'return entrega un valor a la llamada y termina la función.',
    errorFrecuente: 'Creer que el parámetro debe llamarse como lo que se le pasa.',
    ejemplo: 'Con precios = [10, 20], sum(precios) es 30.',
  },
  ayudaDocente: ['Pregunta qué nombre usa la función para la lista que recibe.'],
};
