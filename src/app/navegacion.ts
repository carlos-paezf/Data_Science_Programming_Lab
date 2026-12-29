// Decide qué se muestra ante un fragmento y lo que hay guardado. Sin efectos.
import { crearSesion, practicar, reducir, type AccionSesion, type Sesion } from '../domain';
import type { Almacen } from './almacen';
import { analizarRuta } from './ruta';

export type Vista =
  | { tipo: 'indice' }
  | { tipo: 'error'; mensaje: string; capituloId?: string }
  | { tipo: 'caso'; sesion: Sesion };

export type Accion = { tipo: 'ir'; vista: Vista } | { tipo: 'sesion'; accion: AccionSesion };

/** La ruta pedida gana siempre. Una práctica continúa lo guardado; Presentación no lo lee. */
export function resolverVista(hash: string, almacen: Pick<Almacen, 'leer'>): Vista {
  const ruta = analizarRuta(hash);
  if (ruta.tipo !== 'caso') return ruta;

  const { capituloId, varianteId, modo } = ruta;
  const nueva = crearSesion({ capituloId, varianteId, modo });
  const sesion = modo === 'presentacion' ? nueva : practicar(nueva, modo, almacen.leer(capituloId));
  return { tipo: 'caso', sesion };
}

/** Entrar en una práctica necesita saber qué hay guardado; el reductor no lo lee. Presentación tampoco. */
export function conGuardado(
  accion: AccionSesion,
  { capituloId, modo }: Pick<Sesion, 'capituloId' | 'modo'>,
  almacen: Pick<Almacen, 'leer'>,
): AccionSesion {
  if (accion.tipo !== 'modo' && accion.tipo !== 'variante' && accion.tipo !== 'volver-a-estudiar') return accion;
  if (accion.tipo === 'modo' ? accion.id === 'presentacion' : modo === 'presentacion') return accion;
  const guardado = almacen.leer(capituloId);
  return guardado ? { ...accion, guardado } : accion;
}

export function reducirVista(vista: Vista, accion: Accion): Vista {
  if (accion.tipo === 'ir') return accion.vista;
  if (vista.tipo !== 'caso') return vista;
  const sesion = reducir(vista.sesion, accion.accion);
  return sesion === vista.sesion ? vista : { tipo: 'caso', sesion };
}

/** Escribe el intento de la versión y el modo que se ven; Presentación no toca el almacén. */
export function persistir(sesion: Sesion, almacen: Pick<Almacen, 'guardar'>): void {
  const { capituloId, varianteId, modo, cursor, resolucion, opcionElegida: opcion, pistas } = sesion;
  if (modo !== 'presentacion') almacen.guardar(capituloId, varianteId, modo, { cursor, resolucion, opcion, pistas });
}

/** Identifica la vista: variante, modo y paso no la cambian. */
export function claveDeVista(vista: Vista): string {
  if (vista.tipo === 'caso') return `caso:${vista.sesion.capituloId}`;
  return vista.tipo === 'error' ? `error:${vista.capituloId ?? ''}:${vista.mensaje}` : 'indice';
}
