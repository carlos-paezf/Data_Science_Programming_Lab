import type { Comparador, Instruccion } from '../domain/tipos';
import { prediccion, reto } from './redaccion';
import type { Capitulo, Variante } from './tipos';

const programa = (retrasos: readonly number[], operador: Comparador): Instruccion[] => [
  { id: 'L1', op: 'asignar-lista', nombre: 'retrasos', elementos: retrasos },
  { id: 'L2', op: 'asignar-lista', nombre: 'aceptados', elementos: [] },
  {
    id: 'L3',
    op: 'para',
    variable: 'minutos',
    lista: 'retrasos',
    cuerpo: [
      {
        id: 'L4',
        op: 'si',
        condicion: { clase: 'comparar', nombre: 'minutos', operador, umbral: 10 },
        cuerpo: [{ id: 'L5', op: 'agregar', lista: 'aceptados', elemento: 'minutos' }],
      },
    ],
  },
  { id: 'L6', op: 'imprimir', nombre: 'aceptados' },
];

const comun = (retrasos: readonly number[], operador: Comparador) => ({
  instrucciones: programa(retrasos, operador),
  anotaciones: {
    L1: 'Crea la lista retrasos, medidos en minutos.',
    L2: 'Crea una lista vacía y la nombra aceptados.',
    L3: 'Toma el siguiente retraso y lo nombra minutos; si no queda ninguno, termina el ciclo.',
    L4: `Pregunta si minutos es ${operador === '>' ? 'mayor que 10' : 'mayor o igual que 10'}.`,
    L5: 'Agrega minutos al final de aceptados.',
    L6: 'Muestra aceptados.',
  },
  datosPrevistos: [{ nombre: 'retrasos', texto: `[${retrasos.join(', ')}]` }],
});

const RETRASOS = [12, 8, 10, 15];

const basePrediccion = {
  pausaTras: { linea: 'L3', visita: 3 },
  pregunta: '¿Qué ocurre con el 10 y cómo continúa el recorrido?',
  pistas: [
    'Mira en memoria qué dato tiene ahora el nombre minutos.',
    'Mira el signo de la línea 4. ¿Se cumple cuando los dos números son iguales?',
    'Compara minutos con el número de la línea 4 y mira cuántos datos de retrasos faltan.',
  ],
  evidenciaVisible: 'El diagrama muestra retrasos, aceptados y el dato que tiene ahora el nombre minutos.',
  comprobacion: 'Ejecuta la línea 4 y sigue avanzando hasta la cuarta vuelta: mira si aceptados cambia y qué toma minutos.',
} as const;

const OMITE = 'Se omite el 10 y se examina el 15.';
const AGREGA = 'Se agrega el 10 y se examina el 15.';
const SUSTITUYE = 'El 10 reemplaza al 12 y sigue el 15.';
const TERMINA = 'El 10 no entra y el ciclo termina ahí.';

const SITUACION_RETO = 'Otro equipo aplica su regla a tres entregas, dos de ellas con el mismo retraso.';
const codigoReto = (retrasos: string, operador: Comparador) => [
  `retrasos = ${retrasos}`,
  'aceptados = []',
  'for minutos in retrasos:',
  `    if minutos ${operador} 10:`,
  '        aceptados.append(minutos)',
  'print(aceptados)',
];

