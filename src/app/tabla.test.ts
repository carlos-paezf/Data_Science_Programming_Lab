// Apartado 3 de docs/diseno-1.1.md: una prueba por fila de la tabla de `resolverVista`.
// referencias: alias-fuera 01, copia 02, alias 03 (predeterminada), copia-fuera 04.
import { describe, expect, it } from 'vitest';
import { crearAlmacen, type Almacen, type Guardado, type Soporte } from './almacen';
import {
  AVISO_BLOQUEO, estadoHistorial, persistir, reducirVista, resolverVista, type Vista,
} from './navegacion';
import { construirEnlace } from './ruta';

const RUTA = '#/caso/referencias';
const eva = (v: string) => `${RUTA}?modo=evaluacion&v=${v}`;
const bloqueada: Guardado = { varianteId: 'copia', estado: 'bloqueada', opcion: 'o2' };
const revelada: Guardado = { ...bloqueada, estado: 'revelada' };
const con = (guardado?: Guardado) => ({ leer: () => guardado });

function caso(vista: Vista) {
  if (vista.tipo !== 'caso') throw new Error(`Se esperaba un caso y es «${vista.tipo}»`);
  return vista;
}
const abrir = (hash: string, guardado?: Guardado, historial?: unknown) =>
  caso(resolverVista(hash, con(guardado), historial));

const copiaBloqueada = { varianteId: 'copia', evaluacion: 'bloqueada', opcionElegida: 'o2', cursor: 2 };

