// Lo que Presentación muestra, anuncia y cronometra en cada paso.
import { buscar } from '../content/buscar';
import { aplanar } from './programa';
import { generarTraza, pasoDe, puntoPrediccion } from './traza';
import type { Traza } from './tipos';

export interface Explicacion {
  readonly frase: string;
  readonly razon: string | null;
  readonly matiz: string | null; // lo propio del caso que el motor no puede deducir
  readonly memoria: string;
  readonly consola: string;
}

/** null en el paso 0. */
export function explicacionDe(capituloId: string, varianteId: string, cursor: number): Explicacion | null {
  const traza = generarTraza(capituloId, varianteId);
  const { demostracion } = buscar(capituloId, varianteId).variante;
  const matiz = demostracion && pasoDe(traza, demostracion.tras) === cursor ? demostracion.texto : null;
  return explicarTraza(traza, cursor, puntoPrediccion(capituloId, varianteId), matiz);
}

/** Lo mismo desde una traza, sin pasar por el catálogo. `prediccion` es el paso de la pausa. */
export function explicarTraza(traza: Traza, cursor: number, prediccion: number, matiz: string | null = null): Explicacion | null {
  const paso = traza.pasos[cursor - 1];
  if (!paso) return null;
  const { frase, memoria, consola } = paso.operacion.narracion;
  return {
    frase,
    razon: razonEn(traza, cursor, prediccion),
    matiz,
    memoria,
    consola: paso.estado.excepcion ? `${consola} ${detenido(traza)}` : consola,
  };
}

/** Una razón ya leída en la misma ejecución no se repite, salvo en la operación que se preguntaría. */
function razonEn(traza: Traza, cursor: number, prediccion: number): string | null {
  const { razon } = traza.pasos[cursor - 1]!.operacion.narracion;
  const dada = cursor !== prediccion + 1 && traza.pasos.slice(0, cursor - 1).some((p) => p.operacion.narracion.razon === razon);
  return dada ? null : razon;
}

/** Tras una excepción: las líneas que no se llegaron a visitar nunca. */
function detenido({ programa, pasos }: Traza): string {
  const visitadas = new Set(pasos.map((p) => p.operacion.sentencia));
  const faltan = aplanar(programa).filter((l) => !visitadas.has(l.instruccion.id)).map((l) => l.instruccion.id.slice(1));
  const aqui = 'El programa se detiene aquí';
  if (!faltan.length) return `${aqui}.`;
  if (faltan.length === 1) return `${aqui}: la línea ${faltan[0]} no se ejecuta.`;
  return `${aqui}: las líneas ${faltan.slice(0, -1).join(', ')} y ${faltan.at(-1)} no se ejecutan.`;
}

/** Todo seguido, en el orden en que se ve. */
export function textoDe({ frase, razon, matiz, memoria, consola }: Explicacion): string {
  return [frase, razon, matiz, `Memoria: ${memoria}`, `Salida: ${consola}`].filter(Boolean).join(' ');
}