const mayor: Variante = {
  id: 'mayor',
  version: '01',
  etiqueta: 'Regla: más de 10',
  etiquetaNeutra: 'Versión 1',
  proposito: 'Seguir qué hace la condición con un dato igual al límite.',
  consigna: 'Con la regla «más de diez minutos», ¿qué retrasos llegarán a aceptados?',
  comparacion: { con: 'mayor-igual', texto: 'Comparar con >=' },
  ...comun(RETRASOS, '>'),
  prediccion: prediccion({
    ...basePrediccion,
    opciones: [
      [AGREGA, 'Esta opción supone que la regla es >=. Aquí es >, que no incluye la igualdad.'],
      [OMITE, 'La igualdad queda fuera de >: 10 > 10 es falso. El ciclo pasa al siguiente registro.', true],
      [SUSTITUYE, 'Esta opción supone que append reemplaza. append agrega al final cuando se ejecuta; aquí la condición impide llegar a esa línea.'],
      [TERMINA, 'Esta opción supone que una condición falsa termina el ciclo. Solo omite el bloque de if; aún queda un dato por leer.'],
    ],
    justificacion: '10 > 10 es falso, así que la línea 5 no se ejecuta con ese dato. El ciclo toma después el 15.',
    esperado: {
      salida: '[12, 15]',
      excepcion: null,
      listas: 2,
      en: { punto: { linea: 'L3', visita: 4 }, nombre: 'aceptados', texto: '[12]' },
    },
  }),
  cierre: {
    idea: '«Más de 10» se escribe > y deja fuera el 10. Una condición falsa omite su bloque, no termina el ciclo.',
    siguiente: { varianteId: 'mayor-igual', texto: 'Probar con «10 o más»' },
  },
  transferencia: reto({
    situacion: SITUACION_RETO,
    codigo: codigoReto('[10, 10, 11]', '>'),
    pregunta: '¿Qué imprime este programa?',
    opciones: [
      ['[10, 10, 11]', 'Esta opción supone que > incluye la igualdad. 10 > 10 es falso.'],
      ['[11]', 'Solo 11 es mayor que 10; los dos registros de 10 quedan fuera.', true],
      ['[10, 11]', 'Esta opción supone que solo se omite el primer 10. Los dos se comparan con la misma regla.'],
      ['[]', 'Esta opción supone que el primer dato que no cumple termina el ciclo. El ciclo sigue hasta el 11.'],
    ],
    esperado: '[11]',
  }),
};

const mayorIgual: Variante = {
  id: 'mayor-igual',
  version: '02',
  etiqueta: 'Regla: 10 o más',
  etiquetaNeutra: 'Versión 2',
  proposito: 'Comprobar qué cambia cuando la regla se escribe con otro signo.',
  consigna: 'Con la regla «diez minutos o más», ¿qué retrasos llegarán a aceptados?',
  comparacion: { con: 'mayor', texto: 'Comparar con >' },
  ...comun(RETRASOS, '>='),
  prediccion: prediccion({
    ...basePrediccion,
    opciones: [
      [SUSTITUYE, 'Esta opción supone que append reemplaza. Aunque la condición se cumple, append agrega al final y conserva el 12.'],
      [TERMINA, 'El 10 sí entra, porque 10 >= 10 es verdadero. Llegar al límite no termina el ciclo; queda el 15.'],
      [AGREGA, '>= incluye la igualdad: 10 >= 10 es verdadero. Se agrega el 10 y el ciclo pasa al 15.', true],
      [OMITE, 'Esta opción supone que la regla es >. El signo >= también acepta un dato igual a 10.'],
    ],
    justificacion: '10 >= 10 es verdadero, así que la línea 5 agrega el 10 al final de aceptados. El ciclo toma después el 15.',
    esperado: {
      salida: '[12, 10, 15]',
      excepcion: null,
      listas: 2,
      en: { punto: { linea: 'L3', visita: 4 }, nombre: 'aceptados', texto: '[12, 10]' },
    },
  }),
  cierre: {
    idea: '«10 o más» se escribe >= e incluye el 10. El signo decide qué pasa en el límite.',
    siguiente: { varianteId: 'sin-datos', texto: 'Probar sin registros' },
  },
  transferencia: reto({
    situacion: SITUACION_RETO,
    codigo: codigoReto('[10, 10, 11]', '>='),
    pregunta: '¿Qué imprime este programa? Fíjate en los dos registros de 10.',
    opciones: [
      ['[11]', 'Esta opción supone que >= deja fuera la igualdad. La incluye.'],
      ['[10, 11]', 'Esta opción supone que un valor repetido entra una sola vez. Cada registro se examina por separado.'],
      ['[10, 10, 11]', 'Se conservan los dos 10: cada uno cumple >= y append agrega cada dato aunque ya haya otro igual.', true],
      ['[10, 10]', 'Esta opción supone que solo entran los iguales a 10. El 11 también cumple, porque es mayor.'],
    ],
    esperado: '[10, 10, 11]',
  }),
};