describe('tabla de resolverVista', () => {
  it.each([eva('02'), `${RUTA}?variante=copia&modo=evaluacion`])('nada + evaluación con versión (%s)', (hash) => {
    const vista = abrir(hash);
    expect(vista.sesion).toMatchObject({ varianteId: 'copia', evaluacion: 'bloqueada', opcionElegida: null, cursor: 2 });
    expect(vista).toMatchObject({ aviso: null, conflicto: null });
  });

  it('nada + evaluación sin versión: predeterminada, bloqueada', () => {
    expect(abrir(`${RUTA}?modo=evaluacion`).sesion).toMatchObject({ varianteId: 'alias', evaluacion: 'bloqueada' });
  });

  it.each([eva('02'), `${RUTA}?variante=copia&modo=evaluacion`])('bloqueada X + evaluación de X (%s): sin aviso', (hash) => {
    const vista = abrir(hash, bloqueada);
    expect(vista.sesion).toMatchObject(copiaBloqueada);
    expect(vista).toMatchObject({ aviso: null, conflicto: null });
  });

  it.each([
    RUTA,
    `${RUTA}?modo=evaluacion`,
    `${RUTA}?modo=exploracion`,
    `${RUTA}?v=02`,
    `${RUTA}?variante=copia&modo=presentacion`,
    `${RUTA}?modo=nada`,
    `${RUTA}?v=2`,
    eva('99'),
    `${eva('03')}&v=03`,
    `${eva('03')}&variante=alias`,
    `${RUTA}?variante=%`,
  ])('bloqueada X + sin versión, otro modo de X o no válida (%s): aviso', (hash) => {
    const vista = abrir(hash, bloqueada);
    expect(vista.sesion).toMatchObject(copiaBloqueada);
    expect(vista).toMatchObject({ aviso: AVISO_BLOQUEO, conflicto: null });
  });

  it.each([
    eva('03'),
    `${RUTA}?v=03`,
    `${RUTA}?v=03&modo=exploracion`,
    `${RUTA}?variante=alias&modo=presentacion`,
    `${RUTA}?variante=alias&modo=evaluacion`,
  ])('bloqueada X + versión explícita Y (%s): conflicto con enlace a la evaluación de Y', (hash) => {
    const vista = abrir(hash, bloqueada);
    expect(vista.sesion).toMatchObject(copiaBloqueada);
    expect(vista.aviso).toBe(AVISO_BLOQUEO);
    expect(vista.conflicto).toEqual({ version: '03', enlace: eva('03') });
    expect(construirEnlace(vista.sesion)).toBe(eva('02'));
  });

  it.each([eva('02'), `${RUTA}?variante=copia&modo=evaluacion`])('revelada X + evaluación de X (%s)', (hash) => {
    expect(abrir(hash, revelada).sesion).toMatchObject({ varianteId: 'copia', evaluacion: 'revelada', opcionElegida: 'o2' });
  });

  it('revelada X + evaluación sin versión, siendo X la predeterminada', () => {
    const guardado: Guardado = { varianteId: 'alias', estado: 'revelada', opcion: null };
    expect(abrir(`${RUTA}?modo=evaluacion`, guardado).sesion).toMatchObject({ varianteId: 'alias', evaluacion: 'revelada' });
  });

  it.each([
    [eva('01'), 'alias-fuera'],
    [`${RUTA}?variante=alias&modo=evaluacion`, 'alias'],
    [`${RUTA}?modo=evaluacion`, 'alias'], // sin versión y X no es la predeterminada
  ])('revelada X + evaluación de otra versión (%s): la pedida, bloqueada', (hash, varianteId) => {
    const vista = abrir(hash, revelada);
    expect(vista.sesion).toMatchObject({ varianteId, evaluacion: 'bloqueada', opcionElegida: null });
    expect(vista).toMatchObject({ aviso: null, conflicto: null });
  });

  it.each([RUTA, `${RUTA}?v=02`, `${RUTA}?variante=copia&modo=exploracion`])(
    'revelada X + otro modo (%s): ese modo, y se olvida', (hash) => {
      const almacen = crearAlmacen(null);
      almacen.guardar('referencias', revelada);
      const vista = caso(resolverVista(hash, almacen));
      expect(vista.sesion.evaluacion).toBeNull();
      persistir(vista.sesion, almacen);
      expect(almacen.leer('referencias')).toBeUndefined();
    });

  it('revelada X + ruta no válida: error, y se conserva lo guardado', () => {
    expect(resolverVista(eva('2'), con(revelada)).tipo).toBe('error');
  });

  it('el bloqueo gana a un parámetro desconocido', () => {
    const vista = abrir(`${eva('03')}&version=04`, bloqueada);
    expect(vista.sesion).toMatchObject(copiaBloqueada);
    expect(vista).toMatchObject({ aviso: AVISO_BLOQUEO, conflicto: null });
  });

  it('el almacén sigue siendo por capítulo', () => {
    const almacen = crearAlmacen(null);
    almacen.guardar('referencias', bloqueada);
    expect(caso(resolverVista('#/caso/tipos?v=02', almacen))).toMatchObject({ conflicto: null, aviso: null });
  });
});

/** Como App: resuelve, guarda y reescribe la entrada actual del historial. */
function pestana(almacen: Almacen) {
  const aplicar = (vista: Vista, previo: unknown) => {
    const { sesion } = caso(vista);
    persistir(sesion, almacen);
    // `history.state` se serializa al guardarlo.
    return { vista: caso(vista), hash: construirEnlace(sesion), estado: structuredClone(estadoHistorial(previo, vista)) };
  };
  return {
    cargar: (hash: string, previo: unknown = null) => aplicar(resolverVista(hash, almacen, previo), previo),
    actuar: (e: ReturnType<typeof aplicar>, accion: Parameters<typeof reducirVista>[1]) =>
      aplicar(reducirVista(e.vista, accion), e.estado),
  };
}
const revelar = { tipo: 'sesion', accion: { tipo: 'revelar' } } as const;

