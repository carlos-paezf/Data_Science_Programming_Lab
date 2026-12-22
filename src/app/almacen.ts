import { capitulos } from '../content';

export const CLAVE = 'dspl:evaluacion';

export interface Guardado {
  readonly varianteId: string;
  readonly estado: 'bloqueada' | 'revelada';
  readonly opcion: string | null;
}

type Guardados = ReadonlyMap<string, Guardado>;
export type Soporte = Pick<Storage, 'getItem' | 'setItem'>;

export interface Almacen {
  leer(capituloId: string): Guardado | undefined;
  guardar(capituloId: string, entrada: Guardado): void;
  borrar(capituloId: string): void;
}

const esObjeto = (valor: unknown): valor is Record<string, unknown> =>
  typeof valor === 'object' && valor !== null && !Array.isArray(valor);

/** Conserva solo las entradas que corresponden a capítulos, variantes y opciones existentes. */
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
    const { varianteId, estado, opcion } = entrada;
    const variante = capitulo.variantes.find((v) => v.id === varianteId);
    if (!variante || (estado !== 'bloqueada' && estado !== 'revelada')) continue;
    const elegida = variante.prediccion.opciones.find((o) => o.id === opcion)?.id ?? null;
    guardados.set(capitulo.id, { varianteId: variante.id, estado, opcion: elegida });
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
  // Copia en memoria: si el soporte falla, el bloqueo dura mientras no se recargue la página.
  let memoria: Guardados = new Map();
  // Tras una escritura fallida el soporte queda desactualizado y manda la memoria.
  let atrasado = false;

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
