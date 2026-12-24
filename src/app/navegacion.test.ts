// Apartado 3 de docs/diseno-1.2.md. T3: la ruta pedida gana siempre; no hay bloqueo, aviso ni conflicto.
// referencias: alias-fuera 01, copia 02, alias 03 (predeterminada), copia-fuera 04.
import { describe, expect, it } from 'vitest';
import type { AccionSesion, Sesion } from '../domain';
import { crearAlmacen, type Almacen, type Soporte } from './almacen';
import { claveDeVista, persistir, reducirVista, resolverVista, type Vista } from './navegacion';
import { construirEnlace } from './ruta';

const RUTA = '#/caso/referencias';
const estudiar = (v: string) => `${RUTA}?modo=exploracion&v=${v}`;

function caso(vista: Vista) {
  if (vista.tipo !== 'caso') throw new Error(`Se esperaba un caso y es «${vista.tipo}»`);
  return vista.sesion;
}

/** Como App: resuelve, guarda y anota la dirección que queda en la barra. */
function pestana(almacen: Almacen) {
  const aplicar = (vista: Vista) => {
    const sesion = caso(vista);
    persistir(sesion, almacen);
    return { sesion, hash: construirEnlace(sesion) };
  };
  return {
    abrir: (hash: string) => aplicar(resolverVista(hash, almacen)),
    hacer: (e: { sesion: Sesion }, ...acciones: AccionSesion[]) =>
      aplicar(
        acciones.reduce<Vista>(
          (v, accion) => reducirVista(v, { tipo: 'sesion', accion }),
          { tipo: 'caso', sesion: e.sesion },
        ),
      ),
  };
}
const resuelta: AccionSesion[] = [{ tipo: 'elegir', opcion: 'o2' }, { tipo: 'comprobar' }, { tipo: 'avanzar' }];
const limpia = { resolucion: 'pendiente', opcionElegida: null, pistas: 0, origen: null };

describe('recarga', () => {
  it.each(['exploracion', 'evaluacion'])('%s: continúa el mismo ejercicio con la dirección completa', (modo) => {
    const tab = pestana(crearAlmacen(null));
    const fin = tab.hacer(tab.abrir(`${RUTA}?modo=${modo}&v=02`), { tipo: 'pedir-pista' }, ...resuelta);
    expect(tab.abrir(fin.hash).sesion).toEqual(fin.sesion);
  });

  it('evaluación: conserva el origen', () => {
    const tab = pestana(crearAlmacen(null));
    const eva = tab.hacer(tab.abrir(estudiar('02')), ...resuelta, { tipo: 'modo', id: 'evaluacion' });
    const recargada = tab.abrir(eva.hash);
    expect(recargada.sesion.origen).toMatchObject({ varianteId: 'copia', cursor: 3, resolucion: 'comprobada' });
    expect(tab.hacer(recargada, { tipo: 'volver-a-estudiar' }).sesion).toMatchObject({ varianteId: 'copia', cursor: 3 });
  });

  it.each([
    ['sin versión (tarjeta del índice)', RUTA, 'alias'],
    ['otra versión', estudiar('01'), 'alias-fuera'],
    ['otro modo', `${RUTA}?modo=evaluacion&v=03`, 'alias'],
    ['Presentación', `${RUTA}?modo=presentacion&v=03`, 'alias'],
  ])('%s empieza de nuevo lo pedido', (_, hash, varianteId) => {
    const tab = pestana(crearAlmacen(null));
    tab.hacer(tab.abrir(estudiar('03')), ...resuelta);
    expect(tab.abrir(hash).sesion).toMatchObject({ ...limpia, varianteId });
  });

  it('C14: tras abrir otra versión, la primera empieza limpia', () => {
    const tab = pestana(crearAlmacen(null));
    tab.hacer(tab.abrir(estudiar('03')), ...resuelta);
    tab.abrir(estudiar('01'));
    expect(tab.abrir(estudiar('03')).sesion).toMatchObject({ ...limpia, cursor: 0 });
  });

  it('cada capítulo guarda lo suyo', () => {
    const tab = pestana(crearAlmacen(null));
    const fin = tab.hacer(tab.abrir(estudiar('03')), ...resuelta);
    tab.abrir('#/caso/tipos?v=01');
    expect(tab.abrir(fin.hash).sesion).toEqual(fin.sesion);
  });

  it('Presentación borra la entrada', () => {
    const almacen = crearAlmacen(null);
    const tab = pestana(almacen);
    tab.hacer(tab.abrir(estudiar('03')), { tipo: 'modo', id: 'presentacion' });
    expect(almacen.leer('referencias')).toBeUndefined();
  });

  it('una ruta no válida muestra el error y no toca lo guardado', () => {
    const almacen = crearAlmacen(null);
    const tab = pestana(almacen);
    tab.hacer(tab.abrir(estudiar('03')), ...resuelta);
    const antes = almacen.leer('referencias');
    expect(resolverVista(`${RUTA}?v=2`, almacen).tipo).toBe('error');
    expect(almacen.leer('referencias')).toEqual(antes);
  });

  it('con setItem fallando, el estado dura mientras no se recargue', () => {
    const roto: Soporte = {
      getItem: () => null, setItem: () => { throw new Error('cuota'); }, removeItem: () => {},
    };
    const tab = pestana(crearAlmacen(roto));
    const fin = tab.hacer(tab.abrir(estudiar('03')), ...resuelta);
    expect(tab.abrir(fin.hash).sesion).toEqual(fin.sesion);
  });
});

describe('vista', () => {
  const nada = crearAlmacen(null);

  it('una acción sin efecto devuelve la misma vista', () => {
    const vista = resolverVista(RUTA, nada);
    expect(reducirVista(vista, { tipo: 'sesion', accion: { tipo: 'retroceder' } })).toBe(vista);
  });

  it('la clave no cambia con la variante ni el modo, y sí con el capítulo y el tipo de vista', () => {
    const clave = (hash: string) => claveDeVista(resolverVista(hash, nada));
    expect(clave('#/caso/tipos?variante=entero&modo=evaluacion')).toBe(clave('#/caso/tipos'));
    expect(new Set(['#/', '#/caso/tipos', '#/caso/indices', '#/caso/tipos?modo=x'].map(clave)).size).toBe(4);
  });

  it.each(['#/caso/tipos', '#/caso/indices', RUTA])('cambiar a %s parte en pausa y en el paso 0', (hash) => {
    const previa = reducirVista(resolverVista('#/caso/tipos', nada), { tipo: 'sesion', accion: { tipo: 'reproducir' } });
    const nueva = reducirVista(previa, { tipo: 'ir', vista: resolverVista(hash, nada) });
    expect(caso(nueva)).toMatchObject({ reproduciendo: false, cursor: 0 });
  });
});
