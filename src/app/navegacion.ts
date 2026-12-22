// Decide qué se muestra ante un fragmento y lo que hay guardado. Sin efectos.
import { crearSesion, reducir, type AccionSesion, type Sesion } from '../domain';
import type { Almacen } from './almacen';
import { analizarRuta, nombraVariante } from './ruta';

export const AVISO_BLOQUEO =
  'Este capítulo tiene una predicción bloqueada en esta pestaña. Se mantiene la evaluación hasta revelar la respuesta.';

export type Vista =
  | { tipo: 'indice' }
  | { tipo: 'error'; mensaje: string; capituloId?: string }
  | { tipo: 'caso'; sesion: Sesion; aviso: string | null };

export type Accion = { tipo: 'ir'; vista: Vista } | { tipo: 'sesion'; accion: AccionSesion };

export function resolverVista(hash: string, almacen: Pick<Almacen, 'leer'>): Vista {
  const ruta = analizarRuta(hash);
  if (ruta.tipo === 'indice' || (ruta.tipo === 'error' && ruta.capituloId === undefined)) return ruta;

  const capituloId = ruta.capituloId as string;
  const guardado = almacen.leer(capituloId);
  const restaurar = (estado: 'bloqueada' | 'revelada', aviso: string | null): Vista => ({
    tipo: 'caso',
    sesion: crearSesion({
      capituloId,
      varianteId: guardado?.varianteId,
      modo: 'evaluacion',
      evaluacion: estado,
      opcionElegida: guardado?.opcion ?? null,
    }),
    aviso,
  });

  // El bloqueo gana a cualquier ruta del capítulo, incluidas las no válidas.
  if (guardado?.estado === 'bloqueada') return restaurar('bloqueada', AVISO_BLOQUEO);
  if (ruta.tipo === 'error') return ruta;
  if (
    guardado?.estado === 'revelada' &&
    ruta.modo === 'evaluacion' &&
    (!nombraVariante(hash) || ruta.varianteId === guardado.varianteId)
  ) {
    return restaurar('revelada', null);
  }
  const { varianteId, modo } = ruta;
  return { tipo: 'caso', sesion: crearSesion({ capituloId, varianteId, modo }), aviso: null };
}

export function reducirVista(vista: Vista, accion: Accion): Vista {
  if (accion.tipo === 'ir') return accion.vista;
  if (vista.tipo !== 'caso') return vista;
  const sesion = reducir(vista.sesion, accion.accion);
  if (sesion === vista.sesion) return vista;
  return { tipo: 'caso', sesion, aviso: sesion.evaluacion === 'bloqueada' ? vista.aviso : null };
}

/** Refleja en el almacén la evaluación de la sesión, o borra la que hubiera. */
export function persistir(sesion: Sesion, almacen: Pick<Almacen, 'guardar' | 'borrar'>): void {
  const { capituloId, varianteId, evaluacion, opcionElegida } = sesion;
  if (evaluacion === null) almacen.borrar(capituloId);
  else almacen.guardar(capituloId, { varianteId, estado: evaluacion, opcion: opcionElegida });
}

/** Identifica la vista: variante, modo y paso no la cambian. */
export function claveDeVista(vista: Vista): string {
  if (vista.tipo === 'caso') return `caso:${vista.sesion.capituloId}`;
  return vista.tipo === 'error' ? `error:${vista.capituloId ?? ''}:${vista.mensaje}` : 'indice';
}