describe('recarga e historial', () => {
  it('el conflicto sobrevive a la recarga, sin ir en la URL', () => {
    const almacen = crearAlmacen(null);
    almacen.guardar('referencias', bloqueada);
    const tab = pestana(almacen);
    const a = tab.cargar(eva('03'));
    expect(a.hash).toBe(eva('02'));
    const b = tab.cargar(a.hash, a.estado);
    expect(b.vista.conflicto).toEqual({ version: '03', enlace: eva('03') });
    expect(tab.cargar(b.hash, b.estado).vista.conflicto).not.toBeNull();
  });

  it.each([
    ['revelar', { varianteId: 'copia' }, revelar],
    ['cambiar de versión', { varianteId: 'alias-fuera' }, { tipo: 'sesion', accion: { tipo: 'variante', id: 'alias-fuera' } }],
  ] as const)('el conflicto se limpia al %s, también del historial', (_, esperado, accion) => {
    const almacen = crearAlmacen(null);
    almacen.guardar('referencias', bloqueada);
    const tab = pestana(almacen);
    const b = tab.actuar(tab.cargar(eva('03')), accion);
    expect(b.vista.sesion).toMatchObject(esperado);
    expect(b.vista.conflicto).toBeNull();
    expect(b.estado).toBeNull();
    expect(tab.cargar(b.hash, b.estado).vista.conflicto).toBeNull();
  });

  it('elegir una opción no quita el conflicto', () => {
    const almacen = crearAlmacen(null);
    almacen.guardar('referencias', bloqueada);
    const tab = pestana(almacen);
    const b = tab.actuar(tab.cargar(eva('03')), { tipo: 'sesion', accion: { tipo: 'elegir', opcion: 'o1' } });
    expect(b.vista.conflicto?.version).toBe('03');
  });

  it('una entrada anotada no produce conflicto si ya coincide o no corresponde', () => {
    const anotado = (capituloId: string, version: unknown) => ({ dsplConflicto: { capituloId, version } });
    for (const estado of [anotado('referencias', '02'), anotado('tipos', '03'), anotado('referencias', '99'), 7, 'x']) {
      expect(abrir(eva('02'), bloqueada, estado).conflicto).toBeNull();
    }
    expect(abrir(eva('02'), revelada, anotado('referencias', '03')).sesion.evaluacion).toBe('revelada');
  });

  it('conserva el resto de history.state', () => {
    expect(estadoHistorial({ otro: 1, dsplConflicto: {} }, abrir(eva('02'), bloqueada))).toEqual({ otro: 1 });
  });

  it('atrás y adelante entre evaluaciones con distinta versión, ya reveladas', () => {
    const tab = pestana(crearAlmacen(null));
    const uno = tab.actuar(tab.cargar(eva('01')), revelar);
    const dos = tab.cargar(eva('03'));
    expect(dos.vista.sesion).toMatchObject({ varianteId: 'alias', evaluacion: 'bloqueada' });
    // Atrás con la 03 bloqueada: se mantiene y se anota que se pidió la 01.
    const atras = tab.cargar(uno.hash, uno.estado);
    expect(atras.vista.sesion.varianteId).toBe('alias');
    expect(atras.vista.conflicto?.version).toBe('01');
    // Tras revelar la 03, volver a la 01 la pide de nuevo, bloqueada.
    const resuelta = tab.actuar(atras, revelar);
    expect(tab.cargar(uno.hash, uno.estado).vista.sesion).toMatchObject({ varianteId: 'alias-fuera', evaluacion: 'bloqueada' });
    expect(resuelta.hash).toBe(eva('03'));
  });

  it('con setItem fallando, el bloqueo y el conflicto se mantienen', () => {
    const roto: Soporte = { getItem: () => null, setItem: () => { throw new Error('cuota'); } };
    const tab = pestana(crearAlmacen(roto));
    tab.cargar(eva('02'));
    const b = tab.cargar(RUTA + '?variante=alias&modo=presentacion');
    expect(b.vista.sesion).toMatchObject({ varianteId: 'copia', evaluacion: 'bloqueada' });
    expect(b.vista.conflicto?.version).toBe('03');
  });
});
