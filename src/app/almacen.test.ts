import { describe, expect, it } from 'vitest';
import { CLAVE, crearAlmacen, interpretar, type Soporte } from './almacen';

const enMemoria = (inicial?: string, datos = new Map<string, string>()): Soporte => {
  if (inicial !== undefined) datos.set(CLAVE, inicial);
  return { getItem: (k) => datos.get(k) ?? null, setItem: (k, v) => void datos.set(k, v), removeItem: (k) => void datos.delete(k) };
};
const roto: Soporte = {
  getItem: () => { throw new Error('denegado'); },
  setItem: () => { throw new Error('lleno'); },
  removeItem: () => { throw new Error('denegado'); },
};
// T3: el almacén guarda el estado de estudio, no el bloqueo.
const entrada = {
  varianteId: 'copia', modo: 'exploracion', cursor: 2, resolucion: 'pendiente', opcion: 'o2', pistas: 1, origen: null,
} as const;
const origen = { varianteId: 'alias', cursor: 4, resolucion: 'vista', opcionElegida: null, pistas: 0 } as const;
const leida = (cambios: object) => interpretar(JSON.stringify({ referencias: { ...entrada, ...cambios } })).get('referencias');

describe('interpretar', () => {
  it.each(['', '{', 'null', '7', '"x"', '[]', '{"__proto__":{"modo":"exploracion"}}', '{"referencias":null}'])(
    'ignora %j', (texto) => {
      expect(interpretar(texto).size).toBe(0);
    });

  it.each([
    { varianteId: 'nada' }, { varianteId: 'ultimo' }, { modo: 'presentacion' }, { modo: 'otro' },
    { cursor: -1 }, { cursor: 1.5 }, { cursor: '2' }, { cursor: 3 }, // pendiente no pasa de p*
    { resolucion: 'comprobada', cursor: 5 },
    { resolucion: 'otra' }, { opcion: '__proto__' }, { opcion: 7 },
    { resolucion: 'comprobada', opcion: null }, { resolucion: 'vista' }, // C5
    { pistas: -1 }, { pistas: 4 }, { pistas: undefined },
  ])('descarta la entrada con %j', (cambios) => {
    expect(leida(cambios)).toBeUndefined();
  });

  it('conserva entradas válidas, también resueltas y en evaluación con origen', () => {
    expect(leida({})).toEqual(entrada);
    const resuelta = { modo: 'evaluacion', resolucion: 'comprobada', cursor: 4, origen };
    expect(leida(resuelta)).toEqual({ ...entrada, ...resuelta });
  });

  it.each([
    { varianteId: 'nada' }, { cursor: 9 }, { resolucion: 'comprobada' }, { resolucion: 'pendiente' }, { pistas: 9 },
  ])('C5: un origen con %j se descarta solo él', (cambios) => {
    expect(leida({ modo: 'evaluacion', origen: { ...origen, ...cambios } })).toEqual({ ...entrada, modo: 'evaluacion' });
  });

  it('el origen solo existe en evaluación', () => {
    expect(leida({ origen })?.origen).toBeNull();
  });
});

describe('crearAlmacen', () => {
  it('borra la clave de DSP-1.1 sin leerla', () => {
    const datos = new Map([['dspl:evaluacion', '{"referencias":{"varianteId":"copia","estado":"bloqueada"}}']]);
    expect(crearAlmacen(enMemoria(undefined, datos)).leer('referencias')).toBeUndefined();
    expect(datos.size).toBe(0);
  });

  it('guarda, lee y borra por capítulo', () => {
    const soporte = enMemoria();
    crearAlmacen(soporte).guardar('referencias', entrada);
    const otro = crearAlmacen(soporte);
    expect(otro.leer('referencias')).toEqual(entrada);
    expect(otro.leer('tipos')).toBeUndefined();
    otro.borrar('referencias');
    expect(crearAlmacen(soporte).leer('referencias')).toBeUndefined();
  });

  it('sustituye datos corruptos al guardar', () => {
    const almacen = crearAlmacen(enMemoria('{roto'));
    expect(almacen.leer('referencias')).toBeUndefined();
    almacen.guardar('referencias', entrada);
    expect(almacen.leer('referencias')).toEqual(entrada);
  });

  it.each([['sin soporte', null], ['con soporte que falla', roto]])('%s conserva el estado en memoria', (_, soporte) => {
    const almacen = crearAlmacen(soporte);
    almacen.guardar('referencias', entrada);
    expect(almacen.leer('referencias')).toEqual(entrada);
    almacen.borrar('referencias');
    expect(almacen.leer('referencias')).toBeUndefined();
  });
});

describe('soporte que lee pero no escribe (R2-7)', () => {
  const soloLectura = (inicial?: string): Soporte => ({
    getItem: () => inicial ?? null,
    setItem: () => { throw new Error('cuota'); },
    removeItem: () => {},
  });

  it('conserva el estado en memoria', () => {
    const almacen = crearAlmacen(soloLectura());
    almacen.guardar('referencias', entrada);
    expect(almacen.leer('referencias')).toEqual(entrada);
  });

  it('la memoria prevalece sobre lo que quedó escrito', () => {
    const almacen = crearAlmacen(soloLectura(JSON.stringify({ referencias: entrada })));
    almacen.guardar('referencias', { ...entrada, cursor: 1 });
    expect(almacen.leer('referencias')?.cursor).toBe(1);
    almacen.borrar('referencias');
    expect(almacen.leer('referencias')).toBeUndefined();
  });

  it('vuelve a leer del soporte cuando la escritura se recupera', () => {
    let falla = true;
    const base = enMemoria();
    const soporte: Soporte = {
      ...base,
      setItem: (k, v) => { if (falla) throw new Error('cuota'); base.setItem(k, v); },
    };
    const almacen = crearAlmacen(soporte);
    almacen.guardar('referencias', entrada);
    falla = false;
    almacen.guardar('tipos', { ...entrada, varianteId: 'texto', cursor: 1, opcion: null, pistas: 0 });
    expect(crearAlmacen(soporte).leer('referencias')).toEqual(entrada);
  });
});
