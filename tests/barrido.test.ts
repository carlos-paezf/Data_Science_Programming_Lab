// R17.3: el barrido de mezclas solo pasa por el navegador a petición. Aquí se comprueba siempre que sigue en pie:
// el validador admite cada mezcla y lo que la mezcla declara es lo que hace CPython.
import { describe, expect, it } from 'vitest';
import { AL_MAXIMO, mezclas } from '../e2e/banco/barrido';
import { capitulos } from '../e2e/banco/capitulos';
import { cpython } from '../e2e/casos-banco';
import { LIMITES, LIMITES_TEXTO, textosLibres, validarCapitulo } from '../src/domain';
import { codigo } from '../src/content/codigo';
import { aplanar, FORMAS, formaDe } from '../src/domain/programa';

const barrido = mezclas(capitulos);
const variantes = barrido.flatMap((c) => c.variantes.map((v) => ({ nombre: `${c.id}/${v.id}`, v })));

describe('barrido de mezclas (R17.3)', () => {
  // El tope es de coste: 25 casos con siete formas y dos más por cada una de las tres de DSP-3.
  it('cubre cada forma y no pasa de 31 casos', () => {
    expect(new Set(variantes.map(({ v }) => formaDe(v.instrucciones).id))).toEqual(new Set(FORMAS.map((f) => f.id)));
    expect(new Set(barrido.map((c) => c.id)).size).toBe(barrido.length);
    expect(barrido.length).toBeLessThanOrEqual(31);
  });

  it('una mezcla de cada forma lleva un texto libre al máximo exacto, y en lectura la lista llega al suyo', () => {
    const largas = barrido.filter((c) => AL_MAXIMO[c.id]);
    expect(largas.map((c) => formaDe(c.variantes[0]!.instrucciones).id).sort()).toEqual(FORMAS.map((f) => f.id).sort());
    for (const c of largas) {
      const maximo = LIMITES_TEXTO[formaDe(c.variantes[0]!.instrucciones).id][AL_MAXIMO[c.id]!];
      for (const [campo, texto, donde] of textosLibres(c)) if (campo === AL_MAXIMO[c.id]) expect([...texto].length, `${donde}: ${campo}`).toBe(maximo);
    }
    const sumas = variantes.flatMap(({ v }) => (formaDe(v.instrucciones).id === 'lectura' ? aplanar(v.instrucciones).flatMap(({ instruccion: i }) => (i.op === 'asignar-lista' ? [i.elementos.join('').length] : [])) : []));
    expect(Math.max(...sumas)).toBe(LIMITES.listaDeTextos);
  });

  it.each(barrido)('el validador admite $id', (c) => {
    expect(() => validarCapitulo(c)).not.toThrow();
  });

  it('la salida y la excepción que declara cada mezcla son las de CPython', { timeout: 30_000 }, () => {
    const reales = cpython(variantes.map(({ v }) => aplanar(v.instrucciones).map((l) => '    '.repeat(l.nivel) + codigo(l.instruccion))));
    for (const [n, { nombre, v }] of variantes.entries()) {
      const { salida, excepcion } = reales[n]!;
      expect(v.prediccion.esperado.excepcion, nombre).toBe(excepcion?.clase ?? null);
      expect(v.prediccion.esperado.salida, nombre).toBe(salida.join('\n') || null);
      expect(v.prediccion.opciones.filter((o) => o.correcta), nombre).toHaveLength(1);
    }
  });
});
