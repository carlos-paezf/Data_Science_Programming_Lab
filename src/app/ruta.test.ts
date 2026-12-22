import { describe, expect, it } from 'vitest';
import { capitulos } from '../content';
import { analizarRuta, construirEnlace, nombraVariante } from './ruta';

describe('analizarRuta', () => {
  it.each(['', '#', '#/'])('%j es el índice', (hash) => {
    expect(analizarRuta(hash)).toEqual({ tipo: 'indice' });
  });

  it('usa los valores predeterminados', () => {
    expect(analizarRuta('#/caso/indices')).toEqual({
      tipo: 'caso', capituloId: 'indices', varianteId: 'ultimo', modo: 'presentacion',
    });
  });

  it('acepta el enlace directo del encargo', () => {
    expect(analizarRuta('#/caso/referencias?variante=copia&modo=presentacion')).toEqual({
      tipo: 'caso', capituloId: 'referencias', varianteId: 'copia', modo: 'presentacion',
    });
  });

  it('acepta todas las variantes de todos los capítulos', () => {
    for (const c of capitulos) {
      for (const v of c.variantes) {
        expect(analizarRuta(`#/caso/${c.id}?variante=${v.id}`).tipo).toBe('caso');
      }
    }
  });

  it.each([
    ['#/caso/listas', 'capítulo'],
    ['#/caso/__proto__', 'capítulo'],
    ['#/caso/constructor', 'capítulo'],
    ['#/caso/%E0%A4%A', 'capítulo'],
    ['#/caso/', 'página'],
    ['#/otra', 'página'],
  ])('%s: error sin capítulo', (hash, palabra) => {
    const ruta = analizarRuta(hash);
    expect(ruta).toEqual({ tipo: 'error', mensaje: expect.stringContaining(palabra) });
  });

  it.each([
    ['variante=nada', 'variante'],
    ['variante=', 'variante'],
    ['variante=__proto__', 'variante'],
    ['variante=ultimo', 'variante'], // de otro capítulo
    ['modo=nada', 'modo'],
    ['modo=toString', 'modo'],
    ['variante=copia&variante=alias', 'variante'],
    ['modo=evaluacion&modo=presentacion', 'modo'],
    ['variante=%', 'codificación'],
    ['%zz=1', 'codificación'],
  ])('?%s: error que nombra el parámetro', (consulta, palabra) => {
    expect(analizarRuta(`#/caso/referencias?${consulta}`)).toEqual({
      tipo: 'error', capituloId: 'referencias', mensaje: expect.stringContaining(palabra),
    });
  });

  it('ignora parámetros desconocidos, también __proto__', () => {
    expect(analizarRuta('#/caso/tipos?__proto__=x&otro=1').tipo).toBe('caso');
  });
});

describe('construirEnlace', () => {
  it('incluye variante y modo fuera de evaluación', () => {
    const enlace = construirEnlace({ capituloId: 'referencias', varianteId: 'copia', modo: 'exploracion' });
    expect(enlace).toBe('#/caso/referencias?variante=copia&modo=exploracion');
    expect(nombraVariante(enlace)).toBe(true);
  });

  it('en evaluación omite la variante', () => {
    const enlace = construirEnlace({ capituloId: 'referencias', varianteId: 'copia', modo: 'evaluacion' });
    expect(enlace).toBe('#/caso/referencias?modo=evaluacion');
    expect(nombraVariante(enlace)).toBe(false);
  });
});
