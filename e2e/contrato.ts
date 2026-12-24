// Valores escritos a mano desde docs/diseno-1.2.md (y lo de 1.1 que sigue vigente), salvo consignas y preguntas.
import { casos, VERSIONES } from './apoyo';
import { varianteDe } from './contenido';

export const TITULOS = { tipos: 'Tipos de datos', indices: 'Índices de una lista', referencias: 'Referencias y copias de listas' } as const;
type Capitulo = keyof typeof TITULOS;
export const INVITACIONES: Record<Capitulo, string> = {
  tipos: '¿Qué cambia si se convierte el dato antes de multiplicar?',
  indices: '¿Qué ocurre al pedir una posición de la lista, exista o no?',
  referencias: '¿Cambiará la agenda original al ajustar la prueba?',
};
export const SITUACIONES: Record<Capitulo, string> = {
  tipos: 'Un archivo de inventario trae como texto las unidades de cada lote. Hay tres lotes.',
  indices: 'Una ruta registra sus paradas en orden. A veces la lista llega sin paradas.',
  referencias: 'Una agenda de laboratorio guarda los cupos de cada turno. Se ensaya un ajuste con otro nombre.',
};
/** §4 y C12. */
export const TERMINOS: Record<Capitulo, string[]> = {
  tipos: ['unidades', 'resultado', 'variable', 'texto (str)', 'entero (int)', '*', 'int()', 'ValueError'],
  indices: ['paradas', 'i', 'destino', 'lista', 'índice', 'longitud', 'IndexError'],
  referencias: ['cupos', 'prueba', 'variable', 'lista', 'índice', 'copy()', 'IndexError'],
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

export const VARIANTES = casos.map((c) => {
  const etiqueta = ETIQUETAS[c.nombre]!;
  const { consigna, prediccion } = varianteDe(c.capitulo, c.variante);
  const version = VERSIONES[c.nombre]!;
  return {
    ...c,
    capitulo: c.capitulo as Capitulo,
    titulo: TITULOS[c.capitulo as Capitulo],
    version,
    neutra: `Versión ${Number(version)}`,
    etiqueta,
    consigna,
    pregunta: prediccion.pregunta,
    /** Líneas del programa (M) y línea que falla. */
    lineas: c.codigo.length,
    fallo: c.excepcion?.linea ?? null,
  };
});
export type Variante = (typeof VARIANTES)[number];
export const variante = (nombre: string) => VARIANTES.find((v) => v.nombre === nombre)!;

export const evaluacion = (capitulo: string, v?: string, base = '') => `./${base}#/caso/${capitulo}?modo=evaluacion${v ? `&v=${v}` : ''}`;
