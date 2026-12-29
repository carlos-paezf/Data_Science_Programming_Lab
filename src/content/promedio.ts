import type { Instruccion } from '../domain/tipos';
import { type OpcionDef, prediccion, reto } from './redaccion';
import type { Capitulo, Variante } from './tipos';

const programa = (notas: readonly number[]): Instruccion[] => [
  {
    id: 'L1',
    op: 'definir',
    funcion: 'promedio',
    parametro: 'datos',
    cuerpo: [
      { id: 'L2', op: 'si', condicion: { clase: 'vacia', nombre: 'datos' }, cuerpo: [{ id: 'L3', op: 'devolver-none' }] },
      { id: 'L4', op: 'devolver-media', lista: 'datos' },
    ],
  },
  { id: 'L5', op: 'asignar-lista', nombre: 'notas', elementos: notas },
  { id: 'L6', op: 'llamar', destino: 'media', funcion: 'promedio', argumento: 'notas' },
  { id: 'L7', op: 'imprimir', nombre: 'media' },
];

const comun = (notas: readonly number[]) => ({
  consigna: `Con notas = [${notas.join(', ')}], ¿qué devolverá promedio() y por qué?`,
  instrucciones: programa(notas),
  anotaciones: {
    L1: 'Define la función promedio, que recibe datos. Definirla no ejecuta todavía sus líneas.',
    L2: 'Comprueba si datos no tiene elementos.',
    L3: 'Devuelve None y sale de la función.',
    L4: 'Devuelve la suma de datos dividida entre su cantidad.',
    L5: 'Crea la lista notas.',
    L6: 'Asigna a media lo que devuelve la llamada promedio(notas).',
    L7: 'Muestra media.',
  },
  datosPrevistos: [{ nombre: 'notas', texto: `[${notas.join(', ')}]` }],
});

const resultado = (defs: readonly OpcionDef[], justificacion: string, salida: string) =>
  prediccion({
    pausaTras: { linea: 'L6', visita: 1 },
    pregunta: '¿Qué devolverá la función y por qué?',
    pistas: [
      'Mira qué lista recibe el nombre datos al llamar la función.',
      'La línea 2 decide cuál return se ejecuta. Fíjate en qué pregunta not datos sobre la lista.',
      'Cuenta los elementos de datos, elige la línea con return que corresponde y haz lo que dice.',
    ],
    evidenciaVisible: 'El diagrama muestra que notas y datos llegan a la misma lista, con sus elementos.',
    comprobacion: 'Ejecuta la línea 2 y sigue avanzando hasta que aparezca «Devuelto»: mira por cuál return pasa el programa.',
    opciones: defs,
    justificacion,
    esperado: { salida, excepcion: null, listas: 1 },
  });

const codigoReto = (ultimas: readonly string[]) => [
  'def promedio(datos):',
  '    if not datos:',
  '        return None',
  '    return sum(datos) / len(datos)',
  ...ultimas,
];

const varias: Variante = {
  id: 'varias',
  version: '01',
  etiqueta: 'Tres notas',
  etiquetaNeutra: 'Versión 1',
  proposito: 'Seguir una llamada desde sus datos hasta el valor que devuelve.',
  ...comun([3, 4, 5]),
  prediccion: resultado(
    [
      ['Devuelve 4.0: la suma dividida entre 3.', 'datos tiene elementos, así que la línea 4 calcula 12 / 3. El signo / da 4.0, un número con decimales.', true],
      ['Devuelve 12: la suma, sin dividir nada.', 'Esta opción supone que la función termina al sumar. La línea 4 además divide entre la cantidad.'],
      ['Devuelve None: toma la lista como vacía.', 'Esta opción supone que not datos es verdadero. datos tiene tres notas, así que es falso.'],
      ['Se detiene: intenta dividir entre cero.', 'Esta opción supone que no hay notas que contar. datos tiene tres, así que se divide entre 3 y no entre cero.'],
    ],
    'La lista no está vacía: la línea 4 divide la suma, 12, entre la cantidad, 3. Devuelve 4.0 (en español, 4,0).',
    '4.0',
  ),
  cierre: {
    idea: 'Una función recibe datos, calcula y devuelve un valor. La llamada recibe ese valor; print() lo muestra.',
    siguiente: { varianteId: 'ninguna', texto: 'Probar con un grupo sin notas' },
  },
  transferencia: reto({
    situacion: 'Un equipo anota cuántos minutos duraron dos tareas.',
    codigo: codigoReto(['duraciones = [3, 4]', 'print(promedio(duraciones))']),
    pregunta: '¿Qué imprime este programa?',
    opciones: [
      ['7', 'Esta opción supone que solo se suma. También se divide entre 2.'],
      ['3.5', 'La suma, 7, se divide entre 2 y da 3.5.', true],
      ['3', 'Esta opción supone que la división descarta los decimales. El signo / los conserva.'],
    ],
    esperado: '3.5',
  }),
};

