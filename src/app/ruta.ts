import { capitulos } from '../content';
import { buscar } from '../content/buscar';
import type { ModoId, Sesion } from '../domain';

export type Ruta =
  | { tipo: 'indice' }
  // `versionExplicita`: la dirección nombra el ejercicio (`v`, o `variante`).
  | { tipo: 'caso'; capituloId: string; varianteId: string; modo: ModoId; versionExplicita: boolean }
  // `capituloId` solo aparece si el capítulo existe.
  | { tipo: 'error'; mensaje: string; capituloId?: string };

const MODOS: readonly ModoId[] = ['presentacion', 'exploracion', 'evaluacion'];
const PARAMETROS = ['v', 'variante', 'modo'];
// Los añaden al compartir; no cambian qué se abre.
const esSeguimiento = (nombre: string) => nombre.startsWith('utm_') || nombre === 'fbclid' || nombre === 'gclid';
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

  // Ignorarlo abriría otro programa (`amp;v`, `V`, `version`).
  if (pares.some(([nombre]) => !PARAMETROS.includes(nombre) && !esSeguimiento(nombre))) {
    return error('La dirección contiene un parámetro desconocido. Vuelve a copiar el enlace.');
  }

  const unico = (nombre: string): string[] => pares.filter(([n]) => n === nombre).map(([, v]) => v);
  const variantes = unico('variante');
  const modos = unico('modo');
  const versiones = unico('v');
  if (variantes.length > 1) return error('El parámetro «variante» está repetido.');
  if (modos.length > 1) return error('El parámetro «modo» está repetido.');

  if (versiones.length > 1) return error('El parámetro «v» está repetido.');
  if (versiones.length && variantes.length) return error('Los parámetros «v» y «variante» no pueden usarse juntos.');

  const version = versiones[0];
  const porVersion = capitulo.variantes.find((v) => v.version === version);
  if (version !== undefined && !porVersion) return error('El parámetro «v» no es válido para este capítulo.');
  const varianteId = porVersion?.id ?? variantes[0] ?? capitulo.variantePredeterminada;
  const modo = modos[0] ?? 'presentacion';
  if (!capitulo.variantes.some((v) => v.id === varianteId)) {
    return error('El parámetro «variante» no es válido para este capítulo.');
  }
  if (!esModo(modo)) return error('El parámetro «modo» no es válido.');
  const versionExplicita = version !== undefined || variantes.length > 0;
  return { tipo: 'caso', capituloId: capitulo.id, varianteId, modo, versionExplicita };
}

/** Fragmento del enlace. Nombra la versión en los tres modos: la variante anunciaría el resultado. */
export function construirEnlace(sesion: Pick<Sesion, 'capituloId' | 'varianteId' | 'modo'>): string {
  const { version } = buscar(sesion.capituloId, sesion.varianteId).variante;
  return `#/caso/${encodeURIComponent(sesion.capituloId)}?modo=${sesion.modo}&v=${encodeURIComponent(version)}`;
}
