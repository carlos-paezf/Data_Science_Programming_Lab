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
  }
}
