import { formatear, type Estado, type Forma, type Vinculo } from '../domain';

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
    case 'function':
      return `${nombre} es la ${formatear(valor, 'repr')}.`;
    default:
      return `${nombre} vale ${formatear(valor, 'repr')}, de tipo ${valor.tipo}.`;
  }
}

/** Alternativa textual del diagrama. Enumera sin contar ni concluir: es válida durante una predicción. */
export function describirEstado(estado: Estado, negativos: boolean, forma: Forma): string {
  // Con ciclo o función no se habla de índices: el caso no define la palabra.
  const sitio = forma === 'ciclo' || forma === 'funcion' ? 'posición' : 'índice';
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
  partes.push(estado.salida.length ? `Salida: ${estado.salida.join(' / ')}.` : estado.excepcion ? 'Sin salida.' : 'Todavía no hay salida.');
  if (estado.excepcion) partes.push(`${estado.excepcion.clase}: ${estado.excepcion.mensaje}.`);
  return partes.join(' ');
}
