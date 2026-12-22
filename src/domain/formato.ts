import type { Lista, Valor } from './tipos';

/** Como repr() de CPython para las cadenas sencillas de estos programas. */
function reprTexto(s: string): string {
  const comilla = s.includes("'") && !s.includes('"') ? '"' : "'";
  const cuerpo = s
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/\r/g, '\\r')
    .replace(/\t/g, '\\t')
    .replaceAll(comilla, `\\${comilla}`);
  return comilla + cuerpo + comilla;
}

export function formatear(x: Valor | Lista, modo: 'repr' | 'str'): string {
  if ('elementos' in x) return `[${x.elementos.map((e) => formatear(e, 'repr')).join(', ')}]`;
  if (x.tipo === 'ref') return `lista ${x.lista}`;
  if (x.tipo === 'int') return String(x.valor);
  return modo === 'str' ? x.valor : reprTexto(x.valor);
}

/** Válido si -n <= i < n. Sin módulo: un desbordamiento devuelve null. */
export function resolverIndice(longitud: number, indice: number): number | null {
  if (!Number.isInteger(indice) || indice < -longitud || indice >= longitud) return null;
  return indice < 0 ? longitud + indice : indice;
}
