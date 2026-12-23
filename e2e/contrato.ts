// Valores escritos a mano desde docs/diseno-1.1.md. No se toman del producto.
import { casos } from './apoyo';

export const TITULOS = { tipos: 'Tipos de datos', indices: 'Índices de una lista', referencias: 'Referencias y copias de listas' } as const;
export const INVITACIONES = {
  tipos: '¿Qué hace el asterisco cuando el dato llega como texto?',
  indices: '¿Qué parada selecciona el índice -1?',
  referencias: '¿Modificar la prueba cambia los cupos originales?',
} as const;
type Capitulo = keyof typeof TITULOS;

const PREGUNTA_INT = '¿Qué sucede al aplicar int() antes de multiplicar?';
const preguntaIndice = (i: number) => `Con i = ${i}, ¿qué celda leerá L3, si lee alguna? Explica cómo lo sabes.`;
const PREGUNTA_REF1 = 'Si ejecutamos la línea 3, ¿cambiará cupos? Explica qué objeto alcanza la escritura.';
const PREGUNTA_REF3 = 'Si ejecutamos la línea 3, ¿cambiará cupos? Explica qué objeto y qué posición busca la escritura.';
const consignaRef = (copia: boolean, i: number) =>
  `prueba recibe ${copia ? 'cupos.copy()' : 'cupos'}. ¿Qué pasará con cupos al ejecutar prueba[${i}] = 0?`;
const consignaIndice = (i: number) => `¿Qué ocurre al consultar paradas[${i}] en esta lista?`;

/** versión, etiqueta, consigna y pregunta de la pausa */
const FILAS: Record<string, [string, string, string, string]> = {
  'tipos/texto': ['01', 'Texto "7"', '¿Qué hace el asterisco cuando unidades vale "7"?', '¿Qué sucede al aplicar * 3 a "7"? Indica el tipo y el valor, si los hay.'],
  'tipos/invalido': ['02', 'int() con "7x"', '¿Qué sucede al aplicar int() a "7x" antes de multiplicar?', PREGUNTA_INT],
  'tipos/entero': ['03', 'int() con "7"', '¿Qué sucede al aplicar int() a "7" antes de multiplicar?', PREGUNTA_INT],
  'indices/ultimo': ['01', 'Índice -1', consignaIndice(-1), preguntaIndice(-1)],
  'indices/vacia': ['02', 'Lista vacía, índice -1', '¿Qué ocurre al consultar paradas[-1] en una lista sin elementos?', preguntaIndice(-1)],
  'indices/fuera': ['03', 'Índice 3', consignaIndice(3), preguntaIndice(3)],
  'indices/primero': ['04', 'Índice 0', consignaIndice(0), preguntaIndice(0)],
  'referencias/alias-fuera': ['01', 'Asignación directa, índice 3', consignaRef(false, 3), PREGUNTA_REF3],
  'referencias/copia': ['02', 'Copia con copy(), índice 1', consignaRef(true, 1), PREGUNTA_REF1],
  'referencias/alias': ['03', 'Asignación directa, índice 1', consignaRef(false, 1), PREGUNTA_REF1],
  'referencias/copia-fuera': ['04', 'Copia con copy(), índice 3', consignaRef(true, 3), PREGUNTA_REF3],
};

// Solo los fragmentos contractuales (diseño §2): la redacción completa vive en src/content y puede pulirse.
export const OPCIONES_REF1 = [
  /^Sí, cupos quedará en \[2, 0, 3\]/,
  /^No, cupos seguirá en \[2, 1, 3\]: la escritura llega a/,
  /^No, cupos seguirá en \[2, 1, 3\]: la escritura solo afecta/,
  /^Ninguna lista cambia: .*IndexError/,
];
export const OPCIONES_REF3 = [/^Sí, cupos cambia.*último elemento/, /^Sí, cupos recibe un 0/, /^No, L3 se detiene con IndexError/, /^No, Python ignora .*L4$/];
export const OPCIONES_VACIA = [/^Ninguna.*IndexError/, /^Ninguna.*cadena vacía/, /^Ninguna.*None$/, /^Ninguna.*valor de i$/];
/** Cada patrón describe exactamente una opción y no sobra ninguna. */
export const casaCadaUna = (textos: readonly string[], patrones: readonly RegExp[]) =>
  textos.length === patrones.length && patrones.every((p) => textos.filter((t) => p.test(t)).length === 1);

export const VARIANTES = casos.map((c) => {
  const [version, etiqueta, consigna, pregunta] = FILAS[c.nombre]!;
  return {
    ...c,
    capitulo: c.capitulo as Capitulo,
    titulo: TITULOS[c.capitulo as Capitulo],
    version,
    neutra: `Versión ${Number(version)}`,
    etiqueta,
    consigna,
    pregunta,
    /** Líneas del programa (M) y línea que falla. */
    lineas: c.codigo.length,
    fallo: c.excepcion?.linea ?? null,
  };
});
export type Variante = (typeof VARIANTES)[number];
export const variante = (nombre: string) => VARIANTES.find((v) => v.nombre === nombre)!;

export const evaluacion = (capitulo: string, v?: string, base = '') => `./${base}#/caso/${capitulo}?modo=evaluacion${v ? `&v=${v}` : ''}`;
