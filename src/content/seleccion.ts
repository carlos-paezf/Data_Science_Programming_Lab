import type { Instruccion } from '../domain/tipos';
import { GENERALES, igual, importar, imprimir, lista, TEMA_DATOS } from './comunesDatos';
import { prediccion, reto } from './redaccion';
import type { Capitulo, Variante } from './tipos';

const comun = (operador: '>' | '>=', umbral: number) => ({
  instrucciones: [
    { id: 'L1', op: 'importar', modulo: 'pandas' },
    { id: 'L2', op: 'asignar-lista', nombre: 'letras', elementos: ['A', 'B', 'C'] },
    { id: 'L3', op: 'asignar-lista', nombre: 'puntos', elementos: [78, 80, 94] },
    { id: 'L4', op: 'crear-tabla', nombre: 'becas', columnas: [{ nombre: 'beca', lista: 'letras' }, { nombre: 'puntaje', lista: 'puntos' }] },
    { id: 'L5', op: 'comparar-columna', destino: 'mascara', tabla: 'becas', columna: 'puntaje', operador, umbral },
    { id: 'L6', op: 'filtrar', destino: 'elegidas', tabla: 'becas', mascara: 'mascara', columna: 'beca' },
    { id: 'L7', op: 'imprimir', nombre: 'elegidas' },
  ] satisfies Instruccion[],
  anotaciones: {
    L1: 'Carga pandas y lo nombra pd.',
    L2: 'Crea la lista letras, con el nombre de cada beca.',
    L3: 'Crea la lista puntos, en el mismo orden.',
    L4: 'Crea una tabla con las dos listas y la nombra becas.',
    L5: `Comprueba, fila por fila, si el puntaje es ${operador === '>' ? 'mayor que' : 'mayor o igual que'} ${umbral}.`,
    L6: 'Toma la columna beca de las filas que tienen True en mascara.',
    L7: 'Muestra elegidas.',
  },
  datosPrevistos: [{ nombre: 'letras', texto: '["A", "B", "C"]' }, { nombre: 'puntos', texto: '[78, 80, 94]' }],
});

const basePrediccion = {
  pausaTras: 'L4',
  pregunta: '¿Qué filas quedarán en elegidas y con qué índice?',
  pistas: [
    'Mira el puntaje de cada fila de becas y el número que tiene a su izquierda.',
    'Mira el signo de la línea 5. ¿Se cumple cuando los dos números son iguales?',
    'Compara cada puntaje con el número de la línea 5. La línea 6 usa esas respuestas para elegir filas.',
  ],
  evidenciaVisible: 'El diagrama muestra becas: el índice, la beca y el puntaje de cada fila.',
  comprobacion: 'Ejecuta la línea 5, mira qué filas cumplen, y después la línea 6.',
} as const;

const desde80: Variante = {
  id: 'desde-80',
  version: '01',
  etiqueta: 'Puntaje >= 80',
  etiquetaNeutra: 'Versión 1',
  proposito: 'Ver qué filas pasan una comparación y con qué índice quedan.',
  consigna: 'Con la regla «80 o más», ¿qué becas llegarán a elegidas?',
  ...comun('>=', 80),
  prediccion: prediccion({
    ...basePrediccion,
    opciones: [
      ['Las filas B y C, con índices 0 y 1', 'Las filas son esas, pero no se numeran de nuevo: cada una conserva la etiqueta que tenía en becas.'],
      ['Solo la fila C, con el índice 2', 'Esta opción supone que la regla es >. El signo >= también acepta un puntaje igual a 80.'],
      ['Las filas B y C, con índices 1 y 2', '80 >= 80 y 94 >= 80 son True. Cada fila conserva su etiqueta de becas.', true],
      ['Las tres filas, con índices 0, 1 y 2', 'La fila 0 tiene 78, y 78 >= 80 es False: queda fuera.'],
    ],
    justificacion: '78 no cumple; 80 y 94 sí. La línea 6 deja las filas 1 y 2, que conservan esos números como índice.',
    esperado: { salida: '1    B\n2    C\nName: beca, dtype: object', excepcion: null, listas: 2 },
  }),
  cierre: {
    idea: 'La máscara dice qué filas pasan. Las que pasan conservan su etiqueta: no se numeran desde 0.',
    siguiente: { varianteId: 'sobre-80', texto: 'Probar con > 80' },
  },
  transferencia: reto({
    situacion: 'Otra tabla guarda tres cursos con sus cupos. El programa pide después la etiqueta 2.',
    codigo: [
      'import pandas as pd',
      'cursos = pd.DataFrame({"curso": ["P", "Q", "R"], "cupos": [5, 9, 7]})',
      'grandes = cursos.loc[cursos["cupos"] >= 7, "curso"]',
      'print(grandes.loc[2])',
    ],
    pregunta: '¿Qué imprime este programa?',
    opciones: [
      ['R', 'R estaba en la fila 2 de cursos y conserva esa etiqueta en grandes.', true],
      ['Q', 'Q cumple la regla, pero su etiqueta es 1: la que tenía en cursos.'],
      ['P', 'P tiene 5 cupos y no cumple la regla: queda fuera.'],
    ],
    esperado: 'R',
  }),
};

