import { describe, expect, it } from 'vitest';
import { capitulos, listado } from '../src/content';
import { estadoEn, generarTraza, metricas, operacionEn, resolverIndice, type Estado } from '../src/domain';
import { casos, casos2, casos3, matriz, pasosReferencia } from './apoyo';

const plano = (e: Estado) => ({
  nombres: e.nombres.map(({ nombre, valor }) =>
    valor.tipo === 'ref' ? { nombre, tipo: 'ref', lista: valor.lista } : { nombre, tipo: valor.tipo, valor: 'valor' in valor && valor.valor },
  ),
  listas: e.listas.map((l) => ({ id: l.id, elementos: l.elementos.map((x) => ({ tipo: x.tipo, valor: x.valor })) })),
  salida: [...e.salida],
});

it('contenido y matriz tienen exactamente las mismas variantes', () => {
  const contenido = capitulos.flatMap((c) => c.variantes.map((v) => `${c.id}/${v.id}`));
  expect([...contenido].sort()).toEqual([...casos, ...casos2, ...casos3].map((c) => c.nombre).sort());
  expect(contenido).toHaveLength(31);
  expect(capitulos).toHaveLength(9);
  // Las once publicadas siguen todas; un caso nuevo añade sus filas.
  expect(matriz.filter((m) => ['tipos', 'indices', 'referencias'].includes(m.capitulo))).toHaveLength(11);
});

describe.each(casos)('$nombre', (caso) => {
  const traza = generarTraza(caso.capitulo, caso.variante);
  const referencia = pasosReferencia(caso.capitulo, caso.variante);
  const capitulo = capitulos.find((c) => c.id === caso.capitulo)!;
  const variante = capitulo.variantes.find((v) => v.id === caso.variante)!;

  it('código, pasos, pausa y predeterminada', () => {
    expect(listado(caso.capitulo, caso.variante).map((l) => l.codigo)).toEqual(caso.codigo);
    expect(traza.pasos).toHaveLength(caso.pasos);
    expect(variante.prediccion.pausaTras).toBe(`L${caso.pausa}`);
    expect(capitulo.variantePredeterminada === caso.variante).toBe(caso.predeterminada);
  });

  it('estado, línea activa y métricas de cada paso coinciden con CPython', () => {
    expect(operacionEn(traza, 0)).toBeNull();
    expect(plano(estadoEn(traza, 0))).toEqual({ nombres: [], listas: [], salida: [] });
    referencia.forEach((r, i) => {
      const p = i + 1;
      const estado = estadoEn(traza, p);
      expect(operacionEn(traza, p)?.sentencia, `línea del paso ${p}`).toBe(`L${r.linea}`);
      expect(operacionEn(traza, p)?.desenlace).toBe(r.excepcion ? 'excepcion' : 'completada');
      expect(plano(estado), `estado del paso ${p}`).toEqual({
        nombres: r.nombres.map((n) =>
          n.tipo === 'list' ? { nombre: n.nombre, tipo: 'ref', lista: n.lista } : { nombre: n.nombre, tipo: n.tipo, valor: n.valor },
        ),
        listas: Object.keys(r.listas).sort().map((id) => ({ id, elementos: r.listas[id]!.elementos })),
        salida: r.salida,
      });
      expect(estado.excepcion && { ...estado.excepcion }).toEqual(
        r.excepcion && { clase: r.excepcion.clase, mensaje: r.excepcion.mensaje, sentencia: `L${r.excepcion.linea}` },
      );
      expect([estado.tuplas, estado.diccionarios, estado.marco]).toEqual([[], [], null]);
      expect(metricas(estado)).toEqual({
        nombres: r.nombres.length,
        listas: Object.keys(r.listas).length,
        impresiones: r.salida.length,
      });
    });
  });

  it('salida, excepción y estado final de la matriz', () => {
    const fin = traza.pasos.at(-1)!.estado;
    expect([...fin.salida]).toEqual(caso.salida);
    expect(fin.excepcion?.mensaje ?? null).toBe(caso.excepcion?.mensaje ?? null);
    const final = Object.fromEntries(
      fin.nombres.map(({ nombre, valor }) => [
        nombre,
        valor.tipo === 'ref' ? fin.listas.find((l) => l.id === valor.lista)!.elementos.map((e) => e.valor) : 'valor' in valor && valor.valor,
      ]),
    );
    expect(final).toEqual(caso.final);
    expect(Object.fromEntries(fin.nombres.flatMap((n) => (n.valor.tipo === 'ref' ? [[n.nombre, n.valor.lista]] : [])))).toEqual(
      caso.contenedores,
    );
  });
});

it.each([
  [3, -4, null], [3, -3, 0], [3, -2, 1], [3, -1, 2], [3, 0, 0], [3, 2, 2], [3, 3, null], [3, 6, null], [0, -1, null], [0, 0, null],
])('resolverIndice(%i, %i) = %s, sin módulo', (n, i, esperado) => {
  expect(resolverIndice(n as number, i as number)).toBe(esperado);
});
