// Segundo ejemplo de docs/guia-caso.md: un caso con ciclo, condición, valores repetidos, pausa en una visita concreta
// y comparación propia. Solo datos. Se ve únicamente en /banco/; nunca entra en dist/.
import type { Comparador, Instruccion } from '../../src/domain/tipos';
import { prediccion, reto } from '../../src/content/redaccion';
import type { Capitulo, Variante } from '../../src/content/tipos';

const ALTURAS = [7, 8, 7, 9];

const programa = (operador: Comparador): Instruccion[] => [
  { id: 'L1', op: 'asignar-lista', nombre: 'alturas', elementos: ALTURAS },
  { id: 'L2', op: 'asignar-lista', nombre: 'elegidas', elementos: [] },
  {
    id: 'L3',
    op: 'para',
    variable: 'altura',
    lista: 'alturas',
    cuerpo: [
      {
        id: 'L4',
        op: 'si',
        condicion: { clase: 'comparar', nombre: 'altura', operador, umbral: 7 },
        cuerpo: [{ id: 'L5', op: 'agregar', lista: 'elegidas', elemento: 'altura' }],
      },
    ],
  },
  { id: 'L6', op: 'imprimir', nombre: 'elegidas' },
];

const comun = (operador: Comparador) => ({
  instrucciones: programa(operador),
  anotaciones: {
    L1: 'Crea la lista alturas, medidas en centímetros.',
    L2: 'Crea una lista vacía y la nombra elegidas.',
    L3: 'Toma la siguiente altura y la nombra altura; si no queda ninguna, termina el ciclo.',
    L4: `Pregunta si altura es ${operador === '>' ? 'mayor que 7' : 'mayor o igual que 7'}.`,
    L5: 'Agrega altura al final de elegidas.',
    L6: 'Muestra elegidas.',
  },
  datosPrevistos: [{ nombre: 'alturas', texto: `[${ALTURAS.join(', ')}]` }],
});

// El 7 aparece dos veces: la pausa es la tercera visita a la línea 3, no la primera.
const basePrediccion = {
  pausaTras: { linea: 'L3', visita: 3 },
  pregunta: '¿Qué ocurre con este segundo 7 y cómo continúa el recorrido?',
  pistas: [
    'Mira en memoria qué dato tiene ahora el nombre altura.',
    'Cada dato de la lista se examina por separado, aunque su valor ya haya salido antes.',
    'Compara altura con el número de la línea 4 y cuenta cuántos datos de alturas faltan.',
  ],
  evidenciaVisible: 'El diagrama muestra alturas, elegidas y el dato que tiene ahora el nombre altura.',
  comprobacion: 'Ejecuta la línea 4 y sigue avanzando hasta la cuarta vuelta: mira si elegidas cambia y qué toma altura.',
} as const;

const OMITE = 'Se omite el 7 y se examina el 9.';
const AGREGA = 'Se agrega el 7 y se examina el 9.';
const TERMINA = 'El 7 repetido termina ya el ciclo.';
const NO_LEE = 'El 7 ya visto no se vuelve a leer.';

const codigoReto = (operador: Comparador) => [
  'alturas = [7, 7, 8]',
  'elegidas = []',
  'for altura in alturas:',
  `    if altura ${operador} 7:`,
  '        elegidas.append(altura)',
  'print(elegidas)',
];
const SITUACION_RETO = 'Otra bandeja tiene tres plántulas y dos de ellas miden lo mismo.';