const ninguna: Variante = {
  id: 'ninguna',
  version: '02',
  etiqueta: 'Sin notas',
  etiquetaNeutra: 'Versión 2',
  proposito: 'Observar qué hace la función cuando no recibe notas.',
  ...comun([]),
  prediccion: resultado(
    [
      ['Devuelve 0: la suma de una lista vacía es 0.', 'Esta opción supone que la función devuelve la suma. Con datos vacíos no llega a sumar.'],
      ['Devuelve 0.0: el promedio de nada vale cero.', 'Esta opción supone que sin notas el promedio es cero. La línea 3 devuelve otro valor, que indica que no hay dato.'],
      ['Devuelve None: no hay notas que promediar.', 'La lista está vacía, así que not datos es verdadero y se ejecuta return None.', true],
      ['Se detiene: intenta dividir entre cero notas.', 'Esta opción supone que se llega a la línea 4. return None sale de la función antes de dividir.'],
    ],
    'not datos es verdadero: la línea 3 devuelve None y la función termina sin dividir.',
    'None',
  ),
  demostracion: { tras: 'L3', texto: 'None aquí es «sin notas», no cero.' },
  cierre: {
    idea: 'None indica que no hay un resultado. No es lo mismo que un resultado igual a cero.',
    siguiente: { varianteId: 'un-cero', texto: 'Probar con una nota de cero' },
  },
  transferencia: reto({
    situacion: 'Un sensor anota sus mediciones en una lista. Un día puede no medir nada.',
    codigo: codigoReto(['mediciones = ___', 'print(promedio(mediciones))']),
    pregunta: '¿Qué lista indica que no hay mediciones, de modo que se imprima None?',
    opciones: [
      ['[8]', 'Esta opción supone que una sola medición cuenta como ninguna. La lista tiene un elemento: se imprime 8.0.'],
      ['[2, 8]', 'Esta opción supone que esta lista no tiene mediciones. Tiene dos: se imprime 5.0.'],
      ['[]', 'No tiene elementos: not datos es verdadero y la función devuelve None.', true],
    ],
    esperado: 'None',
  }),
};

const unCero: Variante = {
  id: 'un-cero',
  version: '03',
  etiqueta: 'Una nota de cero',
  etiquetaNeutra: 'Versión 3',
  proposito: 'Distinguir entre los elementos de una lista y el valor que tienen.',
  ...comun([0]),
  prediccion: resultado(
    [
      ['Devuelve None: una nota de 0 cuenta como nada.', 'Esta opción supone que not mira el valor de la nota. Mira la lista, que tiene un elemento.'],
      ['Devuelve 0.0: hay una nota y su valor es cero.', 'La lista tiene un elemento: la línea 4 calcula 0 / 1 y obtiene 0.0.', true],
      ['Devuelve 0: con una sola nota no se divide.', 'Esta opción supone que la línea 4 se salta la división. Divide siempre, y / da un número con decimales.'],
      ['Se detiene: la división entre cero no se puede.', 'Esta opción supone que se divide entre la nota. Se divide entre la cantidad de notas, que es 1.'],
    ],
    'datos tiene un elemento, así que not datos es falso. La línea 4 calcula 0 / 1 y devuelve 0.0 (en español, 0,0).',
    '0.0',
  ),
  demostracion: { tras: 'L4', texto: 'La nota vale cero, pero existe: 0.0 es un promedio.' },
  cierre: {
    idea: 'Una lista con un cero no está vacía: hay una nota, y su valor es cero.',
    siguiente: null,
  },
  transferencia: reto({
    situacion: 'Una estación anota los milímetros de lluvia de dos días; uno fue seco.',
    codigo: codigoReto(['lluvia = [0, 6]', 'print(promedio(lluvia))']),
    pregunta: '¿Qué imprime este programa?',
    opciones: [
      ['6.0', 'Esta opción supone que el cero no se cuenta. El día seco también es un dato.'],
      ['None', 'Esta opción supone que un cero deja la lista vacía. La lista tiene dos elementos.'],
      ['3.0', 'La suma, 6, se divide entre 2 días.', true],
    ],
    esperado: '3.0',
  }),
};

