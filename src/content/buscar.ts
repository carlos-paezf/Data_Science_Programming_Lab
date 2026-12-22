import { ConfiguracionInvalida } from '../domain/errores';
import { capitulos } from './capitulos';
import type { Capitulo, Variante } from './tipos';

export function buscar(capituloId: string, varianteId: string): { capitulo: Capitulo; variante: Variante } {
  const capitulo = buscarCapitulo(capituloId);
  const variante = capitulo.variantes.find((v) => v.id === varianteId);
  if (!variante) throw new ConfiguracionInvalida(`Variante desconocida: ${capituloId}/${varianteId}`);
  return { capitulo, variante };
}

export function buscarCapitulo(capituloId: string): Capitulo {
  const capitulo = capitulos.find((c) => c.id === capituloId);
  if (!capitulo) throw new ConfiguracionInvalida(`Capítulo desconocido: ${capituloId}`);
  return capitulo;
}
