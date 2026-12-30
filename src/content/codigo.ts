import type { Instruccion, Modulo } from '../domain/tipos';

/** El nombre corto de siempre: `import numpy as np`. */
export const ALIAS: Readonly<Record<Modulo, string>> = { numpy: 'np', pandas: 'pd' };

export const literal = (v: string | number): string => (typeof v === 'string' ? JSON.stringify(v) : String(v));

/** Expresión o sentencia Python de una instrucción. */
export function codigo(i: Instruccion): string {
  switch (i.op) {
    case 'asignar-literal':
      return `${i.nombre} = ${literal(i.valor)}`;
    case 'asignar-lista':
      return `${i.nombre} = [${i.elementos.map(literal).join(', ')}]`;
    case 'repetir':
      return `${i.destino} = ${i.origen} * ${i.veces}`;
    case 'convertir-multiplicar':
      return `${i.destino} = int(${i.origen}) * ${i.factor}`;
    case 'leer-indice':
      return `${i.destino} = ${i.lista}[${i.indice}]`;
    case 'compartir':
      return `${i.destino} = ${i.origen}`;
    case 'copiar':
      return `${i.destino} = ${i.origen}.copy()`;
    case 'escribir-indice':
      return `${i.lista}[${i.indice}] = ${i.valor}`;
    case 'imprimir':
      return `print(${i.nombre})`;
    case 'asignar-diccionario': {
      const tupla = (v: readonly number[]) => `(${v.join(', ')}${v.length === 1 ? ',' : ''})`;
      return `${i.nombre} = {${i.entradas.map((e) => `${literal(e.clave)}: ${tupla(e.valores)}`).join(', ')}}`;
    }
    case 'leer-clave':
      return `${i.destino} = ${i.diccionario}[${literal(i.clave)}]`;
    case 'leer-posicion':
      return `${i.destino} = ${i.tupla}[${i.indice}]`;
    case 'para':
      return `for ${i.variable} in ${i.lista}:`;
    case 'si':
      return i.condicion.clase === 'vacia'
        ? `if not ${i.condicion.nombre}:`
        : `if ${i.condicion.nombre} ${i.condicion.operador} ${i.condicion.umbral}:`;
    case 'agregar':
      return `${i.lista}.append(${i.elemento})`;
    case 'definir':
      return `def ${i.funcion}(${i.parametro}):`;
    case 'devolver-none':
      return 'return None';
    case 'devolver-media':
      return `return sum(${i.lista}) / len(${i.lista})`;
    case 'llamar':
      return `${i.destino} = ${i.funcion}(${i.argumento})`;
    case 'importar':
      return `import ${i.modulo} as ${ALIAS[i.modulo]}`;
    case 'crear-arreglo':
      return `${i.destino} = np.array(${i.lista})`;
    case 'crear-matriz':
      return `${i.nombre} = np.array([${i.filas.map((f) => `[${f.join(', ')}]`).join(', ')}])`;
    case 'crear-tabla':
      return `${i.nombre} = pd.DataFrame({${i.columnas.map((c) => `${literal(c.nombre)}: ${c.lista}`).join(', ')}})`;
    case 'multiplicar':
      return `${i.destino} = ${i.origen} * ${i.factor}`;
    case 'sumar':
      return `${i.destino} = ${i.arreglo}.sum(${i.eje === null ? '' : `axis=${i.eje}`})`;
    case 'comparar-columna':
      return `${i.destino} = ${i.tabla}[${literal(i.columna)}] ${i.operador} ${i.umbral}`;
    case 'filtrar':
      return `${i.destino} = ${i.tabla}.loc[${i.mascara}, ${literal(i.columna)}]`;
  }
}
