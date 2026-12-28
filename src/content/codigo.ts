import type { Instruccion } from '../domain/tipos';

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
  }
}
