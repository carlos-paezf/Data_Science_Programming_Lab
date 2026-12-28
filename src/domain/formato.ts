import { ConfiguracionInvalida } from './errores';
import type { Diccionario, Estado, Lista, Tupla, Valor } from './tipos';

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

/** repr() de un float dentro del tramo en que Python no usa notación científica. */
function reprDecimal(x: number): string {
  if (x !== 0 && !(Math.abs(x) >= 1e-4 && Math.abs(x) < 1e16))
    throw new ConfiguracionInvalida(`float fuera del intervalo admitido: ${x}`);
  if (Object.is(x, -0)) return '-0.0';
  return Number.isInteger(x) ? `${x}.0` : String(x);
}

export function formatear(x: Valor | Lista | Tupla, modo: 'repr' | 'str'): string {
  if ('elementos' in x) {
    const dentro = x.elementos.map((e) => formatear(e, 'repr')).join(', ');
    if (!x.id.startsWith('T')) return `[${dentro}]`;
    return x.elementos.length === 1 ? `(${dentro},)` : `(${dentro})`;
  }
  switch (x.tipo) {
    case 'ref':
      return `lista ${x.lista}`;
    case 'tuple':
      return `tupla ${x.tupla}`;
    case 'dict':
      return `diccionario ${x.diccionario}`;
    case 'function':
      return `función ${x.funcion}(${x.parametros.join(', ')})`;
    case 'int':
      return String(x.valor);
    case 'float':
      return reprDecimal(x.valor);
    case 'NoneType':
      return 'None';
    case 'str':
      return modo === 'str' ? x.valor : reprTexto(x.valor);
  }
}

/** El contenido de un diccionario como lo escribe Python: necesita las tuplas del estado. */
export function formatearDiccionario(estado: Estado, d: Diccionario): string {
  const entradas = d.entradas.map(
    (e) => `${reprTexto(e.clave)}: ${formatear(estado.tuplas.find((t) => t.id === e.tupla)!, 'repr')}`,
  );
  return `{${entradas.join(', ')}}`;
}

/** Como lo busca Python: primero en el ámbito local y después fuera. */
export function valorDeNombre(estado: Estado, nombre: string): Valor | undefined {
  const en = (v: { nombre: string }) => v.nombre === nombre;
  return (estado.marco?.nombres.find(en) ?? estado.nombres.find(en))?.valor;
}

/** Válido si -n <= i < n. Sin módulo: un desbordamiento devuelve null. */
export function resolverIndice(longitud: number, indice: number): number | null {
  if (!Number.isInteger(indice) || indice < -longitud || indice >= longitud) return null;
  return indice < 0 ? longitud + indice : indice;
}
