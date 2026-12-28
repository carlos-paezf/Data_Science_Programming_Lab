import { aplanar } from '../domain/programa';
import type { SentenciaId } from '../domain/tipos';
import { buscar } from './buscar';
import { codigo } from './codigo';

/** Una fila por línea. `codigo` no incluye la sangría: el texto Python es `'    '.repeat(nivel) + codigo`. */
export function listado(
  capituloId: string,
  varianteId: string,
): readonly { id: SentenciaId; numero: number; codigo: string; nivel: number }[] {
  return aplanar(buscar(capituloId, varianteId).variante.instrucciones).map(({ instruccion, nivel }, n) => ({
    id: instruccion.id,
    numero: n + 1,
    codigo: codigo(instruccion),
    nivel,
  }));
}
