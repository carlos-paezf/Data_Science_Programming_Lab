// Banco: un ejemplar de cada forma con diagrama `datos`, en sus límites de tamaño (LIMITES_DATOS): nombres de diez,
// columnas de siete, textos de cinco y enteros de tres cifras con signo. Las anotaciones no citan valores: el barrido
// los cambia. No importes aquí el catálogo publicado: al compilar el banco sería un ciclo de módulos.
import { GENERALES, igual, importar, imprimir, lista } from '../../src/content/comunesDatos';
import { prediccion, reto } from '../../src/content/redaccion';
import type { Capitulo, Variante } from '../../src/content/tipos';
import type { Instruccion } from '../../src/domain/tipos';

const TEMA = 'Banco: arreglos y tablas';

// ---- producto ----
const producto = (tercera: Instruccion, factor: number) => ({
  instrucciones: [
    { id: 'L1', op: 'importar', modulo: 'numpy' },
    { id: 'L2', op: 'asignar-lista', nombre: 'distancias', elementos: [-111, 0, 111] },
    tercera,
    { id: 'L4', op: 'multiplicar', destino: 'corregidas', origen: 'mediciones', factor },
    { id: 'L5', op: 'imprimir', nombre: 'corregidas' },
  ] satisfies Instruccion[],
  anotaciones: {
    L1: 'Carga NumPy y lo nombra np.',
    L2: 'Crea la lista distancias.',
    L3: 'Da el nombre mediciones a los datos.',
    L4: 'Aplica * a mediciones y nombra el resultado corregidas.',
    L5: 'Muestra corregidas.',
  },
  datosPrevistos: [{ nombre: 'distancias', texto: '[-111, 0, 111]' }],
});
const basesProducto = {
  pausaTras: 'L3',
  pregunta: '¿Qué guardará corregidas?',
  pistas: ['Mira si mediciones es una lista o un arreglo.', 'El signo * depende de eso.', 'Lee el número de la línea 4.'],
  evidenciaVisible: 'El diagrama muestra mediciones con sus tres valores.',
  comprobacion: 'Ejecuta la línea 4 y mira de dónde sale cada valor.',
} as const;
const retoProducto = reto({
  situacion: 'Otro programa aplica * 2 a una lista de un dato.',
  codigo: ['datos = [4]', 'print(datos * 2)'],
  pregunta: '¿Qué imprime este programa?',
  opciones: [
    ['[4, 4]', 'La lista se repite dos veces.', true],
    ['[8]', 'Una lista no multiplica sus números.'],
    ['[4, 2]', 'El 2 no se agrega a la lista.'],
  ],
  esperado: '[4, 4]',
});
const distanciasEnLista: Variante = {
  id: 'en-lista',
  version: '01',
  etiqueta: 'En una lista',
  etiquetaNeutra: 'Versión 1',
  proposito: 'Ver qué hace * con una lista de tres números.',
  consigna: '¿Qué hace * con esta lista?',
  ...producto({ id: 'L3', op: 'compartir', destino: 'mediciones', origen: 'distancias' }, 2),
  prediccion: prediccion({
    ...basesProducto,
    opciones: [
      ['[-222, 0, 222]: cada valor por 2', 'Una lista no multiplica sus números.'],
      ['[-111, 0, 111, -111, 0, 111]', 'La lista completa se repite dos veces.', true],
      ['[-111, 0, 111, 2]: suma un 2', 'El 2 no se agrega: dice cuántas veces se repite.'],
    ],
    justificacion: 'Con una lista, * repite el grupo completo.',
    esperado: { salida: '[-111, 0, 111, -111, 0, 111]', excepcion: null, listas: 2 },
  }),
  cierre: { idea: 'Con una lista, * repite el grupo.', siguiente: { varianteId: 'en-arreglo', texto: 'Probar con un arreglo' } },
  transferencia: retoProducto,
};
const distanciasEnArreglo: Variante = {
  id: 'en-arreglo',
  version: '02',
  etiqueta: 'En un arreglo',
  etiquetaNeutra: 'Versión 2',
  proposito: 'Ver qué hace * con un arreglo de tres números.',
  consigna: '¿Qué hace * con este arreglo?',
  ...producto({ id: 'L3', op: 'crear-arreglo', destino: 'mediciones', lista: 'distancias' }, 9),
  prediccion: prediccion({
    ...basesProducto,
    opciones: [
      ['[-999    0  999]: por 9', 'Cada valor se multiplica por 9 y conserva su posición.', true],
      ['[-111  0  111  9]: el 9', 'El 9 no se agrega: multiplica.'],
      ['[-999  999]: sin el 0', 'El 0 también se multiplica y sigue en su posición.'],
    ],
    justificacion: 'Con un arreglo, * multiplica cada valor.',
    esperado: { salida: '[-999    0  999]', excepcion: null, listas: 1 },
  }),
  cierre: { idea: 'Con un arreglo, * multiplica cada valor.', siguiente: null },
  transferencia: retoProducto,
};
export const distancias: Capitulo = {
  id: 'mapa-de-distancias',
  titulo: 'Mapa con distancias',
  tema: TEMA,
  situacion: 'Un equipo guarda tres distancias con signo y las corrige.',
  terminos: [
    { termino: 'distancias', definicion: 'Nombre de la lista con los tres datos.', lineas: ['L2'] },
    { termino: 'mediciones', definicion: 'Nombre de lo que se multiplica.', lineas: ['L3', 'L4'] },
    { termino: 'corregidas', definicion: 'Nombre de lo que se obtiene.', lineas: ['L4', 'L5'] },
    importar('NumPy', 'np'),
    lista('L2'),
    { termino: 'arreglo', definicion: 'Grupo ordenado de valores de un mismo tipo, creado con NumPy.', lineas: ['L3', 'L4'] },
    { termino: 'array()', definicion: 'Orden de NumPy que crea un arreglo. Se escribe np.array( ).', enCodigo: 'np.array(', lineas: ['L3'] },
    { termino: '*', definicion: 'El asterisco. Entre dos números, los multiplica.', lineas: ['L4'] },
    { termino: 'vuelta', definicion: 'Cada pasada completa por los elementos de un grupo.' },
    igual('L2', 'L3'),
    imprimir('L5'),
    { termino: 'forma', definicion: 'Cuántos valores tiene un arreglo. (3,) quiere decir que tiene tres valores seguidos.' },
    { termino: 'int64', definicion: 'Número entero, como lo guarda NumPy.' },
    ...GENERALES,
  ],
  invitacion: '¿Qué hace * con tres distancias?',
  conceptos: ['Lista y arreglo'],
  objetivo: 'Seguir cada valor hasta el resultado.',
  variantePredeterminada: 'en-lista',
  variantes: [distanciasEnLista, distanciasEnArreglo],
  ampliacion: { regla: '* repite una lista y multiplica un arreglo.', errorFrecuente: 'Creer que * hace siempre lo mismo.', ejemplo: 'Con pares = [2], pares * 2 da dos elementos.' },
  ayudaDocente: ['Señala de dónde sale cada valor.'],
};

