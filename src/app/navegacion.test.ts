import { describe, expect, it } from 'vitest';
import type { Guardado } from './almacen';
import { AVISO_BLOQUEO, claveDeVista, reducirVista, resolverVista, type Vista } from './navegacion';

const con = (guardado?: Guardado) => ({ leer: (id: string) => (id === 'referencias' ? guardado : undefined) });
const bloqueado: Guardado = { varianteId: 'copia', estado: 'bloqueada', opcion: 'o2' };
const revelado: Guardado = { ...bloqueado, estado: 'revelada' };

function caso(vista: Vista) {
  if (vista.tipo !== 'caso') throw new Error(`Se esperaba un caso y es «${vista.tipo}»`);
  return vista;
}

describe('bloqueo guardado', () => {
  it.each([
    '#/caso/referencias',
    '#/caso/referencias?variante=alias&modo=presentacion',
    '#/caso/referencias?variante=alias-fuera&modo=evaluacion',
    '#/caso/referencias?modo=exploracion',
    '#/caso/referencias?modo=nada',
    '#/caso/referencias?variante=%',
  ])('gana a %s', (hash) => {
    const { sesion, aviso } = caso(resolverVista(hash, con(bloqueado)));
    expect(sesion).toMatchObject({
      varianteId: 'copia', modo: 'evaluacion', evaluacion: 'bloqueada', opcionElegida: 'o2', cursor: 2,
    });
    expect(aviso).toBe(AVISO_BLOQUEO);
  });

  it('no afecta a otro capítulo ni al índice', () => {
    expect(caso(resolverVista('#/caso/tipos', con(bloqueado))).sesion.evaluacion).toBeNull();
    expect(resolverVista('#/', con(bloqueado)).tipo).toBe('indice');
  });

  it('el aviso desaparece al revelar', () => {
    const inicial = resolverVista('#/caso/referencias', con(bloqueado));
    const revelada = caso(reducirVista(inicial, { tipo: 'sesion', accion: { tipo: 'revelar' } }));
    expect(revelada.sesion.evaluacion).toBe('revelada');
    expect(revelada.aviso).toBeNull();
  });
});

describe('evaluación revelada', () => {
  it.each(['#/caso/referencias?modo=evaluacion&v=02', '#/caso/referencias?variante=copia&modo=evaluacion'])(
    'se restaura con %s', (hash) => {
      expect(caso(resolverVista(hash, con(revelado))).sesion).toMatchObject({
        varianteId: 'copia', evaluacion: 'revelada', opcionElegida: 'o2',
      });
    });

  it('otra variante en evaluación crea una predicción bloqueada', () => {
    const { sesion } = caso(resolverVista('#/caso/referencias?variante=alias&modo=evaluacion', con(revelado)));
    expect(sesion).toMatchObject({ varianteId: 'alias', evaluacion: 'bloqueada', opcionElegida: null });
  });

  it('otro modo abre el caso sin evaluación', () => {
    const { sesion } = caso(resolverVista('#/caso/referencias', con(revelado)));
    expect(sesion).toMatchObject({ varianteId: 'alias', modo: 'presentacion', evaluacion: null });
  });
});

describe('sin nada guardado', () => {
  it('una ruta de evaluación empieza bloqueada en el punto de predicción', () => {
    const { sesion, aviso } = caso(resolverVista('#/caso/referencias?modo=evaluacion', con()));
    expect(sesion).toMatchObject({ varianteId: 'alias', evaluacion: 'bloqueada', cursor: 2 });
    expect(aviso).toBeNull();
  });

  it('una ruta no válida muestra el error', () => {
    expect(resolverVista('#/caso/referencias?modo=nada', con()).tipo).toBe('error');
  });
});

describe('claveDeVista', () => {
  it('no cambia con la variante ni el modo, y sí con el capítulo y el tipo de vista', () => {
    const clave = (hash: string) => claveDeVista(resolverVista(hash, con()));
    expect(clave('#/caso/tipos?variante=entero&modo=exploracion')).toBe(clave('#/caso/tipos'));
    expect(new Set(['#/', '#/caso/tipos', '#/caso/indices', '#/caso/tipos?modo=x'].map(clave)).size).toBe(4);
  });
});

describe('cambio de capítulo', () => {
  it.each(['#/caso/tipos', '#/caso/indices', '#/caso/referencias'])('%s parte en pausa y en el paso 0', (hash) => {
    const previa = reducirVista(resolverVista('#/caso/tipos', con()), { tipo: 'sesion', accion: { tipo: 'reproducir' } });
    const nueva = reducirVista(previa, { tipo: 'ir', vista: resolverVista(hash, con()) });
    expect(caso(nueva).sesion).toMatchObject({ reproduciendo: false, cursor: 0 });
  });
});
