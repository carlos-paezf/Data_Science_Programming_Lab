import { capitulos } from '../content';
import type { ModoId, Sesion } from '../domain';

export type Ruta =
  | { tipo: 'indice' }
  | { tipo: 'caso'; capituloId: string; varianteId: string; modo: ModoId }
  // `capituloId` solo aparece si el capítulo existe.
  | { tipo: 'error'; mensaje: string; capituloId?: string };

const MODOS: readonly ModoId[] = ['presentacion', 'exploracion', 'evaluacion'];
const esModo = (valor: string): valor is ModoId => (MODOS as readonly string[]).includes(valor);

function decodificar(texto: string): string | null {
  try {
    return decodeURIComponent(texto);
  } catch {
    return null;
  }
}

/** Pares de la consulta; null si hay una codificación porcentual no válida. */
function parametros(consulta: string): [string, string][] | null {
  const pares: [string, string][] = [];
  for (const trozo of consulta.split('&').filter(Boolean)) {
    const corte = trozo.indexOf('=');
    const nombre = decodificar(corte < 0 ? trozo : trozo.slice(0, corte));
    const valor = decodificar(corte < 0 ? '' : trozo.slice(corte + 1));
    if (nombre === null || valor === null) return null;
    pares.push([nombre, valor]);
  }
  return pares;
}

function partir(hash: string): { camino: string; consulta: string } {
  const fragmento = hash.replace(/^#/, '');
  const corte = fragmento.indexOf('?');
  return corte < 0
    ? { camino: fragmento, consulta: '' }
    : { camino: fragmento.slice(0, corte), consulta: fragmento.slice(corte + 1) };
}

/** Indica si el fragmento nombra una variante o usa la predeterminada. */
export function nombraVariante(hash: string): boolean {
  return parametros(partir(hash).consulta)?.some(([nombre]) => nombre === 'variante') ?? false;
}

// Los mensajes nombran el parámetro y no repiten el valor recibido.
export function analizarRuta(hash: string): Ruta {
  const { camino, consulta } = partir(hash);
  if (camino === '' || camino === '/') return { tipo: 'indice' };

  const segmento = /^\/caso\/([^/]+)$/.exec(camino)?.[1];
  if (segmento === undefined) return { tipo: 'error', mensaje: 'La dirección no corresponde a ninguna página.' };

  const id = decodificar(segmento);
  const capitulo = capitulos.find((c) => c.id === id);
  if (!capitulo) return { tipo: 'error', mensaje: 'El capítulo indicado en la dirección no existe.' };

  const error = (mensaje: string): Ruta => ({ tipo: 'error', mensaje, capituloId: capitulo.id });
  const pares = parametros(consulta);
  if (!pares) return error('La dirección contiene una codificación no válida.');

  const unico = (nombre: string): string[] => pares.filter(([n]) => n === nombre).map(([, v]) => v);
  const variantes = unico('variante');
  const modos = unico('modo');
  if (variantes.length > 1) return error('El parámetro «variante» está repetido.');
  if (modos.length > 1) return error('El parámetro «modo» está repetido.');

  const varianteId = variantes[0] ?? capitulo.variantePredeterminada;
  const modo = modos[0] ?? 'presentacion';
  if (!capitulo.variantes.some((v) => v.id === varianteId)) {
    return error('El parámetro «variante» no es válido para este capítulo.');
  }
  if (!esModo(modo)) return error('El parámetro «modo» no es válido.');
  return { tipo: 'caso', capituloId: capitulo.id, varianteId, modo };
}

/** Fragmento del enlace. En evaluación no incluye la variante. */
export function construirEnlace(sesion: Pick<Sesion, 'capituloId' | 'varianteId' | 'modo'>): string {
  const base = `#/caso/${encodeURIComponent(sesion.capituloId)}`;
  return sesion.modo === 'evaluacion'
    ? `${base}?modo=evaluacion`
    : `${base}?variante=${encodeURIComponent(sesion.varianteId)}&modo=${sesion.modo}`;
}