const masDe: Variante = {
  id: 'mas-de-7',
  version: '02',
  etiqueta: 'Regla: más de 7',
  etiquetaNeutra: 'Versión 2',
  proposito: 'Seguir qué hace la condición con un dato repetido que es igual al límite.',
  consigna: 'Con la regla «más de siete», ¿qué llegará a elegidas?',
  comparacion: { con: 'desde-7', texto: 'Comparar con >=' },
  ...comun('>'),
  prediccion: prediccion({
    ...basePrediccion,
    opciones: [
      [AGREGA, 'Esta opción supone que la regla es >=. Aquí es >, que deja fuera la igualdad: 7 > 7 es falso.'],
      [OMITE, '7 > 7 es falso, igual que con el primer 7. El ciclo pasa al dato siguiente.', true],
      [TERMINA, 'Esta opción supone que un valor repetido o una condición falsa terminan el ciclo. for recorre toda la lista.'],
      [NO_LEE, 'Esta opción supone que for salta los valores repetidos. Toma cada posición de la lista, una por una.'],
    ],
    justificacion: '7 > 7 es falso, así que la línea 5 no se ejecuta con ese dato. El ciclo toma después el 9.',
    esperado: {
      salida: '[8, 9]',
      excepcion: null,
      listas: 2,
      en: { punto: { linea: 'L3', visita: 4 }, nombre: 'elegidas', texto: '[8]' },
    },
  }),
  cierre: {
    idea: '«Más de 7» se escribe > y deja fuera cada 7, todas las veces que aparezca.',
    siguiente: { varianteId: 'desde-7', texto: 'Probar con «7 o más»' },
  },
  transferencia: reto({
    situacion: SITUACION_RETO,
    codigo: codigoReto('>'),
    pregunta: '¿Qué imprime este programa?',
    opciones: [
      ['[7, 7, 8]', 'Esta opción supone que > incluye la igualdad. 7 > 7 es falso.'],
      ['[8]', 'Solo 8 es mayor que 7; los dos datos de 7 quedan fuera.', true],
      ['[7, 8]', 'Esta opción supone que solo se omite el primer 7. Los dos se comparan con la misma regla.'],
    ],
    esperado: '[8]',
  }),
};

const desde: Variante = {
  id: 'desde-7',
  version: '01',
  etiqueta: 'Regla: 7 o más',
  etiquetaNeutra: 'Versión 1',
  proposito: 'Comprobar que cada dato repetido que cumple la regla se agrega.',
  consigna: 'Con la regla «siete o más», ¿qué llegará a elegidas?',
  comparacion: { con: 'mas-de-7', texto: 'Comparar con >' },
  ...comun('>='),
  prediccion: prediccion({
    ...basePrediccion,
    opciones: [
      [TERMINA, 'Esta opción supone que un valor repetido termina el ciclo. for recorre toda la lista; queda el 9.'],
      [NO_LEE, 'Esta opción supone que for salta los valores repetidos. Toma cada posición de la lista, una por una.'],
      [AGREGA, '7 >= 7 es verdadero: append agrega este 7 aunque elegidas ya tenga otro. Después se toma el 9.', true],
      [OMITE, 'Esta opción supone que la regla es >. El signo >= también acepta un dato igual a 7.'],
    ],
    justificacion: '7 >= 7 es verdadero, así que la línea 5 agrega este 7 al final de elegidas. El ciclo toma después el 9.',
    esperado: {
      salida: '[7, 8, 7, 9]',
      excepcion: null,
      listas: 2,
      en: { punto: { linea: 'L3', visita: 4 }, nombre: 'elegidas', texto: '[7, 8, 7]' },
    },
  }),
  cierre: {
    idea: '«7 o más» se escribe >= e incluye cada 7. append agrega aunque el valor ya esté en la lista.',
    siguiente: null,
  },
  transferencia: reto({
    situacion: SITUACION_RETO,
    codigo: codigoReto('>='),
    pregunta: '¿Qué imprime este programa? Fíjate en los dos datos de 7.',
    opciones: [
      ['[8]', 'Esta opción supone que >= deja fuera la igualdad. La incluye.'],
      ['[7, 8]', 'Esta opción supone que un valor repetido entra una sola vez. Cada dato se examina por separado.'],
      ['[7, 7, 8]', 'Los dos 7 cumplen >= y append agrega cada uno, seguidos del 8.', true],
    ],
    esperado: '[7, 7, 8]',
  }),
};

