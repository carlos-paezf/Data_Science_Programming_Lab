// Lo que se dice de las operaciones de NumPy y pandas. Los valores salen de la procedencia de la traza, no del caso.
import { formatear, formatearDato } from './formato';
import type { Arreglo, Celda, Detalle, DetalleDatos, Estado, Instruccion, Narracion, Procedencia, Tabla } from './tipos';

const CLASES: Record<DetalleDatos['clase'], true> = {
  importar: true, 'crear-arreglo': true, 'crear-tabla': true, 'repetir-lista': true,
  'multiplicar-celdas': true, reducir: true, enmascarar: true, filtrar: true,
};
export const esDetalleDeDatos = (d: Detalle): d is DetalleDatos => d.clase in CLASES;

const enumerar = (partes: readonly string[]): string =>
  partes.length < 2 ? partes.join('') : `${partes.slice(0, -1).join(', ')} y ${partes.at(-1)}`;
const plural = (n: number, uno: string, varios: string): string => `${n} ${n === 1 ? uno : varios}`;
/** Como la escribe Python: (3,) y (2, 3). */
const tupla = (forma: readonly number[]): string => (forma.length === 1 ? `(${forma[0]},)` : `(${forma.join(', ')})`);

/** El valor que hay en una celda, escrito como en Python. */
function valorEn(e: Estado, { objeto, posicion }: Celda): string {
  const lista = e.listas.find((l) => l.id === objeto);
  if (lista) return formatear(lista.elementos[posicion[0]!]!, 'repr');
  const d = e.datos.find((x) => x.id === objeto)!;
  if (d.clase === 'ndarray') return String(d.celdas[posicion.length === 2 ? posicion[0]! * d.forma[1]! + posicion[1]! : posicion[0]!]);
  if (d.clase === 'Series') return String(d.valores[posicion[0]!]);
  return String(d.columnas[posicion[1]!]!.valores[posicion[0]!]);
}

const arreglo = (e: Estado, id: string): Arreglo => e.datos.find((d) => d.id === id) as Arreglo;
const texto = (e: Estado, id: string): string => formatearDato(arreglo(e, id), 'str');
const lista = (e: Estado, id: string): string => formatear(e.listas.find((l) => l.id === id)!, 'repr');
const sumandos = (e: Estado, { origenes }: Procedencia): string => origenes.map((c) => valorEn(e, c)).join(' + ');

type Dicho = Omit<Narracion, 'consola' | 'siguiente'>;

