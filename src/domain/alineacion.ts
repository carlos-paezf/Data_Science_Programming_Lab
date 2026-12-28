// Alinea dos ejecuciones por momento y comprueba que la comparación declarada sea posible.
import { buscar } from '../content/buscar';
import type { Capitulo, ComparacionDef, Variante } from '../content/tipos';
import { congelar } from './congelar';
import { ConfiguracionInvalida } from './errores';
import type { SentenciaId, Traza } from './tipos';
import { generarTraza, pasoDe, puntoPrediccion } from './traza';

export interface LadoMomento {
  readonly paso: number; // paso de su traza que se muestra
  readonly omite: boolean; // este momento no ocurre en este lado
}
export interface Momento {
  readonly sentencia: SentenciaId;
  readonly vuelta: number | null;
  readonly didactico: boolean;
  readonly izquierda: LadoMomento;
  readonly derecha: LadoMomento;
}

const claveDe = ({ operacion: o }: Traza['pasos'][number]): string => `${o.sentencia}/${o.vuelta}/${o.didactico}`;

/** Funde las dos trazas. El lado que no tiene un momento se queda en su último paso anterior. */
export function alinear(izquierda: Traza, derecha: Traza): readonly Momento[] {
  const [a, b] = [izquierda.pasos.map(claveDe), derecha.pasos.map(claveDe)];
  const momentos: Momento[] = [];
  let i = 0;
  let d = 0;
  while (i < a.length || d < b.length) {
    const enAmbos = a[i] !== undefined && a[i] === b[d];
    // Si lo del lado izquierdo llega más tarde al derecho, lo de ahora es solo del derecho.
    const soloDerecha = !enAmbos && d < b.length && (i >= a.length || b.indexOf(a[i]!, d) >= 0);
    const conIzquierda = enAmbos || !soloDerecha;
    const conDerecha = enAmbos || soloDerecha;
    const { sentencia, vuelta, didactico } = (conIzquierda ? izquierda.pasos[i]! : derecha.pasos[d]!).operacion;
    if (conIzquierda) i += 1;
    if (conDerecha) d += 1;
    momentos.push({
      sentencia,
      vuelta,
      didactico,
      izquierda: { paso: i, omite: !conIzquierda },
      derecha: { paso: d, omite: !conDerecha },
    });
  }
  return congelar(momentos);
}

/** Índice (desde 1) del momento en que un lado ejecuta ese paso; 0 antes de empezar. */
export function momentoDe(momentos: readonly Momento[], lado: 'izquierda' | 'derecha', paso: number): number {
  return paso === 0 ? 0 : momentos.findIndex((m) => !m[lado].omite && m[lado].paso === paso) + 1;
}

/** `desde` y `retorno` son el mismo momento en los dos lados, y `desde` queda después de cada pausa. */
export function validarComparacion(
  definicion: ComparacionDef,
  izquierda: Traza,
  derecha: Traza,
  pausas: readonly [izquierda: number, derecha: number],
): void {
  const momentos = alinear(izquierda, derecha);
  for (const punto of ['desde', 'retorno'] as const) {
    const en = momentoDe(momentos, 'izquierda', pasoDe(izquierda, definicion[punto]));
    if (en !== momentoDe(momentos, 'derecha', pasoDe(derecha, definicion[punto])))
      throw new ConfiguracionInvalida(`${definicion.nombre}: «${punto}» no cae en el mismo momento en los dos lados`);
  }
  if (pasoDe(izquierda, definicion.desde) <= pausas[0] || pasoDe(derecha, definicion.desde) <= pausas[1])
    throw new ConfiguracionInvalida(`${definicion.nombre}: «desde» debe quedar después de la pausa`);
}

/** La definición que corresponde a lo que ofrece la variante; null si no ofrece comparación. */
export function definicionEn(capitulo: Capitulo, variante: Variante): ComparacionDef | null {
  const con = variante.comparacion?.con;
  if (con === undefined) return null;
  const definicion = capitulo.comparaciones?.find((c) => c.variantes.includes(variante.id) && c.variantes.includes(con));
  if (!definicion) throw new ConfiguracionInvalida(`Comparación sin definición: ${capitulo.id}/${variante.id}`);
  return definicion;
}

const validadas = new WeakSet<ComparacionDef>();

/** La comparación que ofrece una variante, ya validada contra sus trazas. */
export function definicionDeComparacion(capituloId: string, varianteId: string): ComparacionDef | null {
  const { capitulo, variante } = buscar(capituloId, varianteId);
  const definicion = definicionEn(capitulo, variante);
  if (definicion && !validadas.has(definicion)) {
    const [a, b] = definicion.variantes;
    validarComparacion(definicion, generarTraza(capituloId, a), generarTraza(capituloId, b), [
      puntoPrediccion(capituloId, a),
      puntoPrediccion(capituloId, b),
    ]);
    validadas.add(definicion);
  }
  return definicion;
}