export const umbral: Capitulo = {
  id: 'vivero',
  titulo: 'Plántulas de un vivero comunitario que ya alcanzan la altura necesaria para trasplantarse',
  tema: 'Estructuras, decisiones y funciones',
  situacion: 'Un vivero mide en centímetros cuatro plántulas y aparta las que cumplen una regla para trasplantarlas.',
  terminos: [
    { termino: 'variable', definicion: 'Un nombre que el programa da a un dato y que permite consultarlo después. Se dice que apunta a ese dato.' },
    { termino: 'tipo', definicion: 'La clase de un dato, como texto o número entero. Decide qué se puede hacer con él.' },
    { termino: 'int', definicion: 'Número entero, sin decimales. Junto a un valor en memoria, int es su tipo. Se escribe con dígitos, las cifras del 0 al 9.' },
    { termino: 'excepción', definicion: 'Aviso de error de Python. Cuando aparece, el programa ya no sigue con las líneas que faltan. Se dice que el programa la lanza.' },
    { termino: 'alturas', definicion: 'Medida de cada plántula, en orden. En el programa, es el nombre de la lista que las guarda.', lineas: ['L1', 'L3'] },
    { termino: 'elegidas', definicion: 'Nombre de la lista donde se apartan las alturas que cumplen la regla.', lineas: ['L2', 'L5', 'L6'] },
    { termino: 'altura', definicion: 'Nombre que recibe una medida distinta en cada vuelta.', lineas: ['L3', 'L4', 'L5'] },
    { termino: 'lista', definicion: 'Grupo ordenado de elementos, escrito entre corchetes. [] es una lista sin elementos.', lineas: ['L1', 'L2'] },
    { termino: 'for … in', definicion: 'Instrucción que toma, uno por uno, los elementos de una lista y ejecuta por cada uno las líneas con sangría. Así la recorre.', lineas: ['L3'] },
    { termino: 'ciclo', definicion: 'Parte del programa que se ejecuta por vueltas.', lineas: ['L3'] },
    { termino: 'condición', definicion: 'Pregunta que se responde con verdadero o falso.', lineas: ['L4'] },
    { termino: 'sangría', definicion: 'Espacios al comienzo de una línea: depende de la de arriba.', lineas: ['L4', 'L5'] },
    { termino: 'bloque', definicion: 'Las líneas con sangría que dependen juntas de la línea de arriba. La de arriba termina en dos puntos (:).', lineas: ['L4', 'L5'] },
    { termino: 'vuelta', definicion: 'Cada pasada del ciclo, con un dato de la lista.', lineas: ['L3'] },
    { termino: 'if', definicion: 'Instrucción que ejecuta las líneas con sangría solo cuando la condición es verdadera.', lineas: ['L4'] },
    { termino: '>', definicion: 'Comparación «mayor que». Responde verdadero o falso.', lineas: ['L4'] },
    { termino: '>=', definicion: 'Comparación «mayor o igual que». Responde verdadero o falso.', lineas: ['L4'] },
    { termino: 'append', definicion: 'Operación de una lista que agrega un elemento al final.', lineas: ['L5'] },
    { termino: '=', definicion: 'El signo de asignar: deja en lo de la izquierda lo que resulta a la derecha. A la izquierda va un nombre o una posición.' },
    { termino: 'ejecutar', definicion: 'Hacer que Python cumpla lo que dice una línea del programa.' },
    { termino: 'memoria', definicion: 'Donde Python guarda los datos mientras el programa funciona. El dibujo la muestra.' },
    { termino: 'print()', definicion: 'Orden que muestra en el cuadro «Salida» lo que recibe entre paréntesis ( ).', lineas: ['L6'] },
  ],
  invitacion: '¿Qué pasa cuando una medida igual al límite aparece dos veces?',
  conceptos: ['Recorrido con for', 'Valores repetidos en el límite'],
  objetivo: 'Seguir un ciclo dato por dato y predecir qué agrega una condición cuando un valor se repite.',
  variantePredeterminada: 'mas-de-7',
  variantes: [masDe, desde],
  comparaciones: [
    {
      variantes: ['mas-de-7', 'desde-7'],
      rotulos: ['Más de 7', '7 o más'],
      rotulosCodigo: ['> 7', '>= 7'],
      nombre: 'Comparar las dos reglas de trasplante',
      filas: ['altura', 'elegidas'],
      desde: { linea: 'L4', visita: 3 },
      retorno: { linea: 'L3', visita: 3 },
      textoRetorno: 'Volver a la tercera medida',
    },
  ],
  ampliacion: {
    regla: 'for visita cada posición de la lista, aunque su valor ya haya aparecido antes.',
    errorFrecuente: 'Creer que un valor repetido se examina o se agrega una sola vez.',
    ejemplo: 'Con notas = [3, 3], un for da dos vueltas.',
  },
  ayudaDocente: [
    'Pide contar cuántas vueltas habrá antes de ejecutar la línea 3.',
    'En el segundo 7 pregunta si cambia algo por haberlo visto antes.',
  ],
};