const sobre80: Variante = {
  id: 'sobre-80',
  version: '02',
  etiqueta: 'Puntaje > 80',
  etiquetaNeutra: 'Versión 2',
  proposito: 'Comprobar qué cambia cuando la regla se escribe con otro signo.',
  consigna: 'Con la regla «más de 80», ¿qué becas llegarán a elegidas?',
  ...comun('>', 80),
  prediccion: prediccion({
    ...basePrediccion,
    opciones: [
      ['Las filas B y C, con índices 1 y 2', 'Esta opción supone que la regla es >=. Aquí es >, que no incluye la igualdad.'],
      ['Solo la fila C, con el índice 2', '80 > 80 es False: solo pasa la fila con 94, y conserva su etiqueta.', true],
      ['Solo la fila C, con el índice 0', 'La fila es esa, pero no se numera de nuevo: conserva la etiqueta que tenía en becas.'],
      ['Solo la fila B, con el índice 1', 'La fila B tiene 80, igual al límite. El signo > deja fuera la igualdad.'],
    ],
    justificacion: '78 y 80 no son mayores que 80; 94 sí. Solo queda la fila 2, que conserva ese número como índice.',
    esperado: { salida: '2    C\nName: beca, dtype: object', excepcion: null, listas: 2 },
  }),
  cierre: {
    idea: 'El signo > deja fuera el puntaje igual al límite. El signo decide qué pasa en el borde.',
    siguiente: { varianteId: 'desde-95', texto: 'Probar con >= 95' },
  },
  transferencia: reto({
    situacion: 'Otro programa suma solo las notas que pasan de 7.',
    codigo: [
      'import pandas as pd',
      'notas = pd.DataFrame({"nota": [7, 8, 9]})',
      'altas = notas.loc[notas["nota"] > 7, "nota"]',
      'print(altas.sum())',
    ],
    pregunta: '¿Qué imprime este programa?',
    opciones: [
      ['24', 'Esta opción supone que el 7 también entra. 7 > 7 es False.'],
      ['9', 'Esta opción supone que solo entra la nota más alta. El 8 también es mayor que 7.'],
      ['17', 'Entran 8 y 9, que son mayores que 7. Su suma es 17.', true],
    ],
    esperado: '17',
  }),
};

const desde95: Variante = {
  id: 'desde-95',
  version: '03',
  etiqueta: 'Puntaje >= 95',
  etiquetaNeutra: 'Versión 3',
  proposito: 'Observar qué queda de la selección con un límite más alto.',
  consigna: 'Con la regla «95 o más», ¿qué becas llegarán a elegidas?',
  ...comun('>=', 95),
  prediccion: prediccion({
    ...basePrediccion,
    opciones: [
      ['Ninguna fila: queda una serie vacía', 'Cada puntaje es menor que 95. El resultado sigue siendo una serie, sin filas.', true],
      ['Solo la fila C, la más cercana a 95', 'La comparación no busca el valor más cercano: 94 >= 95 es False.'],
      ['Una fila sin beca, con el índice 0', 'Cuando nada cumple no se crea una fila de relleno: no queda ninguna.'],
      ['Las tres filas, cada una con False', 'Los False están en mascara. La línea 6 solo deja las filas con True.'],
    ],
    justificacion: '78, 80 y 94 son menores que 95, así que mascara tiene tres False y la línea 6 no deja ninguna fila.',
    esperado: { salida: 'Series([], Name: beca, dtype: object)', excepcion: null, listas: 2 },
  }),
  cierre: {
    idea: 'Que ninguna fila cumpla no es un error: queda una serie vacía y el programa continúa.',
    siguiente: null,
  },
  transferencia: reto({
    situacion: 'Otro programa suma las edades de 60 o más, y en la tabla no hay ninguna.',
    codigo: [
      'import pandas as pd',
      'personas = pd.DataFrame({"edad": [20, 35]})',
      'mayores = personas.loc[personas["edad"] >= 60, "edad"]',
      'print(mayores.sum())',
    ],
    pregunta: '¿Qué imprime este programa?',
    opciones: [
      ['55', 'Esta opción supone que se suman todas las edades. Ninguna cumple la regla.'],
      ['0', 'No queda ninguna fila, y la suma de cero valores es 0.', true],
      ['35', 'Esta opción supone que se toma la edad más cercana. 35 >= 60 es False.'],
    ],
    esperado: '0',
  }),
};

