import { capitulos, listado } from '../src/content';
// Valores escritos a mano desde docs/diseno-1.2.md (y lo de 1.1 que sigue vigente), salvo consignas y preguntas.
import { casos, casosBanco, esDelBanco, maximoPendiente, VERSIONES, type Caso } from './apoyo';
import { delBanco } from './casos-banco';
import { varianteDe } from './contenido';

export const TITULOS = {
  tipos: 'Tipos de datos', indices: 'Índices de una lista', referencias: 'Referencias y copias de listas',
  coordenadas: 'Sedes en un plano', demoras: 'Retrasos en minutos', promedio: 'Notas de un grupo',
} as const;
type Capitulo = keyof typeof TITULOS;
export const INVITACIONES: Record<Capitulo, string> = {
  tipos: '¿Qué cambia si se convierte el dato antes de multiplicar?',
  indices: '¿Qué ocurre al pedir una posición de la lista, exista o no?',
  referencias: '¿Cambiará la agenda original al ajustar la prueba?',
  coordenadas: '¿Qué selecciona una clave y qué selecciona un índice?',
  demoras: '¿Qué cambia entre «más de diez minutos» y «diez minutos o más»?',
  promedio: '¿Cómo se distingue un grupo sin notas de otro que obtuvo cero?',
};
export const SITUACIONES: Record<Capitulo, string> = {
  tipos: 'Un archivo de inventario trae como texto las unidades de cada lote. Hay tres lotes.',
  indices: 'Una ruta registra sus paradas en orden. A veces la lista llega sin paradas.',
  referencias: 'Una agenda de laboratorio guarda los cupos de cada turno. Se ensaya un ajuste con otro nombre.',
  coordenadas: 'Una universidad conserva las coordenadas de dos sedes en un plano de la ciudad. Cada par guarda primero la posición horizontal y luego la vertical.',
  demoras: 'Un equipo revisa los retrasos, en minutos, de hasta cuatro entregas y aparta los que cumplen una regla. A veces no hay registros.',
  promedio: 'Una persona prepara un informe de resultados. Algunos grupos pueden no tener ninguna nota registrada.',
};
/** §4 y C12. */
export const TERMINOS: Record<Capitulo, string[]> = {
  tipos: ['unidades', 'resultado', 'variable', 'texto (str)', 'entero (int)', 'tipo', 'cadena', '*', 'int()', 'print()', 'excepción', 'ValueError', '=', 'ejecutar', 'memoria', 'comillas', 'conversión explícita', 'expresión'],
  indices: ['paradas', 'i', 'destino', 'None', 'IndexError', 'lista', 'índice', 'longitud', 'variable', 'tipo', 'entero (int)', 'cadena (str)', 'list', 'print()', 'excepción', '=', 'ejecutar', 'memoria', 'comillas', '-', '+'],
  referencias: ['cupos', 'prueba', 'variable', 'lista', 'índice', 'copy()', 'tipo', 'list', 'print()', 'excepción', 'IndexError', 'copia superficial', '=', 'ejecutar', 'memoria', 'referencia', 'longitud'],
  // Ningún término de coordenadas ni de promedio lleva enCodigo.
  coordenadas: ['sedes', 'punto', 'valor', 'diccionario', 'clave', 'tupla', 'índice', '=', 'excepción', 'KeyError', 'IndexError', 'tipo', 'ejecutar', 'memoria', 'print()', 'variable', 'longitud', 'int'],
  // demoras ofrece «>» y «>=» en todas sus variantes: el botón de comparar nombra el otro signo.
  demoras: ['retrasos', 'aceptados', 'minutos', 'lista', 'for … in', 'ciclo', 'vuelta', 'sangría', 'if', '>', '>=', 'append', '=', 'excepción', 'tipo', 'ejecutar', 'memoria', 'print()', 'variable', 'condición', 'bloque', 'int'],
  promedio: ['notas', 'media', 'función', 'def', 'parámetro', 'llamada', 'return', 'if', 'not', 'None', 'sum()', 'len()', '/', '=', 'excepción', 'tipo', 'ejecutar', 'memoria', 'print()', 'variable', 'lista', 'condición', 'sangría', 'bloque', 'nombre local', 'float'],
};
/** §4: `explicarIndice`. */
export const INDICES_EXPLICADOS = {
  primero: 'Hay tres elementos. El índice 0 señala el primero.',
  ultimo: 'Hay tres elementos. El índice -1 cuenta desde el final y señala el tercero.',
  fuera: 'Hay tres elementos, en las posiciones 0, 1 y 2. No hay ninguno en el índice 3.',
  vacia: 'La lista no tiene elementos: ningún índice señala uno.',
} as const;
export const EXPLICACION_ALIAS = 'Ambos nombres apuntan a la misma lista. Al reemplazar el segundo valor mediante prueba, también ves el cambio desde cupos.';
export const PISTA_ALIAS = 'Sigue las dos flechas. ¿Dónde termina cada una?';