// ---- reduccion ----
const reduccion = (eje: 0 | null) => ({
  instrucciones: [
    { id: 'L1', op: 'importar', modulo: 'numpy' },
    { id: 'L2', op: 'crear-matriz', nombre: 'mediciones', filas: [[-333, 333, 50], [-666, 666, -8]] },
    { id: 'L3', op: 'sumar', destino: 'resultante', arreglo: 'mediciones', eje },
    { id: 'L4', op: 'imprimir', nombre: 'resultante' },
  ] satisfies Instruccion[],
  anotaciones: {
    L1: 'Carga NumPy y lo nombra np.',
    L2: 'Crea el arreglo mediciones, con filas y columnas.',
    L3: 'Suma valores de mediciones.',
    L4: 'Muestra resultante.',
  },
  datosPrevistos: [{ nombre: 'mediciones', texto: 'np.array([[-333, 333, 50], [-666, 666, -8]])' }],
});
const basesReduccion = {
  pausaTras: 'L2',
  pregunta: '¿Qué guardará resultante?',
  pistas: ['Mira las filas y las columnas.', 'El eje 0 va de fila en fila.', 'Mira si la línea 3 indica un eje.'],
  evidenciaVisible: 'El diagrama muestra mediciones, con dos filas y tres columnas.',
  comprobacion: 'Ejecuta la línea 3 y mira qué celdas se juntan.',
} as const;
const retoReduccion = reto({
  situacion: 'Otro arreglo tiene dos filas de dos datos.',
  codigo: ['import numpy as np', 'pares = np.array([[1, 2], [3, 5]])', 'print(pares.sum())'],
  pregunta: '¿Qué imprime este programa?',
  opciones: [
    ['11', 'Se suman las cuatro celdas.', true],
    ['[4 7]', 'Para sumar por columnas hay que indicar un eje.'],
    ['[3 8]', 'Para sumar por filas hay que indicar un eje.'],
  ],
  esperado: '11',
});
const porColumna: Variante = {
  id: 'por-columna',
  version: '01',
  etiqueta: 'Con eje',
  etiquetaNeutra: 'Versión 1',
  proposito: 'Ver una suma por cada columna.',
  consigna: '¿Qué celdas se suman entre sí?',
  ...reduccion(0),
  prediccion: prediccion({
    ...basesReduccion,
    opciones: [
      ['[50 -8], por fila', 'Eso pasa al sumar cada fila.'],
      ['[-999  999   42]', 'Cada columna junta un valor de cada fila.', true],
      ['42, un solo número', 'Eso pasa cuando no se indica un eje.'],
    ],
    justificacion: 'El eje 0 suma hacia abajo, columna por columna.',
    esperado: { salida: '[-999  999   42]', excepcion: null, listas: 0 },
  }),
  cierre: { idea: 'El eje 0 deja un valor por columna.', siguiente: { varianteId: 'en-total', texto: 'Probar sin eje' } },
  transferencia: retoReduccion,
};
const enTotal: Variante = {
  id: 'en-total',
  version: '02',
  etiqueta: 'En total',
  etiquetaNeutra: 'Versión 2',
  proposito: 'Ver una sola suma con todas las celdas.',
  consigna: '¿Cuántos valores quedan al sumar?',
  ...reduccion(null),
  prediccion: prediccion({
    ...basesReduccion,
    opciones: [
      ['42: un solo número', 'Las seis celdas forman un grupo y su suma es 42.', true],
      ['[-999  999], dos', 'Sin eje no se suma por columnas.'],
      ['[50 -8], por fila', 'Sin eje no se suma por filas.'],
    ],
    justificacion: 'Las seis celdas se suman juntas.',
    esperado: { salida: '42', excepcion: null, listas: 0 },
  }),
  cierre: { idea: 'Sin eje se juntan las seis celdas.', siguiente: null },
  transferencia: retoReduccion,
};
export const planta: Capitulo = {
  id: 'planta-por-filas',
  titulo: 'Dos filas de una planta',
  tema: TEMA,
  situacion: 'Una planta guarda en dos filas lo que entra y lo que sale.',
  terminos: [
    { termino: 'mediciones', definicion: 'Nombre del arreglo con los datos.', lineas: ['L2', 'L3'] },
    { termino: 'resultante', definicion: 'Nombre de lo que se obtiene al sumar.', lineas: ['L3', 'L4'] },
    importar('NumPy', 'np'),
    { termino: 'arreglo', definicion: 'Grupo ordenado de valores de un mismo tipo, creado con NumPy. Con filas y columnas también se le dice matriz.', lineas: ['L2', 'L3'] },
    { termino: 'array()', definicion: 'Orden de NumPy que crea un arreglo. Se escribe np.array( ).', lineas: ['L2'] },
    { termino: 'sum()', definicion: 'Orden que suma los valores de un arreglo.', lineas: ['L3'] },
    { termino: 'axis', definicion: 'El eje por el que se avanza al sumar. El eje 0 va de fila en fila; el eje 1, de columna en columna.', lineas: ['L3'] },
    { termino: 'forma', definicion: 'Cuánto mide cada eje de un arreglo: (2, 3) son 2 filas y 3 columnas; (), un número suelto.', lineas: ['L2', 'L3'] },
    lista('L2'),
    igual('L2', 'L3'),
    imprimir('L4'),
    { termino: '+', definicion: 'Suma dos números.' },
    { termino: 'int64', definicion: 'Número entero, como lo guarda NumPy.' },
    ...GENERALES,
  ],
  invitacion: '¿Cuánto queda al sumar por un eje?',
  conceptos: ['Filas y columnas'],
  objetivo: 'Decir qué celdas junta cada suma.',
  variantePredeterminada: 'por-columna',
  variantes: [porColumna, enTotal],
  ampliacion: { regla: 'Cada eje junta otras celdas.', errorFrecuente: 'Creer que el eje 0 es la fila 0.', ejemplo: 'Dos filas sumadas por el eje 0 dejan una.' },
  ayudaDocente: ['Señala un grupo y su suma.'],
};

