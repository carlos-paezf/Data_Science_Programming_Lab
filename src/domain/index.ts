export type * from './tipos';
export { ConfiguracionInvalida } from './errores';
export { formatear, resolverIndice } from './formato';
export { generarTraza, estadoEn, operacionEn, metricas, puntoPrediccion, trazarPrograma, indicesNegativosVisibles } from './traza';
export { crearSesion, reducir, limite, lineasDe, comparacionDisponible } from './sesion';
export { crearComparacion, reducirComparacion } from './comparacion';
export type { Comparacion, AccionComparacion } from './comparacion';
export type { Sesion, AccionSesion } from './sesion';
