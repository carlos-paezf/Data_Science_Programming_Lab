import type { SentenciaId } from '../domain/tipos';
import { buscar } from './buscar';
import { codigo } from './codigo';

export function listado(
  capituloId: string,
  varianteId: string,
): readonly { id: SentenciaId; numero: number; codigo: string }[] {
  return buscar(capituloId, varianteId).variante.instrucciones.map((i, n) => ({
    id: i.id,
    numero: n + 1,
    codigo: codigo(i),
  }));
}