// ---- tabla-filtro ----
const filtro = (umbral: number) => ({
  instrucciones: [
    { id: 'L1', op: 'importar', modulo: 'pandas' },
    { id: 'L2', op: 'asignar-lista', nombre: 'estudiante', elementos: ['Ana', 'Elena', 'Tomás'] },
    { id: 'L3', op: 'asignar-lista', nombre: 'resultados', elementos: [-100, 0, 999] },
    { id: 'L4', op: 'crear-tabla', nombre: 'movimiento', columnas: [{ nombre: 'persona', lista: 'estudiante' }, { nombre: 'balance', lista: 'resultados' }] },
    { id: 'L5', op: 'comparar-columna', destino: 'aceptables', tabla: 'movimiento', columna: 'balance', operador: '>', umbral },
    { id: 'L6', op: 'filtrar', destino: 'escogidos_', tabla: 'movimiento', mascara: 'aceptables', columna: 'persona' },
    { id: 'L7', op: 'imprimir', nombre: 'escogidos_' },
  ] satisfies Instruccion[],
  anotaciones: {
    L1: 'Carga pandas y lo nombra pd.',
    L2: 'Crea la lista estudiante.',
    L3: 'Crea la lista resultados.',
    L4: 'Crea la tabla movimiento con las dos listas.',
    L5: 'Compara cada balance con un número.',
    L6: 'Toma la columna persona de las filas con True.',
    L7: 'Muestra escogidos_.',
  },
  datosPrevistos: [{ nombre: 'estudiante', texto: '["Ana", "Elena", "Tomás"]' }, { nombre: 'resultados', texto: '[-100, 0, 999]' }],
});
const basesFiltro = {
  pausaTras: 'L4',
  pregunta: '¿Qué filas quedarán?',
  pistas: ['Mira el balance de cada fila.', 'El signo > no incluye la igualdad.', 'Compara cada balance con el número de la línea 5.'],
  evidenciaVisible: 'El diagrama muestra la tabla movimiento, con su índice.',
  comprobacion: 'Ejecuta la línea 5 y después la línea 6.',
} as const;
const retoFiltro = reto({
  situacion: 'Otra tabla guarda dos notas.',
  codigo: ['import pandas as pd', 'notas = pd.DataFrame({"nota": [3, 8]})', 'altas = notas.loc[notas["nota"] > 5, "nota"]', 'print(altas.sum())'],
  pregunta: '¿Qué imprime este programa?',
  opciones: [
    ['8', 'Solo pasa el 8.', true],
    ['11', 'El 3 no cumple la regla.'],
    ['1', 'La suma no es el número de la fila.'],
  ],
  esperado: '8',
});
const conDos: Variante = {
  id: 'pasan-dos',
  version: '01',
  etiqueta: 'Más de -100',
  etiquetaNeutra: 'Versión 1',
  proposito: 'Ver qué filas pasan la regla.',
  consigna: '¿Quiénes pasan la regla?',
  ...filtro(-100),
  prediccion: prediccion({
    ...basesFiltro,
    opciones: [
      ['Elena y Tomás, con 0 y 1', 'Las filas no se numeran de nuevo.'],
      ['Elena y Tomás, con 1 y 2', 'Cada fila conserva su etiqueta de la tabla.', true],
      ['Las tres, también Ana', 'El balance de Ana es igual al límite y > no lo incluye.'],
    ],
    justificacion: '0 y 999 son mayores que -100: pasan las filas 1 y 2.',
    esperado: { salida: '1    Elena\n2    Tomás\nName: persona, dtype: object', excepcion: null, listas: 2 },
  }),
  cierre: { idea: 'Las filas 1 y 2 conservan su etiqueta.', siguiente: { varianteId: 'pasa-nadie', texto: 'Probar con más de 999' } },
  transferencia: retoFiltro,
};
const conNadie: Variante = {
  id: 'pasa-nadie',
  version: '02',
  etiqueta: 'Más de 999',
  etiquetaNeutra: 'Versión 2',
  proposito: 'Ver qué queda con otro límite.',
  consigna: '¿Quiénes pasan ahora la regla?',
  ...filtro(999),
  prediccion: prediccion({
    ...basesFiltro,
    opciones: [
      ['Queda una serie vacía', 'Ningún balance es mayor que 999.', true],
      ['Queda Tomás, con el 2', 'Su balance es igual al límite y > no lo incluye.'],
      ['Queda Ana, con el 0', 'Su balance es el menor de los tres.'],
    ],
    justificacion: 'Ninguno pasa de 999: la serie queda sin filas.',
    esperado: { salida: 'Series([], Name: persona, dtype: object)', excepcion: null, listas: 2 },
  }),
  cierre: { idea: 'Sin filas que cumplan, el programa termina bien.', siguiente: null },
  transferencia: retoFiltro,
};
export const libreta: Capitulo = {
  id: 'libreta-de-saldos',
  titulo: 'Libreta y saldos',
  tema: TEMA,
  situacion: 'Un grupo guarda el balance de tres personas y elige algunas.',
  terminos: [
    { termino: 'movimiento', definicion: 'Nombre de la tabla.', lineas: ['L4', 'L5', 'L6'] },
    { termino: 'aceptables', definicion: 'Nombre de la máscara.', lineas: ['L5', 'L6'] },
    { termino: 'escogidos_', definicion: 'Nombre de lo que se obtiene.', lineas: ['L6', 'L7'] },
    importar('pandas', 'pd'),
    { termino: 'DataFrame()', definicion: 'Orden de pandas que crea una tabla con filas y columnas. Se escribe pd.DataFrame( ).', lineas: ['L4'] },
    { termino: 'índice', definicion: 'Las etiquetas que identifican las filas. Entre corchetes [ ] se indica qué filas se piden.', lineas: ['L4', 'L6'] },
    { termino: 'máscara', definicion: 'Respuestas True o False, una por fila, que dicen cuáles filas pasan.', lineas: ['L5', 'L6'] },
    { termino: 'True y False', definicion: 'Verdadero y falso. Su tipo es bool.', lineas: ['L5', 'L6'] },
    { termino: '>', definicion: 'Comparación «mayor que».', lineas: ['L5'] },
    { termino: 'loc', definicion: 'Orden que toma de una tabla las filas y la columna indicadas entre corchetes.', lineas: ['L6'] },
    { termino: 'serie', definicion: 'Una sola columna de datos de pandas, con su índice.', lineas: ['L5', 'L6', 'L7'] },
    { termino: 'clave', definicion: 'Texto entre comillas y corchetes [ ] que dice qué columna se quiere.', lineas: ['L5'] },
    { termino: 'diccionario', definicion: 'Datos escritos entre llaves { }. Aquí, cada columna va con su nombre, dos puntos (:) y sus valores.', lineas: ['L4'] },
    lista('L2', 'L3', 'L4'),
    igual('L2', 'L3', 'L4'),
    imprimir('L7'),
    { termino: 'dtype: object', definicion: 'El tipo de los datos de una serie. object es el que pandas da aquí a los textos.', lineas: ['L7'] },
    { termino: 'sum()', definicion: 'Orden que suma los valores de una serie.' },
    ...GENERALES,
  ],
  invitacion: '¿Qué filas pasan la regla?',
  conceptos: ['Máscara por fila'],
  objetivo: 'Decir qué filas quedan y con qué índice.',
  variantePredeterminada: 'pasan-dos',
  variantes: [conDos, conNadie],
  ampliacion: { regla: 'loc deja las filas con True.', errorFrecuente: 'Creer que las filas se numeran de nuevo.', ejemplo: 'Si solo pasa la fila 4, conserva el 4.' },
  ayudaDocente: ['Señala las filas que pasan.'],
};