export const seleccion: Capitulo = {
  id: 'seleccion',
  titulo: 'Becas por puntaje',
  tema: TEMA_DATOS,
  situacion: 'Una universidad guarda en una tabla tres becas con su puntaje y elige las que cumplen una regla.',
  terminos: [
    { termino: 'becas', definicion: 'Ayudas para estudiar. En el programa, es el nombre de la tabla que las guarda.', lineas: ['L4', 'L5', 'L6'] },
    { termino: 'mascara', definicion: 'Nombre de las respuestas de la comparación: un True o un False por fila.', lineas: ['L5', 'L6'] },
    { termino: 'elegidas', definicion: 'Nombre de las becas que cumplen la regla.', lineas: ['L6', 'L7'] },
    importar('pandas', 'pd'),
    { termino: 'DataFrame()', definicion: 'Orden de pandas que crea una tabla con filas y columnas. Se escribe pd.DataFrame( ).', lineas: ['L4'] },
    { termino: 'índice', definicion: 'Las etiquetas que identifican las filas de una tabla o de una serie; aquí, 0, 1 y 2. Entre corchetes [ ] se indica qué filas se piden.', lineas: ['L4', 'L6'] },
    { termino: 'máscara', definicion: 'Respuestas True o False, una por fila, que dicen cuáles filas pasan.', lineas: ['L5', 'L6'] },
    { termino: 'True y False', definicion: 'Verdadero y falso. True quiere decir que la comparación se cumple; False, que no. Su tipo es bool.', lineas: ['L5', 'L6'] },
    { termino: '>=', definicion: 'Comparación «mayor o igual que».', lineas: ['L5'] },
    { termino: '>', definicion: 'Comparación «mayor que».', lineas: ['L5'] },
    { termino: 'loc', definicion: 'Orden que toma de una tabla las filas y la columna indicadas entre corchetes: primero las filas, después la columna.', lineas: ['L6'] },
    { termino: 'serie', definicion: 'Una sola columna de datos de pandas, con su índice.', lineas: ['L5', 'L6', 'L7'] },
    { termino: 'clave', definicion: 'Texto entre comillas y corchetes [ ] que dice qué columna se quiere: becas["puntaje"].', lineas: ['L5', 'L4'] },
    { termino: 'diccionario', definicion: 'Datos escritos entre llaves { }. Aquí, cada columna va con su nombre, dos puntos (:) y sus valores.', lineas: ['L4'] },
    { termino: 'letras', definicion: 'Nombre de la lista con el nombre de cada beca: A, B y C.', lineas: ['L2', 'L4'] },
    { termino: 'puntos', definicion: 'Nombre de la lista con el puntaje de cada beca, en el mismo orden.', lineas: ['L3', 'L4'] },
    lista('L2', 'L3', 'L4'),
    igual('L2', 'L3', 'L4'),
    imprimir('L7'),
    { termino: 'dtype: object', definicion: 'El tipo de los datos de una serie. object es el que pandas da aquí a los textos.', lineas: ['L7'] },
    { termino: 'sum()', definicion: 'Orden que suma los valores de una serie. Se escribe tras su nombre, con un punto.' },
    ...GENERALES,
  ],
  invitacion: '¿Qué filas pasan una regla y qué número conservan?',
  conceptos: ['Máscara por fila', 'El índice se conserva'],
  objetivo: 'Seguir una comparación fila por fila y decir qué filas quedan y con qué índice.',
  variantePredeterminada: 'desde-80',
  variantes: [desde80, sobre80, desde95],
  ampliacion: {
    regla: 'La comparación da un True o un False por fila; loc deja las filas con True, con su etiqueta.',
    errorFrecuente: 'Creer que las filas elegidas se numeran otra vez desde 0.',
    ejemplo: 'Si de una tabla solo pasa la fila 5, el resultado tiene una fila y su etiqueta es 5.',
  },
  ayudaDocente: [
    'Tras la línea 4, señala el índice y la columna puntaje.',
    'Al ejecutar la línea 5, recorre la tabla y di en cada fila si cumple la regla.',
    'Al ejecutar la línea 6, señala las filas que pasan y el número que conservan.',
    'Pasa de «Puntaje >= 80» a «Puntaje > 80» y señala la fila en la que se separan.',
  ],
};
