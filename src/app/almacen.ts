// Una entrada por capítulo en sessionStorage: el último ejercicio estudiado y en qué estado quedó.
import { capitulos } from '../content';
import type { Capitulo } from '../content';
import { generarTraza, puntoPrediccion, type Origen } from '../domain';

export const CLAVE = 'dspl:estudio';
const CLAVE_ANTERIOR = 'dspl:evaluacion'; // formato de DSP-1.1: se ignora y se borra

export interface Guardado {
  readonly varianteId: string;
  readonly modo: 'exploracion' | 'evaluacion';
  readonly cursor: number;
  readonly resolucion: Origen['resolucion'];
  readonly opcion: string | null;
  readonly pistas: number;
  readonly origen: Origen | null; // solo en evaluación
}

type Guardados = ReadonlyMap<string, Guardado>;
export type Soporte = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export interface Almacen {
  leer(capituloId: string): Guardado | undefined;
  guardar(capituloId: string, entrada: Guardado): void;
  borrar(capituloId: string): void;
}

const esObjeto = (valor: unknown): valor is Record<string, unknown> =>
  typeof valor === 'object' && valor !== null && !Array.isArray(valor);
const esEnteroHasta = (n: unknown, maximo: number): n is number =>
  typeof n === 'number' && Number.isInteger(n) && n >= 0 && n <= maximo;

/** Estado de estudio coherente con su variante, o null. */
function estudio(capitulo: Capitulo, dato: unknown, opcion: 'opcion' | 'opcionElegida'): Origen | null {
  if (!esObjeto(dato)) return null;
  const { varianteId, cursor, resolucion, pistas } = dato;
  const variante = capitulo.variantes.find((v) => v.id === varianteId);
  if (!variante || (resolucion !== 'pendiente' && resolucion !== 'comprobada' && resolucion !== 'vista')) return null;
  const elegida = dato[opcion];
  const valida = variante.prediccion.opciones.find((o) => o.id === elegida)?.id ?? null;
  if (elegida !== null && valida === null) return null;
  if (resolucion === 'comprobada' && valida === null) return null;
  if (resolucion === 'vista' && valida !== null) return null;
  const limite =
    resolucion === 'pendiente'
      ? puntoPrediccion(capitulo.id, variante.id)
      : generarTraza(capitulo.id, variante.id).pasos.length;
  if (!esEnteroHasta(cursor, limite) || !esEnteroHasta(pistas, variante.prediccion.pistas.length)) return null;
  return { varianteId: variante.id, cursor, resolucion, opcionElegida: valida, pistas };
}

/** Conserva solo las entradas que corresponden a un estado posible. */
export function interpretar(texto: string | null): Map<string, Guardado> {
  const guardados = new Map<string, Guardado>();
  let datos: unknown;
  try {
    datos = JSON.parse(texto ?? 'null');
  } catch {
    return guardados;
  }
  if (!esObjeto(datos)) return guardados;

  for (const capitulo of capitulos) {
    const entrada = Object.hasOwn(datos, capitulo.id) ? datos[capitulo.id] : undefined;
    if (!esObjeto(entrada)) continue;
    const { modo } = entrada;
    const actual = estudio(capitulo, entrada, 'opcion');
    if (!actual || (modo !== 'exploracion' && modo !== 'evaluacion')) continue;
    const { opcionElegida, ...resto } = actual;
    // Un origen no válido se descarta sin perder lo demás.
    const origen = modo === 'evaluacion' ? estudio(capitulo, entrada.origen, 'opcionElegida') : null;
    guardados.set(capitulo.id, { ...resto, modo, opcion: opcionElegida, origen });
  }
  return guardados;
}

function soporteDelNavegador(): Soporte | null {
  try {
    return globalThis.sessionStorage ?? null;
  } catch {
    return null;
  }
}

export function crearAlmacen(soporte: Soporte | null = soporteDelNavegador()): Almacen {
  // Copia en memoria: si el soporte falla, el estado dura mientras no se recargue la página.
  let memoria: Guardados = new Map();
  // Tras una escritura fallida el soporte queda desactualizado y manda la memoria.
  let atrasado = false;

  try {
    soporte?.removeItem(CLAVE_ANTERIOR);
  } catch {
    // Sin permiso para escribir: la clave anterior no se lee.
  }

  const todo = (): Guardados => {
    if (!soporte || atrasado) return memoria;
    try {
      return interpretar(soporte.getItem(CLAVE));
    } catch {
      return memoria;
    }
  };

  const escribir = (guardados: Guardados) => {
    memoria = guardados;
    try {
      soporte?.setItem(CLAVE, JSON.stringify(Object.fromEntries(guardados)));
      atrasado = false;
    } catch {
      atrasado = true;
    }
  };

  return {
    leer: (capituloId) => todo().get(capituloId),
    guardar: (capituloId, entrada) => escribir(new Map(todo()).set(capituloId, entrada)),
    borrar: (capituloId) => {
      const guardados = new Map(todo());
      if (guardados.delete(capituloId)) escribir(guardados);
    },
  };
}
