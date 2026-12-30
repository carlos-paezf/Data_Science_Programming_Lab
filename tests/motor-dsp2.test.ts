// DSP-2 contra la matriz escrita a mano y la copia de CPython; estas pruebas no lanzan Python (tests/barrido.test.ts sí).
import { describe, expect, it } from 'vitest';
import { capitulos, listado } from '../src/content';
import { estadoEn, generarTraza, puntoPrediccion, type Estado, type Vinculo } from '../src/domain';
import { casos2, referencia2, type VisitaReferencia } from './apoyo';

const vinculo = ({ nombre, valor: v }: Vinculo) =>
  v.tipo === 'ref'
    ? { nombre, tipo: 'list', lista: v.lista }
    : v.tipo === 'tuple'
      ? { nombre, tipo: 'tuple', tupla: v.tupla }
      : v.tipo === 'dict'
        ? { nombre, tipo: 'dict', diccionario: v.diccionario }
        : v.tipo === 'function'
          ? { nombre, tipo: 'function', funcion: v.funcion, parametros: [...v.parametros] }
          : { nombre, tipo: v.tipo, valor: 'valor' in v ? v.valor : null };
const porId = <T>(xs: readonly { id: string }[], valor: (x: never) => T) =>
  Object.fromEntries(xs.map((x) => [x.id, valor(x as never)]));
const escalares = (x: { elementos: readonly unknown[] }) => x.elementos.map((e) => ({ ...(e as object) }));
const plano = (e: Estado) => ({
  nombres: e.nombres.map(vinculo),
  listas: porId(e.listas, escalares),
  tuplas: porId(e.tuplas, escalares),
  diccionarios: porId(e.diccionarios, (d: Estado['diccionarios'][number]) => d.entradas.map((x) => ({ ...x }))),
  local: e.marco && {
    funcion: e.marco.funcion,
    nombres: e.marco.nombres.map(vinculo),
    devuelto: e.marco.devuelto && { ...e.marco.devuelto },
  },
  salida: [...e.salida],
});
const deReferencia = ({ nombres, listas, tuplas, diccionarios, local, salida }: VisitaReferencia) => ({
  nombres, listas, tuplas, diccionarios, local, salida,
});

describe.each(casos2)('$nombre', (caso) => {
  const traza = generarTraza(caso.capitulo, caso.variante);
  const referencia = referencia2.variantes.find((v) => v.capitulo === caso.capitulo && v.variante === caso.variante)!;
  const reales = traza.pasos.filter((p) => !p.operacion.didactico);

  it('código, líneas, vueltas, pausa y predeterminada de la matriz', () => {
    expect(listado(caso.capitulo, caso.variante).map((l) => '    '.repeat(l.nivel) + l.codigo)).toEqual(caso.codigo);
    expect(reales.map((p) => Number(p.operacion.sentencia.slice(1)))).toEqual(caso.lineas);
    expect(reales.map((p) => p.operacion.vuelta)).toEqual(caso.vueltas);
    // La matriz cuenta visitas de CPython, y la pausa siempre cae antes del paso que recibe.
    expect(puntoPrediccion(caso.capitulo, caso.variante)).toBe(caso.pausa.paso);
    const capitulo = capitulos.find((c) => c.id === caso.capitulo)!;
    expect(capitulo.variantePredeterminada === caso.variante).toBe(caso.predeterminada);
  });

  it('cada visita deja el estado de CPython', () => {
    reales.forEach((paso, i) => {
      const r = referencia.pasos[i]!;
      expect(plano(paso.estado), `visita ${i + 1}`).toEqual(deReferencia(r));
      expect(paso.estado.excepcion?.mensaje ?? null).toBe(r.excepcion?.mensaje ?? null);
    });
    for (const paso of traza.pasos.filter((p) => p.operacion.didactico))
      expect(plano(paso.estado)).toEqual(deReferencia(referencia.alVolver!));
  });

  it('salida y excepción de la matriz', () => {
    const fin = estadoEn(traza, traza.pasos.length);
    expect([...fin.salida]).toEqual(caso.salida);
    expect(fin.excepcion && [fin.excepcion.clase, fin.excepcion.sentencia, fin.excepcion.mensaje]).toEqual(
      caso.excepcion && [caso.excepcion.clase, `L${caso.excepcion.linea}`, caso.excepcion.mensaje],
    );
  });
});
