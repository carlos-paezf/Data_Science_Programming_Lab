import { ConfiguracionInvalida } from './errores';
import type { Arreglo, Dato, Diccionario, Estado, Lista, Serie, Tupla, Valor } from './tipos';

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
    case 'module':
      return `módulo ${x.modulo}`;
    case 'int64':
      return modo === 'str' ? String(x.valor) : `np.int64(${x.valor})`;
    case 'ndarray':
      return `arreglo ${x.dato}`;
    case 'DataFrame':
      return `tabla ${x.dato}`;
    case 'Series':
      return `serie ${x.dato}`;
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

const largo = (t: string): number => [...t].length;
const derecha = (t: string, ancho: number): string => ' '.repeat(ancho - largo(t)) + t;
const izquierda = (t: string, ancho: number): string => t + ' '.repeat(ancho - largo(t));

/** Arreglos de una o dos dimensiones: NumPy alinea todas las celdas al ancho de la mayor. */
function formatearArreglo({ forma, celdas }: Arreglo, modo: 'repr' | 'str'): string {
  const [separa, abre, cierra] = modo === 'repr' ? [', ', 'array(', ')'] : [' ', '', ''];
  const ancho = Math.max(...celdas.map((n) => String(n).length));
  const fila = (xs: readonly number[]) => `[${xs.map((n) => derecha(String(n), ancho)).join(separa)}]`;
  if (forma.length === 1) return abre + fila(celdas) + cierra;
  const [filas, columnas] = forma as [number, number];
  const sangria = ' '.repeat(abre.length + 1);
  const renglones = Array.from({ length: filas }, (_, f) => fila(celdas.slice(f * columnas, (f + 1) * columnas)));
  return `${abre}[${renglones.join(`${separa.trimEnd()}\n${sangria}`)}]${cierra}`;
}

const PYTHON = (v: string | number | boolean): string => (typeof v === 'boolean' ? (v ? 'True' : 'False') : String(v));

function formatearSerie({ nombre, dtype, indice, valores }: Serie): string {
  if (!valores.length) return `Series([], Name: ${nombre}, dtype: ${dtype})`;
  const etiquetas = indice.map(String);
  const textos = valores.map(PYTHON);
  const [a, b] = [Math.max(...etiquetas.map(largo)), Math.max(...textos.map(largo))];
  return [...etiquetas.map((e, n) => `${izquierda(e, a)}    ${derecha(textos[n]!, b)}`), `Name: ${nombre}, dtype: ${dtype}`].join('\n');
}

/** Como lo escriben NumPy y pandas. El texto de una tabla entera no está modelado. */
export function formatearDato(d: Dato, modo: 'repr' | 'str'): string {
  if (d.clase === 'DataFrame') throw new ConfiguracionInvalida('El texto de una tabla completa no está modelado');
  return d.clase === 'ndarray' ? formatearArreglo(d, modo) : formatearSerie(d);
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