export function narrarDatos(i: Instruccion, d: DetalleDatos, e: Estado): Dicho {
  const destino = 'destino' in i ? i.destino : '';
  const origen = i.op === 'multiplicar' ? i.origen : i.op === 'sumar' ? i.arreglo : i.op === 'comparar-columna' || i.op === 'filtrar' ? i.tabla : '';
  switch (d.clase) {
    case 'importar':
      return {
        ocurrio: `Se importó ${d.modulo} con el nombre ${d.nombre}.`,
        porque: 'import carga herramientas que no vienen en el Python básico.',
        cambio: `Existe ${d.nombre}.`,
        frase: `import carga ${d.modulo} y ${d.nombre} es el nombre corto para usarlo.`,
        razon: null,
        memoria: `se agrega el nombre ${d.nombre}; todavía no hay datos.`,
      };
    case 'crear-arreglo': {
      const a = arreglo(e, d.dato);
      const de = d.lista === null ? null : `la lista ${d.lista}`;
      return {
        ocurrio: `Se creó el arreglo ${d.nombre} con forma ${tupla(a.forma)}.`,
        porque: 'Un arreglo guarda valores de un mismo tipo y hace la misma cuenta con todos a la vez.',
        cambio: `${d.nombre} guarda ${plural(a.celdas.length, 'valor', 'valores')} de tipo ${a.dtype}.`,
        frase: de
          ? `np.array() copia los valores de ${de} en un arreglo nuevo, así que ${d.nombre} no es una lista.`
          : `np.array() crea un arreglo de ${plural(a.forma[0]!, 'fila', 'filas')} y ${plural(a.forma[1]!, 'columna', 'columnas')}, así que su forma es ${tupla(a.forma)}.`,
        razon: 'Un arreglo guarda valores de un mismo tipo y hace la misma cuenta con todos a la vez.',
        memoria: `se agrega ${d.nombre}, un arreglo ${a.dtype} de forma ${tupla(a.forma)}${de ? `; ${de} no cambia` : ''}.`,
      };
    }
    case 'crear-tabla': {
      const t = e.datos.find((x) => x.id === d.dato) as Tabla;
      const columnas = enumerar(t.columnas.map((c) => c.nombre));
      const llenado = i.op === 'crear-tabla' ? enumerar(i.columnas.map((c) => `${c.lista} llena la columna ${c.nombre}`)) : '';
      return {
        ocurrio: `Se creó la tabla ${d.nombre} con las columnas ${columnas}.`,
        porque: 'pandas numera las filas desde 0: esos números son su índice.',
        cambio: `${d.nombre} tiene ${plural(t.indice.length, 'fila', 'filas')}.`,
        frase: `pd.DataFrame() crea la tabla ${d.nombre}: ${llenado}.`,
        razon: 'pandas numera las filas desde 0: esos números son su índice.',
        memoria: `se agrega ${d.nombre}, con ${plural(t.indice.length, 'fila', 'filas')} e índice ${enumerar(t.indice.map(String))}; las listas no cambian.`,
      };
    }
    case 'repetir-lista':
      return {
        ocurrio: `Los elementos de ${origen} se repitieron ${plural(d.veces, 'vez', 'veces')}.`,
        porque: 'Lista por entero repite la lista: no multiplica sus números.',
        cambio: `${destino} apunta a la lista ${d.a}: ${lista(e, d.a)}.`,
        frase: `Como ${origen} es una lista, * ${d.veces} repite sus elementos y ${destino} recibe ${lista(e, d.a)}.`,
        razon: 'Lista por entero repite la lista: no multiplica sus números.',
        memoria: `se agrega ${destino}, con la lista nueva ${d.a}, de ${plural(d.procedencia.length, 'elemento', 'elementos')}; la lista ${d.de} no cambia.`,
      };
    case 'multiplicar-celdas': {
      const cuentas = enumerar(d.procedencia.map((p) => `${valorEn(e, p.origenes[0]!)} * ${d.factor} = ${valorEn(e, p.destino)}`));
      return {
        ocurrio: `Cada valor de ${origen} se multiplicó por ${d.factor}.`,
        porque: `${cuentas}.`,
        cambio: `${destino} guarda ${texto(e, d.a)}.`,
        frase: `Como ${origen} es un arreglo, * ${d.factor} multiplica cada valor y ${destino} recibe ${texto(e, d.a)}.`,
        razon: `Cada posición sale de la misma posición: ${cuentas}.`,
        memoria: `se agrega ${destino}, otro arreglo de forma ${tupla(arreglo(e, d.a).forma)}; ${origen} no cambia.`,
      };
    }
    case 'reducir': {
      const cuentas = enumerar(d.procedencia.map((p, n) => `${sumandos(e, p)} = ${d.valores[n]}`));
      const que = d.eje === 0 ? 'axis=0 suma hacia abajo, por columnas' : d.eje === 1 ? 'axis=1 suma hacia el lado, por filas' : 'Sin eje, .sum() suma todas las celdas';
      const recibe = d.a === null ? String(d.valores[0]) : texto(e, d.a);
      return {
        ocurrio: `${que}.`,
        porque: `${cuentas}.`,
        cambio: `${destino} recibe ${recibe}.`,
        frase: `${que}, así que ${destino} recibe ${recibe}.`,
        razon: `${cuentas}.`,
        memoria:
          d.a === null
            ? `se agrega ${destino}, un número suelto y sin ejes; ${origen} conserva su forma ${tupla(d.formaDe)}.`
            : `se agrega ${destino}, de forma ${tupla(d.formaA)}; ${origen} conserva su forma ${tupla(d.formaDe)}.`,
      };
    }
    case 'enmascarar': {
      const cumplen = d.procedencia.filter((p) => valorEn(e, p.destino) === 'true').length;
      const n = d.procedencia.length;
      const iguales = d.procedencia.some((p) => valorEn(e, p.origenes[0]!) === String(d.umbral));
      const cuentas = enumerar(
        d.procedencia.map((p) => `${valorEn(e, p.origenes[0]!)} ${d.operador} ${d.umbral} es ${valorEn(e, p.destino) === 'true' ? 'True' : 'False'}`),
      );
      const limite = d.operador === '>=' ? `${d.umbral} cumple, porque >= incluye la igualdad` : `${d.umbral} no cumple, porque > deja fuera la igualdad`;
      return {
        ocurrio: `Cada valor de ${d.columna} se comparó con ${d.umbral}.`,
        porque: `${cuentas}.`,
        cambio: `${destino} guarda un True o un False por fila.`,
        frase: `Se compara fila por fila, así que ${destino} guarda ${plural(n, 'respuesta', 'respuestas')}: ${cumplen} True y ${n - cumplen} False.`,
        razon: `${cuentas}${iguales ? `; ${limite}` : ''}.`,
        memoria: `se agrega ${destino}, una serie bool con el índice de ${origen}, que no cambia.`,
      };
    }
    case 'filtrar': {
      const valores = enumerar(d.procedencia.map((p) => valorEn(e, p.destino)));
      const etiquetas = (xs: readonly number[]) => `${xs.length === 1 ? 'la etiqueta' : 'las etiquetas'} ${enumerar(xs.map(String))}`;
      const hay = d.conservadas.length > 0;
      const mascara = i.op === 'filtrar' ? i.mascara : '';
      return {
        ocurrio: hay ? `.loc conservó ${plural(d.conservadas.length, 'fila', 'filas')} de ${origen}.` : `.loc no conservó ninguna fila de ${origen}.`,
        porque: `.loc deja solo las filas con True en ${mascara}.`,
        cambio: hay ? `${destino} guarda ${valores}, con ${etiquetas(d.conservadas)}.` : `${destino} es una serie vacía.`,
        frase: hay
          ? `.loc deja las filas con True y toma su ${d.columna}, así que ${destino} recibe ${valores}, con ${etiquetas(d.conservadas)}.`
          : `.loc deja las filas con True y aquí no hay ninguna, así que ${destino} es una serie vacía.`,
        razon: hay
          ? 'Cada valor conserva la etiqueta que tenía en la tabla: no se numera de nuevo.'
          : 'Que nada cumpla no es un error: el resultado sigue siendo una serie, sin filas.',
        memoria: `se agrega ${destino}, una serie ${hay ? `de ${plural(d.conservadas.length, 'valor', 'valores')}` : 'sin valores'}; ${origen} conserva sus ${plural(d.conservadas.length + d.descartadas.length, 'fila', 'filas')}.`,
      };
    }
  }
}
