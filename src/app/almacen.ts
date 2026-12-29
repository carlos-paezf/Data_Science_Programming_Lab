// En sessionStorage, por capítulo: un intento por versión y modo de práctica.
import { capitulos } from '../content';
import type { Variante } from '../content';
import { generarTraza, puntoPrediccion, type Intento, type ModoPractica, type Practicas } from '../domain';

export const CLAVE = 'dspl:estudio';
const CLAVE_ANTERIOR = 'dspl:evaluacion'; // formato de DSP-1.1: se ignora y se borra

type Guardados = ReadonlyMap<string, Practicas>;
export type Soporte = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export interface Almacen {
  leer(capituloId: string): Practicas | undefined;
  guardar(capituloId: string, varianteId: string, modo: ModoPractica, intento: Intento): void;
}

const MODOS: readonly ModoPractica[] = ['exploracion', 'evaluacion'];
const esObjeto = (valor: unknown): valor is Record<string, unknown> =>
  typeof valor === 'object' && valor !== null && !Array.isArray(valor);
const esEnteroHasta = (n: unknown, maximo: number): n is number =>
  typeof n === 'number' && Number.isInteger(n) && n >= 0 && n <= maximo;

/** Intento coherente con su variante, o null. */
function intento(capituloId: string, variante: Variante, dato: unknown): Intento | null {
  if (!esObjeto(dato)) return null;
  const { cursor, resolucion, opcion, pistas } = dato;
  if (resolucion !== 'pendiente' && resolucion !== 'comprobada' && resolucion !== 'vista') return null;
  const valida = variante.prediccion.opciones.find((o) => o.id === opcion)?.id ?? null;
  if (opcion !== null && valida === null) return null;
  if (resolucion === 'comprobada' && valida === null) return null;
  if (resolucion === 'vista' && valida !== null) return null;
  const limite =
    resolucion === 'pendiente'
      ? puntoPrediccion(capituloId, variante.id)
      : generarTraza(capituloId, variante.id).pasos.length;
  if (!esEnteroHasta(cursor, limite) || !esEnteroHasta(pistas, variante.prediccion.pistas.length)) return null;
  return { cursor, resolucion, opcion: valida, pistas };
}

/** El formato de una pestaña abierta antes: un intento por caso, y en evaluación el `origen` estudiado. */
function actualizar(entrada: Record<string, unknown>): Record<string, unknown> {
  const { varianteId, modo, origen } = entrada;
  if (typeof varianteId !== 'string') return entrada;
  const nueva: Record<string, unknown> = {};
  if (modo === 'evaluacion' && esObjeto(origen) && typeof origen.varianteId === 'string')
    nueva[origen.varianteId] = { exploracion: { ...origen, opcion: origen.opcionElegida } };
  if (typeof modo === 'string')
    nueva[varianteId] = { ...(nueva[varianteId] as object | undefined), [modo]: entrada };
  return nueva;
}

/** Conserva solo los intentos que corresponden a un estado posible. */
export function interpretar(texto: string | null): Map<string, Practicas> {
  const guardados = new Map<string, Practicas>();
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
    const actual = actualizar(entrada);
    const validas = capitulo.variantes.flatMap((v) => {
      const porModo = actual[v.id];
      const validos = MODOS.flatMap((m) => {
        const i = esObjeto(porModo) ? intento(capitulo.id, v, porModo[m]) : null;
        return i ? [[m, i] as const] : [];
      });
      return validos.length ? [[v.id, Object.fromEntries(validos)] as const] : [];
    });
    if (validas.length) guardados.set(capitulo.id, Object.fromEntries(validas));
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
    guardar: (capituloId, varianteId, modo, intento) => {
      const guardados = todo();
      const caso = guardados.get(capituloId);
      const suyo = { ...caso?.[varianteId], [modo]: intento };
      escribir(new Map(guardados).set(capituloId, { ...caso, [varianteId]: suyo }));
    },
  };
}
