// Decide qué se muestra ante un fragmento y lo que hay guardado. Sin efectos.
import { crearSesion, reducir, type AccionSesion, type Sesion } from '../domain';
import type { Almacen } from './almacen';
import { analizarRuta } from './ruta';

export type Vista =
  | { tipo: 'indice' }
  | { tipo: 'error'; mensaje: string; capituloId?: string }
  | { tipo: 'caso'; sesion: Sesion };

export type Accion = { tipo: 'ir'; vista: Vista } | { tipo: 'sesion'; accion: AccionSesion };

/** La ruta pedida gana siempre. Lo guardado solo continúa ese mismo ejercicio y modo. */
export function resolverVista(hash: string, almacen: Pick<Almacen, 'leer'>): Vista {
  const ruta = analizarRuta(hash);
  if (ruta.tipo !== 'caso') return ruta;

  const { capituloId, varianteId, modo, versionExplicita } = ruta;
  const sesion = crearSesion({ capituloId, varianteId, modo });
  // Sin versión en la dirección (tarjeta del índice) se empieza de nuevo.
  const guardado = versionExplicita ? almacen.leer(capituloId) : undefined;
  if (guardado?.varianteId !== varianteId || guardado.modo !== modo) return { tipo: 'caso', sesion };
  const { cursor, resolucion, opcion, pistas, origen } = guardado;
  return { tipo: 'caso', sesion: { ...sesion, cursor, resolucion, opcionElegida: opcion, pistas, origen } };
}

export function reducirVista(vista: Vista, accion: Accion): Vista {
  if (accion.tipo === 'ir') return accion.vista;
  if (vista.tipo !== 'caso') return vista;
  const sesion = reducir(vista.sesion, accion.accion);
  return sesion === vista.sesion ? vista : { tipo: 'caso', sesion };
}

/** Guarda el estado del ejercicio; Presentación no conserva nada. */
export function persistir(sesion: Sesion, almacen: Pick<Almacen, 'guardar' | 'borrar'>): void {
  const { capituloId, varianteId, modo, cursor, resolucion, opcionElegida, pistas, origen } = sesion;
  if (modo === 'presentacion') almacen.borrar(capituloId);
  else almacen.guardar(capituloId, { varianteId, modo, cursor, resolucion, opcion: opcionElegida, pistas, origen });
}

/** Identifica la vista: variante, modo y paso no la cambian. */
export function claveDeVista(vista: Vista): string {
  if (vista.tipo === 'caso') return `caso:${vista.sesion.capituloId}`;
  return vista.tipo === 'error' ? `error:${vista.capituloId ?? ''}:${vista.mensaje}` : 'indice';
}
