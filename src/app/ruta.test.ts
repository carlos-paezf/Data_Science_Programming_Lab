import { describe, expect, it } from 'vitest';
import { capitulos } from '../content';
import { analizarRuta, construirEnlace } from './ruta';

describe('analizarRuta', () => {
  it.each(['', '#', '#/'])('%j es el índice', (hash) => {
    expect(analizarRuta(hash)).toEqual({ tipo: 'indice' });
  });

  // T1: sin `modo` se entra a Estudiar.
  it('usa los valores predeterminados', () => {
    expect(analizarRuta('#/caso/indices')).toEqual({
      tipo: 'caso', capituloId: 'indices', varianteId: 'ultimo', modo: 'exploracion', versionExplicita: false,
    });
  });

  it('acepta el enlace directo del encargo', () => {
    expect(analizarRuta('#/caso/referencias?variante=copia&modo=presentacion')).toEqual({
      tipo: 'caso', capituloId: 'referencias', varianteId: 'copia', modo: 'presentacion', versionExplicita: true,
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
    ['v=2', '«v»'], // «2» no equivale a «02»
    ['v=99', '«v»'],
    ['v=', '«v»'],
    ['v=copia', '«v»'],
    ['modo=evaluacion&v=01&v=01', 'repetido'],
    ['modo=evaluacion&v=01&v=02', 'repetido'],
    ['v=02&variante=copia', 'juntos'],
    ['modo=evaluacion&variante=copia&v=02', 'juntos'],
  ])('?%s: error que nombra el parámetro', (consulta, palabra) => {
    expect(analizarRuta(`#/caso/referencias?${consulta}`)).toEqual({
      tipo: 'error', capituloId: 'referencias', mensaje: expect.stringContaining(palabra),
    });
  });

  it.each([
    'modo=evaluacion&amp;v=02',
    'modo=evaluacion&V=02',
    'modo=evaluacion&version=02',
    '__proto__=zz9',
    'zz9',
  ])('?%s: un parámetro desconocido es un error que no repite lo recibido', (consulta) => {
    const ruta = analizarRuta(`#/caso/referencias?${consulta}`);
    expect(ruta).toEqual({
      tipo: 'error', capituloId: 'referencias',
      mensaje: 'La dirección contiene un parámetro desconocido. Vuelve a copiar el enlace.',
    });
  });
});

describe('parámetros de seguimiento', () => {
  it.each(['utm_source=x&utm_medium=y', 'fbclid=abc', 'gclid=abc'])('ignora %s y el enlace queda sin ellos', (extra) => {
    const ruta = analizarRuta(`#/caso/referencias?modo=evaluacion&v=02&${extra}`);
    if (ruta.tipo !== 'caso') throw new Error(ruta.tipo);
    expect(construirEnlace(ruta)).toBe('#/caso/referencias?modo=evaluacion&v=02');
  });

  it.each(['utm=x', 'UTM_source=x', 'fbclid2=x', 'xgclid=x'])('%s sigue siendo un error', (extra) => {
    expect(analizarRuta(`#/caso/referencias?v=02&${extra}`).tipo).toBe('error');
  });
});

describe('versión en la dirección', () => {
  it.each(['presentacion', 'exploracion', 'evaluacion'])('`v` se admite en modo %s', (modo) => {
    expect(analizarRuta(`#/caso/referencias?modo=${modo}&v=02`)).toEqual({
      tipo: 'caso', capituloId: 'referencias', varianteId: 'copia', modo, versionExplicita: true,
    });
  });

  it('un enlace de evaluación antiguo con `variante` se normaliza a `v`', () => {
    const ruta = analizarRuta('#/caso/referencias?variante=copia&modo=evaluacion');
    if (ruta.tipo !== 'caso') throw new Error(ruta.tipo);
    expect(ruta.versionExplicita).toBe(true);
    expect(construirEnlace(ruta)).toBe('#/caso/referencias?modo=evaluacion&v=02');
  });
});

describe('construirEnlace', () => {
  it.each(['presentacion', 'exploracion', 'evaluacion'] as const)(
    'en modo %s nombra la versión, nunca la variante, y vuelve a la misma', (modo) => {
      for (const c of capitulos) {
        for (const v of c.variantes) {
          const enlace = construirEnlace({ capituloId: c.id, varianteId: v.id, modo });
          expect(enlace).toBe(`#/caso/${c.id}?modo=${modo}&v=${v.version}`);
          expect(analizarRuta(enlace)).toMatchObject({ varianteId: v.id, modo });
        }
      }
    });

  it.each(['presentacion', 'exploracion'])('normaliza un enlace antiguo con `variante` en modo %s', (modo) => {
    const ruta = analizarRuta(`#/caso/indices?variante=fuera&modo=${modo}`);
    if (ruta.tipo !== 'caso') throw new Error(ruta.tipo);
    expect(construirEnlace(ruta)).toBe(`#/caso/indices?modo=${modo}&v=03`);
  });
});
