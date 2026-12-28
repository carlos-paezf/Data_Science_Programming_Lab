export type * from './tipos';
export { ConfiguracionInvalida } from './errores';
export { formatear, formatearDiccionario, resolverIndice, valorDeNombre } from './formato';
export { ladoAusente } from './ausente';
export type { LadoAusente } from './ausente';
export { aplanar, esLineal, formaDe, formaDePrograma, FORMAS, LIMITES, validarPrograma } from './programa';
export { LIMITES_TEXTO, textosLibres, validarCapitulo, type CampoTexto } from './capitulo';
export type { DefinicionForma, Forma, IdForma, LineaForma, LineaPrograma } from './programa';
export {
  generarTraza, estadoEn, operacionEn, siguienteDe, pasoDe, decisionEn, cotaEstructural, metricas, puntoPrediccion,
  trazarPrograma, indicesNegativosVisibles,
} from './traza';
export type { Agregado, Decision } from './traza';
export { crearSesion, reducir, limite, lineasDe, resuelta, recorridoVisible, comparacionDisponible } from './sesion';
export { faseDe, principalDe, contadorDe, explicarIndice } from './estudio';
export { alinear, momentoDe, definicionDeComparacion, definicionEn, validarComparacion } from './alineacion';
export type { Momento, LadoMomento } from './alineacion';
export { crearComparacion, reducirComparacion, ladosEn } from './comparacion';
export type { Comparacion, AccionComparacion } from './comparacion';
export type { Sesion, AccionSesion, Resolucion, Origen } from './sesion';
export type { Fase, Principal, DetalleIndice } from './estudio';