/** C7: cadena que recorre todas las variantes y termina (null → «Elegir otro caso»). */
export const SIGUIENTE: Record<string, [destino: string, texto: string] | null> = {
  'tipos/texto': ['entero', 'Probar con int()'],
  'tipos/entero': ['invalido', 'Probar con "7x"'],
  'tipos/invalido': null,
  'indices/ultimo': ['fuera', 'Probar con el índice 3'],
  'indices/fuera': ['vacia', 'Probar con la lista vacía'],
  'indices/vacia': ['primero', 'Probar con tres paradas y el índice 0'],
  'indices/primero': null,
  'referencias/alias': ['alias-fuera', 'Probar con el índice 3'],
  'referencias/alias-fuera': ['copia', 'Probar con copy() y el índice 1'],
  'referencias/copia': ['copia-fuera', 'Probar con copy() y el índice 3'],
  'referencias/copia-fuera': null,
  'coordenadas/sur-vertical': ['sede-ausente', 'Probar con la sede "E"'],
  'coordenadas/sede-ausente': ['norte-vertical', 'Probar con la sede "N"'],
  'coordenadas/norte-vertical': ['posicion-ausente', 'Probar con la posición 2'],
  'coordenadas/posicion-ausente': ['sur-horizontal', 'Probar con la posición 0'],
  'coordenadas/sur-horizontal': null,
  'demoras/mayor': ['mayor-igual', 'Probar con «10 o más»'],
  'demoras/mayor-igual': ['sin-datos', 'Probar sin registros'],
  'demoras/sin-datos': null,
  'promedio/varias': ['ninguna', 'Probar con un grupo sin notas'],
  'promedio/ninguna': ['un-cero', 'Probar con una nota de cero'],
  'promedio/un-cero': null,
};
/** C2 y E5: la respuesta del reto de cada variante, escrita a mano. */
export const RETO_CORRECTA: Record<string, string> = {
  'tipos/texto': '1212',
  'tipos/entero': 'int(paginas) * 2',
  'tipos/invalido': '"20"',
  'indices/ultimo': '1',
  'indices/vacia': '[4]',
  'indices/fuera': '4',
  'indices/primero': '2',
  'referencias/alias': '[0, 21, 19]',
  'referencias/copia': '[18, 21, 19]',
  'referencias/alias-fuera': '[18, 21, 0]',
  'referencias/copia-fuera': '[18, 21, 0]',
  'coordenadas/sur-vertical': '4',
  'coordenadas/norte-vertical': '1',
  'coordenadas/sur-horizontal': '0',
  'coordenadas/sede-ausente': '"A"',
  'coordenadas/posicion-ausente': '1',
  'demoras/mayor': '[11]',
  'demoras/mayor-igual': '[10, 10, 11]',
  'demoras/sin-datos': '[18]',
  'promedio/varias': '3.5',
  'promedio/ninguna': '[]',
  'promedio/un-cero': '3.0',
};

/** La etiqueta se escribe aquí; consigna y pregunta se leen del contenido (sus literales los vigilan las unitarias). */
const ETIQUETAS: Record<string, string> = {
  'tipos/texto': 'Texto "7"',
  'tipos/invalido': 'int() con "7x"',
  'tipos/entero': 'int() con "7"',
  'indices/ultimo': 'Índice -1',
  'indices/vacia': 'Lista vacía, índice -1',
  'indices/fuera': 'Índice 3',
  'indices/primero': 'Índice 0',
  'referencias/alias-fuera': 'Asignación directa, índice 3',
  'referencias/copia': 'Copia con copy(), índice 1',
  'referencias/alias': 'Asignación directa, índice 1',
  'referencias/copia-fuera': 'Copia con copy(), índice 3',
  'coordenadas/sur-vertical': 'Sede "S", posición 1',
  'coordenadas/sede-ausente': 'Sede "E", posición 1',
  'coordenadas/norte-vertical': 'Sede "N", posición 1',
  'coordenadas/posicion-ausente': 'Sede "S", posición 2',
  'coordenadas/sur-horizontal': 'Sede "S", posición 0',
  'demoras/mayor': 'Regla: más de 10',
  'demoras/mayor-igual': 'Regla: 10 o más',
  'demoras/sin-datos': 'Sin registros',
  'promedio/varias': 'Tres notas',
  'promedio/ninguna': 'Sin notas',
  'promedio/un-cero': 'Una nota de cero',
};

