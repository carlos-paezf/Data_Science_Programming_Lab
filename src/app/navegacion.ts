// Decide qué se muestra ante un fragmento y lo que hay guardado. Sin efectos.
import { buscarCapitulo } from '../content/buscar';
import { crearSesion, reducir, type AccionSesion, type Sesion } from '../domain';
import type { Almacen } from './almacen';
import { analizarRuta, construirEnlace } from './ruta';

export const AVISO_BLOQUEO =
  'Este capítulo tiene una predicción bloqueada en esta pestaña. Se mantiene la evaluación hasta revelar la respuesta.';

/** Otra versión pedida mientras hay una predicción bloqueada. `enlace` abre su evaluación. */
export interface Conflicto {
  version: string;
  enlace: string;
}

export type Vista =
  | { tipo: 'indice' }
  | { tipo: 'error'; mensaje: string; capituloId?: string }
  | { tipo: 'caso'; sesion: Sesion; aviso: string | null; conflicto: Conflicto | null };

export type Accion = { tipo: 'ir'; vista: Vista } | { tipo: 'sesion'; accion: AccionSesion };

// El conflicto viaja en `history.state`: sobrevive a una recarga y no aparece en la URL.
const CLAVE_CONFLICTO = 'dsplConflicto';
const esObjeto = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;

/** `history.state` que corresponde a la vista, conservando lo ajeno. */
export function estadoHistorial(previo: unknown, vista: Vista): Record<string, unknown> | null {
  const estado = { ...(esObjeto(previo) ? previo : {}) };
  delete estado[CLAVE_CONFLICTO];
  if (vista.tipo === 'caso' && vista.conflicto) {
    estado[CLAVE_CONFLICTO] = { capituloId: vista.sesion.capituloId, version: vista.conflicto.version };
  }
  return Object.keys(estado).length ? estado : null;
}

function versionGuardada(historial: unknown, capituloId: string): unknown {
  const dato = esObjeto(historial) ? historial[CLAVE_CONFLICTO] : null;
  return esObjeto(dato) && dato.capituloId === capituloId ? dato.version : null;
}

export function resolverVista(hash: string, almacen: Pick<Almacen, 'leer'>, historial: unknown = null): Vista {
  const ruta = analizarRuta(hash);
  if (ruta.tipo === 'indice' || (ruta.tipo === 'error' && ruta.capituloId === undefined)) return ruta;

  const capituloId = ruta.capituloId as string;
  const guardado = almacen.leer(capituloId);
  const restaurar = (
    estado: 'bloqueada' | 'revelada',
    aviso: string | null,
    conflicto: Conflicto | null = null,
  ): Vista => ({
    tipo: 'caso',
    sesion: crearSesion({
      capituloId,
      varianteId: guardado?.varianteId,
      modo: 'evaluacion',
      evaluacion: estado,
      opcionElegida: guardado?.opcion ?? null,
    }),
    aviso,
    conflicto,
  });

  // El bloqueo gana a cualquier ruta del capítulo, incluidas las no válidas.
  if (guardado?.estado === 'bloqueada') {
    const { variantes } = buscarCapitulo(capituloId);
    // La versión pedida ahora; si no pide otra, la que quedó anotada en esta entrada del historial.
    const pedida =
      ruta.tipo === 'caso' && ruta.versionExplicita && ruta.varianteId !== guardado.varianteId
        ? variantes.find((v) => v.id === ruta.varianteId)
        : variantes.find((v) => v.version === versionGuardada(historial, capituloId) && v.id !== guardado.varianteId);
    if (pedida) {
      const enlace = construirEnlace({ capituloId, varianteId: pedida.id, modo: 'evaluacion' });
      return restaurar('bloqueada', AVISO_BLOQUEO, { version: pedida.version, enlace });
    }
    const esSuEvaluacion =
      ruta.tipo === 'caso' && ruta.versionExplicita && ruta.modo === 'evaluacion' && ruta.varianteId === guardado.varianteId;
    return restaurar('bloqueada', esSuEvaluacion ? null : AVISO_BLOQUEO);
  }
  if (ruta.tipo === 'error') return ruta;
  // Sin versión explícita, `ruta.varianteId` es la predeterminada.
  if (guardado?.estado === 'revelada' && ruta.modo === 'evaluacion' && ruta.varianteId === guardado.varianteId) {
    return restaurar('revelada', null);
  }
  const { varianteId, modo } = ruta;
  return { tipo: 'caso', sesion: crearSesion({ capituloId, varianteId, modo }), aviso: null, conflicto: null };
}

export function reducirVista(vista: Vista, accion: Accion): Vista {
  if (accion.tipo === 'ir') return accion.vista;
  if (vista.tipo !== 'caso') return vista;
  const sesion = reducir(vista.sesion, accion.accion);
  if (sesion === vista.sesion) return vista;
  const bloqueada = sesion.evaluacion === 'bloqueada';
  return {
    tipo: 'caso',
    sesion,
    aviso: bloqueada ? vista.aviso : null,
    // Desaparece al revelar o al cambiar de versión.
    conflicto: bloqueada && sesion.varianteId === vista.sesion.varianteId ? vista.conflicto : null,
  };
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
