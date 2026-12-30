import { formatear, type Dato, type Estado, type Forma, type Operacion, type Vinculo } from '../domain';
import { enTupla, PYTHON } from './Datos';

const seguidos = (xs: readonly (string | number | boolean)[]) => xs.map(PYTHON).join(', ');

/** Un arreglo, una tabla o una serie, celda por celda y con los rótulos de fila y columna del dibujo. */
function objeto(d: Dato): string {
  if (d.clase === 'ndarray') {
    const [filas, columnas] = d.forma;
    const de = columnas === undefined ? seguidos(d.celdas) : Array.from({ length: filas! }, (_, f) => `fila ${f}: ${seguidos(d.celdas.slice(f * columnas, (f + 1) * columnas))}`).join('; ');
    return `un arreglo ${d.dtype} de forma ${enTupla(d.forma)}: ${de}`;
  }
  if (d.clase === 'DataFrame')
    return `una tabla: ${d.indice.map((i, f) => `fila ${i}: ${d.columnas.map((c) => `${c.nombre} ${PYTHON(c.valores[f]!)}`).join(', ')}`).join('; ')}`;
  const nombre = `${d.dtype}, de ${d.nombre}`;
  return d.valores.length ? `una serie ${nombre}: ${d.indice.map((i, n) => `fila ${i}: ${PYTHON(d.valores[n]!)}`).join('; ')}` : `una serie ${nombre}, sin filas`;
}

/** De dónde sale cada valor calculado: lo que el dibujo dice con la alineación y el operador. */
function enlaces(estado: Estado, { detalle: d, destino }: Operacion): string | null {
  const valor = (objetoId: string | null, posicion: readonly number[]): string => {
    const lista = estado.listas.find((l) => l.id === objetoId);
    if (lista) return formatear(lista.elementos[posicion[0]!]!, 'repr');
    const dato = estado.datos.find((x) => x.id === objetoId)!;
    if (dato.clase === 'ndarray') return String(dato.celdas[posicion.length === 2 ? posicion[0]! * dato.forma[1]! + posicion[1]! : posicion[0]!]);
    return PYTHON(dato.clase === 'Series' ? dato.valores[posicion[0]!]! : dato.columnas[posicion[1]!]!.valores[posicion[0]!]!);
  };
  const de = 'procedencia' in d ? d.procedencia.map((p) => p.origenes.map((o) => valor(o.objeto, o.posicion))) : [];
  switch (d.clase) {
    case 'repetir-lista':
      return `En ${destino}, ${Array.from({ length: d.veces }, (_, v) => `vuelta ${v + 1}: ${de.slice((v * de.length) / d.veces, ((v + 1) * de.length) / d.veces).join(', ')}`).join('; ')}.`;
    case 'multiplicar-celdas':
      return `En ${destino}, ${d.procedencia.map((p, n) => `${de[n]} × ${d.factor} = ${valor(p.destino.objeto, p.destino.posicion)}`).join('; ')}.`;
    case 'reducir':
      return `En ${destino}, ${de.map((g, n) => `${d.eje === 0 ? `columna ${n}: ` : d.eje === 1 ? `fila ${n}: ` : ''}${g.join(' + ')} = ${d.valores[n]}`).join('; ')}. La forma pasa de ${enTupla(d.formaDe)} a ${enTupla(d.formaA)}.`;
    case 'filtrar':
      return `${d.conservadas.length ? `Pasan las filas ${d.conservadas.join(', ')}.` : 'No pasa ninguna fila.'}${d.descartadas.length ? ` Quedan fuera las filas ${d.descartadas.join(', ')}.` : ''}`;
    default:
      return null;
  }
}

/** Lo que se dice de un nombre: su valor, o el objeto al que llega. */
function describir(estado: Estado, { nombre, valor }: Vinculo): string {
  switch (valor.tipo) {
    case 'ref':
      return `${nombre} apunta a la ${formatear(valor, 'repr')}.`;
    case 'dict':
      return `${nombre} apunta al diccionario.`;
    case 'tuple': {
      const tupla = estado.tuplas.find((t) => t.id === valor.tupla)!;
      const entrada = estado.diccionarios.flatMap((d) => d.entradas).find((e) => e.tupla === valor.tupla);
      const de = entrada ? `, la misma de la clave ${formatear({ tipo: 'str', valor: entrada.clave }, 'repr')}` : '';
      return `${nombre} apunta a la tupla ${formatear(tupla, 'repr')}${de}.`;
    }
    case 'module':
      return `${nombre} es el módulo ${valor.modulo}.`;
    case 'ndarray':
    case 'DataFrame':
    case 'Series':
      return `${nombre} es ${objeto(estado.datos.find((d) => d.id === valor.dato)!)}.`;
    case 'int64':
      return `${nombre} vale ${valor.valor}, de tipo int64.`;
    case 'function':
      return `${nombre} es la ${formatear(valor, 'repr')}.`;
    default:
      return `${nombre} vale ${formatear(valor, 'repr')}, de tipo ${valor.tipo}.`;
  }
}

/** Todo lo impreso en un renglón: un print() puede ocupar varios. */
export const enUnaLinea = (salida: readonly string[]) => salida.join('\n').replaceAll('\n', ' / ');

/** Alternativa textual del diagrama. Enumera sin contar ni concluir: es válida durante una predicción. */
export function describirEstado(estado: Estado, negativos: boolean, forma: Forma, hechas: readonly Operacion[] = []): string {
  // Con ciclo o función no se habla de índices: el caso no define la palabra.
  const sitio = forma === 'ciclo' || forma === 'funcion' || forma === 'datos' ? 'posición' : 'índice';
  const partes: string[] = [];
  if (estado.nombres.length === 0) partes.push('La memoria está vacía.');
  for (const v of estado.nombres) partes.push(describir(estado, v));
  if (estado.marco) {
    partes.push(`Dentro de ${estado.marco.funcion}():`, ...estado.marco.nombres.map((v) => describir(estado, v)));
    if (estado.marco.devuelto) partes.push(`Devuelto: ${formatear(estado.marco.devuelto, 'repr')}.`);
  }
  for (const entrada of estado.diccionarios.flatMap((d) => d.entradas)) {
    const tupla = estado.tuplas.find((t) => t.id === entrada.tupla)!;
    const posiciones = tupla.elementos.map((e, i) => `posición ${i}: ${formatear(e, 'repr')}`).join(', ');
    partes.push(`Clave ${formatear({ tipo: 'str', valor: entrada.clave }, 'repr')}: ${posiciones}.`);
  }
  for (const lista of estado.listas) {
    // Cada celda con los índices que se ven en el dibujo.
    const n = lista.elementos.length;
    const celdas = lista.elementos.map((e, i) => `${sitio} ${i}${negativos ? ` o ${i - n}` : ''}: ${formatear(e, 'repr')}`).join(', ');
    partes.push(`Lista ${lista.id}: ${celdas || 'sin elementos'}.`);
  }
  for (const o of hechas) partes.push(enlaces(estado, o) ?? '');
  partes.push(estado.salida.length ? `Salida: ${enUnaLinea(estado.salida)}.` : estado.excepcion ? 'Sin salida.' : 'Todavía no hay salida.');
  if (estado.excepcion) partes.push(`${estado.excepcion.clase}: ${estado.excepcion.mensaje}.`);
  return partes.filter(Boolean).join(' ');
}
