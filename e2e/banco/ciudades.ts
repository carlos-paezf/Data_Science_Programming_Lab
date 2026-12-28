// Banco: un ciclo con textos largos y un nombre de variable más largo de lo corriente, para auditar la maqueta.
import type { Instruccion } from '../../src/domain/tipos';
import { type OpcionDef, prediccion, reto } from '../../src/content/redaccion';
import type { Capitulo, Variante } from '../../src/content/tipos';

const programa = (ciudades: readonly string[]): Instruccion[] => [
  { id: 'L1', op: 'asignar-lista', nombre: 'recorrido', elementos: ciudades },
  { id: 'L2', op: 'para', variable: 'municipio', lista: 'recorrido', cuerpo: [{ id: 'L3', op: 'imprimir', nombre: 'municipio' }] },
];
const escrita = (l: readonly string[]) => `[${l.map((x) => `"${x}"`).join(', ')}]`;

const variante = (
  id: string,
  version: string,
  ciudades: readonly string[],
  opciones: readonly OpcionDef[],
  siguiente: string | null,
): Variante => ({
  id,
  version,
  etiqueta: `Orden ${Number(version)}`,
  etiquetaNeutra: `Versión ${Number(version)}`,
  proposito: 'Seguir un ciclo que muestra cada elemento en su orden.',
  consigna: '¿En qué orden aparecerán los nombres en la salida?',
  instrucciones: programa(ciudades),
  anotaciones: {
    L1: 'Crea la lista recorrido.',
    L2: 'Toma la siguiente ciudad; si no queda ninguna, termina el ciclo.',
    L3: 'Muestra municipio.',
  },
  datosPrevistos: [{ nombre: 'recorrido', texto: escrita(ciudades) }],
  prediccion: prediccion({
    pausaTras: { linea: 'L2', visita: 1 },
    pregunta: '¿Qué habrá en la salida al terminar el programa?',
    pistas: ['Mira qué dato tiene ahora municipio.', 'El ciclo recorre las posiciones en orden.', 'Cuenta los elementos de recorrido.'],
    evidenciaVisible: 'El diagrama muestra recorrido y municipio.',
    comprobacion: 'Ejecuta la línea 3 y mira la salida; después sigue hasta el final.',
    opciones,
    justificacion: 'La línea 3 se ejecuta una vez por posición, en el orden de la lista.',
    esperado: { salida: ciudades.join('\n'), excepcion: null, listas: 1 },
  }),
  cierre: {
    idea: 'for visita las posiciones de una lista en orden.',
    siguiente: siguiente ? { varianteId: siguiente, texto: 'Probar con la lista al revés' } : null,
  },
  transferencia: reto({
    situacion: 'Otra ruta anota dos paradas.',
    codigo: ['paradas = ["Paipa", "Sogamoso"]', 'for p in paradas:', '    print(p)'],
    pregunta: '¿Qué imprime este programa?',
    opciones: [
      ['Paipa\nSogamoso', 'Una línea por parada, en orden.', true],
      ['Sogamoso\nPaipa', 'El ciclo no empieza por el final.'],
      ['Sogamoso', 'print() se ejecuta en cada vuelta.'],
    ],
    esperado: 'Paipa\nSogamoso',
  }),
});

const norte = [
  'Tunja',
  'Chivatá',
  'Duitama',
];
const sur = [...norte].reverse();

export const ciudades: Capitulo = {
  id: 'recorrido-largo',
  titulo: 'Nombres de una ruta',
  tema: 'Estructuras, decisiones y funciones',
  situacion: 'Una ruta guarda tres nombres y un programa los muestra uno por uno.',
  terminos: [
    { termino: 'tipo', definicion: 'La clase de un dato, como texto o número entero. Decide qué se puede hacer con él.' },
    { termino: 'excepción', definicion: 'Aviso de error de Python. Cuando aparece, el programa ya no sigue con las líneas que faltan. Se dice que el programa la lanza.' },
    { termino: 'recorrido', definicion: 'Nombre de la lista con los nombres.', lineas: ['L1', 'L2'] },
    { termino: 'municipio', definicion: 'Nombre que recibe un elemento en cada vuelta.', lineas: ['L2', 'L3'] },
    { termino: 'variable', definicion: 'Un nombre que el programa da a un dato. Una flecha muestra a qué lista apunta.', lineas: ['L1'] },
    { termino: 'lista', definicion: 'Grupo ordenado de elementos entre corchetes [ ].', lineas: ['L1'] },
    { termino: 'for … in', definicion: 'Instrucción que toma, uno por uno, los elementos de una lista. Así la recorre.', lineas: ['L2'] },
    { termino: 'ciclo', definicion: 'Parte del programa que se ejecuta por vueltas.', lineas: ['L2'] },
    { termino: 'vuelta', definicion: 'Cada pasada del ciclo.', lineas: ['L2'] },
    { termino: 'sangría', definicion: 'Espacios al comienzo de una línea: depende de la de arriba.', lineas: ['L3'] },
    { termino: 'bloque', definicion: 'Las líneas con sangría que dependen juntas de la línea de arriba. La de arriba termina en dos puntos (:).', lineas: ['L3'] },
    { termino: 'str', definicion: 'Tipo de un texto.', lineas: ['L2'] },
    { termino: '=', definicion: 'El signo de asignar: deja en lo de la izquierda lo que resulta a la derecha. A la izquierda va un nombre o una posición.' },
    { termino: 'ejecutar', definicion: 'Hacer que Python cumpla lo que dice una línea del programa.' },
    { termino: 'memoria', definicion: 'Donde Python guarda los datos mientras el programa funciona. El dibujo la muestra.' },
    { termino: 'comillas', definicion: 'Signos, " o \', que delimitan un texto: marcan dónde empieza y dónde acaba.' },
    { termino: 'print()', definicion: 'Orden que muestra en el cuadro «Salida» lo que recibe entre paréntesis ( ).', lineas: ['L3'] },
  ],
  invitacion: '¿En qué orden muestra un ciclo los nombres?',
  conceptos: ['Recorrido con for'],
  objetivo: 'Seguir un ciclo que imprime cada elemento.',
  variantePredeterminada: 'ruta-uno',
  variantes: [
    variante(
      'ruta-uno',
      '01',
      norte,
      [
        ['Duitama es la que sale al final.', 'for sigue el orden de la lista.', true],
        ['Tunja es la que sale al final.', 'El ciclo no empieza por el final.'],
        ['Chivatá es la que sale al final.', 'El orden no cambia al imprimir.'],
        ['Solo sale una de las paradas.', 'print() se ejecuta en cada vuelta.'],
      ],
      'ruta-dos',
    ),
    variante(
      'ruta-dos',
      '02',
      sur,
      [
        ['Duitama es la que sale al final.', 'El ciclo no ordena por tamaño ni por letra.'],
        ['Tunja es la que sale al final.', 'for sigue el orden de la lista.', true],
        ['Chivatá es la que sale al final.', 'El orden no cambia al imprimir.'],
        ['Solo sale una de las paradas.', 'print() se ejecuta en cada vuelta.'],
      ],
      null,
    ),
  ],
  ampliacion: {
    regla: 'for visita cada posición de la lista, en orden.',
    errorFrecuente: 'Creer que el ciclo ordena los elementos antes de recorrerlos.',
    ejemplo: 'Con notas = [3, 1], un for toma primero el 3.',
  },
  ayudaDocente: ['Pide decir qué dato tiene ciudad en cada vuelta.'],
};