const sinDatos: Variante = {
  id: 'sin-datos',
  version: '03',
  etiqueta: 'Sin registros',
  etiquetaNeutra: 'Versión 3',
  proposito: 'Observar qué hace un ciclo cuando la lista no tiene elementos.',
  consigna: 'Si no hay registros de retrasos, ¿qué se ejecutará y qué se mostrará?',
  ...comun([], '>'),
  prediccion: prediccion({
    pausaTras: 'L2',
    pregunta: 'Si no hay registros, ¿qué se ejecutará a continuación?',
    pistas: [
      'Mira cuántos datos tiene retrasos.',
      'En cada vuelta, for toma un dato de la lista y ejecuta las líneas con sangría.',
      'Piensa cuántos datos puede tomar el ciclo aquí y qué línea queda fuera de su sangría.',
    ],
    evidenciaVisible: 'El diagrama muestra retrasos y aceptados, ambas sin elementos.',
    comprobacion: 'Ejecuta la línea 3 y mira cuál línea aparece como siguiente.',
    opciones: [
      ['Una vuelta sin dato: muestra [0].', 'Esta opción supone que el ciclo da al menos una vuelta con un cero. Sin datos no hay vueltas.'],
      ['Se detiene el programa y no muestra nada.', 'Esta opción supone que una lista vacía detiene el programa. No lo detiene: el for termina y sigue la línea 6.'],
      ['Una vuelta con un 10: muestra [10].', 'Esta opción supone que minutos recibe el número de la condición. El 10 solo sirve para comparar.'],
      ['No hay vueltas: print() muestra [].', 'Sin datos, for no da ninguna vuelta: no hay comparaciones y print muestra la lista vacía.', true],
    ],
    justificacion:
      'La línea 3 no encuentra datos: no asigna minutos, no compara y no agrega. La ejecución continúa en print(aceptados).',
    esperado: { salida: '[]', excepcion: null, listas: 2 },
  }),
  cierre: {
    idea: 'Un for sobre una lista vacía no da vueltas: su bloque no se ejecuta y el programa continúa después.',
    siguiente: null,
  },
  transferencia: reto({
    situacion: 'Más tarde llega un único registro.',
    codigo: codigoReto('[18]', '>'),
    pregunta: '¿Qué imprime este programa?',
    opciones: [
      ['[]', 'Esta opción supone que con un solo dato el ciclo no da vueltas. Da una.'],
      ['[18]', 'El ciclo da una vuelta; 18 > 10 es verdadero y se agrega.', true],
      ['18', 'Esta opción supone que se imprime el dato suelto. aceptados es una lista y se muestra con corchetes.'],
    ],
    esperado: '[18]',
  }),
};