export const promedio: Capitulo = {
  id: 'promedio',
  titulo: 'Notas de un grupo',
  tema: 'Estructuras, decisiones y funciones',
  situacion: 'Una persona prepara un informe de resultados. Algunos grupos pueden no tener ninguna nota registrada.',
  terminos: [
    { termino: 'notas', definicion: 'Calificaciones de un grupo. En el programa, es el nombre de la lista que las guarda.', lineas: ['L5', 'L6'] },
    { termino: 'media', definicion: 'Nombre que la línea 6 da a lo que devuelve la función.', lineas: ['L6', 'L7'] },
    {
      termino: 'función',
      definicion: 'Líneas guardadas bajo un nombre, que se ejecutan solo cuando se pide por ese nombre.',
      lineas: ['L1', 'L6'],
    },
    { termino: 'def', definicion: 'Palabra con la que se define una función: le da nombre y guarda sus líneas sin ejecutarlas.', lineas: ['L1'] },
    { termino: 'parámetro', definicion: 'Nombre que la función usa para lo que recibe. Aquí es datos.', lineas: ['L1', 'L2', 'L4'] },
    { termino: 'llamada', definicion: 'Pedir que una función se ejecute, escribiendo su nombre y entre paréntesis lo que recibe.', lineas: ['L6'] },
    { termino: 'return', definicion: 'Orden que entrega un valor a la llamada y sale de la función. No muestra nada.', lineas: ['L3', 'L4'] },
    { termino: 'if', definicion: 'Orden que ejecuta las líneas con sangría solo cuando la condición es verdadera.', lineas: ['L2'] },
    { termino: 'not', definicion: 'Palabra que invierte una condición. Delante de una lista, el resultado es verdadero cuando la lista no tiene elementos.', lineas: ['L2'] },
    { termino: 'None', definicion: 'Valor especial de Python que significa «no hay un valor». No es el número 0. Su tipo, la clase de dato, es NoneType.', lineas: ['L3'] },
    { termino: 'sum()', definicion: 'Función que suma los números de una lista.', lineas: ['L4'] },
    { termino: 'len()', definicion: 'Función que cuenta los elementos de una lista.', lineas: ['L4'] },
    { termino: '/', definicion: 'División. Su resultado es siempre un float, un número con decimales.', lineas: ['L4'] },
    { termino: '=', definicion: 'El signo de asignar: da a lo que está a la derecha el nombre que está a la izquierda.', lineas: ['L5', 'L6'] },
    { termino: 'excepción', definicion: 'Aviso de error de Python. Cuando aparece, el programa ya no sigue con las líneas que faltan. Se dice que el programa la lanza.' },
    { termino: 'tipo', definicion: 'La clase de un dato, como texto o número entero. Decide qué se puede hacer con él.' },
    { termino: 'ejecutar', definicion: 'Hacer que Python cumpla lo que dice una línea del programa.' },
    { termino: 'memoria', definicion: 'Donde Python guarda los datos mientras el programa funciona. El dibujo la muestra.' },
    { termino: 'print()', definicion: 'Orden que muestra en el cuadro «Salida» lo que recibe entre paréntesis ( ).', lineas: ['L7'] },
    { termino: 'variable', definicion: 'Un nombre que el programa da a un dato. Se dice que el nombre «apunta» a una lista cuando lleva a ella: lo muestra una flecha.', lineas: ['L5', 'L6'] },
    { termino: 'lista', definicion: 'Grupo ordenado de datos, cada uno un elemento, escrito entre corchetes [ ]. Cada uno tiene una posición, que se cuenta desde 0. [] es una lista vacía.', lineas: ['L2', 'L4', 'L5'] },
    { termino: 'condición', definicion: 'Comprobación que se responde con verdadero (sí) o falso (no).', lineas: ['L2'] },
    { termino: 'sangría', definicion: 'Espacios al comienzo de una línea. Indican que la línea depende de la de arriba.', lineas: ['L2', 'L3', 'L4'] },
    { termino: 'bloque', definicion: 'Las líneas con sangría que dependen juntas de la línea de arriba, como la de un def o la de un if. La línea de arriba termina en dos puntos (:).', lineas: ['L1', 'L2', 'L3'] },
    { termino: 'nombre local', definicion: 'Nombre que solo existe mientras la función trabaja, como datos. En el dibujo aparece dentro de promedio().', lineas: ['L1', 'L4'] },
    { termino: 'float', definicion: 'Número con parte decimal, escrito con punto. Junto a un valor en memoria, float es su tipo: la clase de dato que es.', lineas: ['L4', 'L7'] },
  ],
  invitacion: '¿Cómo se distingue un grupo sin notas de otro que obtuvo cero?',
  conceptos: ['Función y valor devuelto', 'Ausencia de datos y cero'],
  objetivo: 'Seguir una llamada a una función y predecir qué devuelve cuando hay datos, cuando no los hay y cuando valen cero.',
  variantePredeterminada: 'varias',
  variantes: [varias, ninguna, unCero],
  ampliacion: {
    regla: 'return entrega un valor a la llamada y termina la función; print() lo muestra en la salida.',
    errorFrecuente: 'Usar 0 para decir «no hay datos»: se confunde con un resultado que de verdad vale cero.',
    ejemplo: 'Con precios = [10, 20], sum(precios) es 30 y len(precios) es 2.',
  },
  ayudaDocente: [
    'Distingue en voz alta definir la función y llamarla.',
    'Al llamar a la función, sigue la flecha de datos hasta la lista.',
    'Señala a dónde va el valor que entrega return.',
    'Compara «Sin notas» con «Una nota de cero»: cuenta los elementos de cada lista.',
  ],
};