// Solo los fragmentos contractuales: la redacción completa vive en src/content y puede pulirse.
export const OPCIONES_REF1 = [
  /^Sí, cupos quedará en \[2, 0, 3\]/,
  /^No, cupos seguirá en \[2, 1, 3\]: la escritura llega a/,
  /^No, cupos seguirá en \[2, 1, 3\]: la escritura solo afecta/,
  /^Ninguna lista cambia: .*IndexError/,
];
export const OPCIONES_REF3 = [/^Sí, cupos cambia.*último elemento/, /^Sí, cupos recibe un 0/, /^No, se detiene con IndexError/, /^No, Python ignora .*línea 4$/];
export const OPCIONES_VACIA = [/^Ninguna.*IndexError/, /^Ninguna.*cadena vacía/, /^Ninguna.*None$/, /^Ninguna.*valor de i$/];
/** Cada patrón describe exactamente una opción y no sobra ninguna. */
export const casaCadaUna = (textos: readonly string[], patrones: readonly RegExp[]) =>
  textos.length === patrones.length && patrones.every((p) => textos.filter((t) => p.test(t)).length === 1);

// En el banco, el título y la etiqueta salen del catálogo: sus textos no forman parte del contrato publicado.
const comoVariante = (c: Caso) => {
  const enBanco = delBanco.find((x) => x.id === c.capitulo);
  const etiqueta = enBanco ? varianteDe(c.capitulo, c.variante).etiqueta : ETIQUETAS[c.nombre]!;
  const { consigna, prediccion } = varianteDe(c.capitulo, c.variante);
  const version = VERSIONES[c.nombre]!;
  return {
    ...c,
    capitulo: c.capitulo as Capitulo,
    titulo: enBanco ? enBanco.titulo : TITULOS[c.capitulo as Capitulo],
    version,
    neutra: `Versión ${Number(version)}`,
    etiqueta,
    consigna,
    pregunta: prediccion.pregunta,
    /** Líneas del programa (M) y máximo del deslizador antes de resolver. */
    lineas: c.codigo.length,
    maximo: maximoPendiente(c),
  };
};
export const VARIANTES = casos.map(comoVariante);
export const VARIANTES_BANCO = casosBanco.map(comoVariante);
export type Variante = (typeof VARIANTES)[number];
export const variante = (nombre: string) => [...VARIANTES, ...VARIANTES_BANCO].find((v) => v.nombre === nombre)!;

export const evaluacion = (capitulo: string, v?: string, base = '') => `./${esDelBanco(capitulo) ? 'banco/' : ''}${base}#/caso/${capitulo}?modo=evaluacion${v ? `&v=${v}` : ''}`;

/** Los términos del contrato que el programa de la variante permite ver: `enCodigo` sale de los datos. */
export function terminosDe(capitulo: string, variante: string): string[] {
  const enBanco = delBanco.find((c) => c.id === capitulo);
  const escritos = enBanco ? enBanco.terminos.map((t) => t.termino) : (TERMINOS as Record<string, string[]>)[capitulo];
  if (!escritos) throw new Error(`Caso ${capitulo}: escribe sus términos en TERMINOS (e2e/contrato.ts)`);
  const definidos = (enBanco ?? capitulos.find((c) => c.id === capitulo)!).terminos;
  const programa = enBanco ? [...casosBanco].find((c) => c.nombre === `${capitulo}/${variante}`)!.codigo.join('\n') : listado(capitulo, variante).map((l) => l.codigo).join('\n');
  return escritos.filter((t) => {
    const marca = definidos.find((x) => x.termino === t)?.enCodigo;
    return !marca || programa.includes(marca);
  });
}
