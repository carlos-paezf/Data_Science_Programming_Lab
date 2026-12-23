import { formatear, type Estado } from '../domain';

/** Alternativa textual del diagrama. Enumera sin contar ni concluir: es válida durante una predicción. */
export function describirEstado(estado: Estado, negativos: boolean): string {
  const partes: string[] = [];
  if (estado.nombres.length === 0) partes.push('La memoria está vacía.');
  for (const { nombre, valor } of estado.nombres) {
    partes.push(
      valor.tipo === 'ref'
        ? `${nombre} apunta a la ${formatear(valor, 'repr')}.`
        : `${nombre} vale ${formatear(valor, 'repr')}, de tipo ${valor.tipo}.`,
    );
  }
  for (const lista of estado.listas) {
    // Cada celda con los índices que se ven en el dibujo.
    const n = lista.elementos.length;
    const celdas = lista.elementos.map((e, i) => `índice ${i}${negativos ? ` o ${i - n}` : ''}: ${formatear(e, 'repr')}`).join(', ');
    partes.push(`Lista ${lista.id}: ${celdas || 'sin elementos'}.`);
  }
  partes.push(estado.salida.length ? `Salida: ${estado.salida.join(' / ')}.` : estado.excepcion ? 'Sin salida.' : 'Todavía no hay salida.');
  if (estado.excepcion) partes.push(`${estado.excepcion.clase}: ${estado.excepcion.mensaje}.`);
  return partes.join(' ');
}