export const demoras: Capitulo = {
  id: 'demoras',
  titulo: 'Retrasos en minutos',
  tema: 'Estructuras, decisiones y funciones',
  situacion:
    'Un equipo revisa los retrasos, en minutos, de hasta cuatro entregas y aparta los que cumplen una regla. A veces no hay registros.',
  terminos: [
    { termino: 'retrasos', definicion: 'Minutos de demora de cada entrega, en orden. En el programa, es el nombre de la lista que los guarda.', lineas: ['L1', 'L3'] },
    { termino: 'aceptados', definicion: 'Nombre de la lista donde se apartan los retrasos que cumplen la regla.', lineas: ['L2', 'L5', 'L6'] },
    { termino: 'minutos', definicion: 'Nombre que recibe un retraso distinto en cada vuelta.', lineas: ['L3', 'L4', 'L5'] },
    { termino: 'lista', definicion: 'Grupo ordenado de datos, cada uno un elemento, escrito entre corchetes [ ]. Cada uno tiene una posición, que se cuenta desde 0. [] es una lista vacía.', lineas: ['L1', 'L2'] },
    {
      termino: 'for … in',
      definicion: 'Orden que toma, uno por uno, los elementos de una lista y ejecuta por cada uno las líneas con sangría: así recorre la lista.',
      lineas: ['L3'],
    },
    { termino: 'ciclo', definicion: 'Parte del programa que se repite.', lineas: ['L3'] },
    { termino: 'vuelta', definicion: 'Cada una de las repeticiones de un ciclo.', lineas: ['L3'] },
    {
      termino: 'sangría',
      definicion: 'Espacios al comienzo de una línea. Indican que la línea depende de la de arriba.',
      lineas: ['L4', 'L5'],
    },
    {
      termino: 'if',
      definicion: 'Orden que ejecuta las líneas con sangría solo cuando la condición es verdadera.',
      lineas: ['L4'],
    },
    { termino: '>', definicion: 'Comparación «mayor que». Responde verdadero o falso.', lineas: ['L4'] },
    { termino: '>=', definicion: 'Comparación «mayor o igual que». Responde verdadero o falso.', lineas: ['L4'] },
    { termino: 'append', definicion: 'Orden que agrega un elemento al final de una lista. Se escribe tras su nombre, con un punto.', lineas: ['L5'] },
    { termino: '=', definicion: 'El signo de asignar: da a lo que está a la derecha el nombre que está a la izquierda.', lineas: ['L1', 'L2'] },
    { termino: 'excepción', definicion: 'Aviso de error de Python. Cuando aparece, el programa ya no sigue con las líneas que faltan. Se dice que el programa la lanza.' },
    { termino: 'tipo', definicion: 'La clase de un dato, como texto o número entero. Decide qué se puede hacer con él.' },
    { termino: 'ejecutar', definicion: 'Hacer que Python cumpla lo que dice una línea del programa.' },
    { termino: 'memoria', definicion: 'Donde Python guarda los datos mientras el programa funciona. El dibujo la muestra.' },
    { termino: 'print()', definicion: 'Orden que muestra en el cuadro «Salida» lo que recibe entre paréntesis ( ).', lineas: ['L6'] },
    { termino: 'variable', definicion: 'Un nombre que el programa da a un dato. Se dice que el nombre «apunta» a una lista cuando lleva a ella: lo muestra una flecha.', lineas: ['L1', 'L2', 'L3'] },
    { termino: 'condición', definicion: 'Pregunta, como comparar dos números, que se responde con verdadero (sí) o falso (no).', lineas: ['L4'] },
    { termino: 'bloque', definicion: 'Las líneas con sangría que dependen juntas de la línea de arriba, como la de un for o la de un if. La línea de arriba termina en dos puntos (:).', lineas: ['L3', 'L4', 'L5'] },
    { termino: 'int', definicion: 'Número entero, sin decimales. Junto a un valor en memoria, int es su tipo: la clase de dato que es.', lineas: ['L3', 'L4'] },
  ],
  invitacion: '¿Qué cambia entre «más de diez minutos» y «diez minutos o más»?',
  conceptos: ['Recorrido con for', 'Condición en el límite'],
  objetivo: 'Seguir un ciclo dato por dato y predecir qué elementos agrega una condición.',
  variantePredeterminada: 'mayor',
  variantes: [mayor, mayorIgual, sinDatos],
  comparaciones: [
    {
      variantes: ['mayor', 'mayor-igual'],
      rotulos: ['Más de 10', '10 o más'],
      rotulosCodigo: ['> 10', '>= 10'],
      nombre: 'Comparar las dos reglas',
      filas: ['minutos', 'aceptados'],
      desde: { linea: 'L4', visita: 3 },
      retorno: { linea: 'L3', visita: 3 },
      textoRetorno: 'Volver a la tercera entrega',
    },
  ],
  ampliacion: {
    regla: 'for visita cada elemento en orden; if decide, en cada vuelta, si se ejecuta su bloque.',
    errorFrecuente: 'Creer que una condición falsa termina el ciclo, o usar > cuando el límite también debe entrar.',
    ejemplo: 'Con edades = [20, 15], la condición edad > 18 se cumple con 20 y no con 15. El ciclo examina las dos.',
  },
  ayudaDocente: [
    'Pide decir en voz alta la regla antes de mirar la línea 4.',
    'En cada vuelta pregunta cuánto vale minutos y si la condición se cumple.',
    'Detente en el 10 y pide una predicción antes de ejecutar la línea 4.',
    'Compara las dos reglas y busca el dato en el que se separan.',
  ],
};
