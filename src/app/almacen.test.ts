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
const entrada = { cursor: 2, resolucion: 'pendiente', opcion: 'o2', pistas: 1 } as const;
const vista = { cursor: 4, resolucion: 'vista', opcion: null, pistas: 0 } as const;
const interpretada = (caso: unknown) => interpretar(JSON.stringify({ referencias: caso })).get('referencias');
const leida = (cambios: object) => interpretada({ copia: { exploracion: { ...entrada, ...cambios } } })?.copia?.exploracion;

describe('interpretar', () => {
  it.each(['', '{', 'null', '7', '"x"', '[]', '{"__proto__":{"copia":{}}}', '{"referencias":null}', '{"referencias":{}}'])(
    'ignora %j', (texto) => {
      expect(interpretar(texto).size).toBe(0);
    });

  it.each([
    { cursor: -1 }, { cursor: 1.5 }, { cursor: '2' }, { cursor: 3 }, // pendiente no pasa de p*
    { resolucion: 'comprobada', cursor: 5 },
    { resolucion: 'otra' }, { opcion: '__proto__' }, { opcion: 7 },
    { resolucion: 'comprobada', opcion: null }, { resolucion: 'vista' }, // C5
    { pistas: -1 }, { pistas: 4 }, { pistas: undefined },
  ])('descarta el intento con %j', (cambios) => {
    expect(leida(cambios)).toBeUndefined();
  });

  it('conserva los intentos válidos de cada versión y modo, también resueltos', () => {
    const caso = { copia: { exploracion: entrada, evaluacion: vista }, alias: { evaluacion: vista } };
    expect(interpretada(caso)).toEqual(caso);
  });

  it('P7b: lo no válido se descarta intento por intento', () => {
    const caso = {
      copia: { exploracion: entrada, evaluacion: { ...vista, cursor: 9 }, presentacion: entrada },
      alias: 7, nada: { exploracion: entrada }, ultimo: { exploracion: entrada },
    };
    expect(interpretada(caso)).toEqual({ copia: { exploracion: entrada } });
  });
});

describe('P7b: el formato anterior, un intento por caso', () => {
  const origen = { varianteId: 'alias', cursor: 4, resolucion: 'vista', opcionElegida: null, pistas: 0 };
  const anterior = { varianteId: 'copia', modo: 'exploracion', ...entrada, origen: null };

  it('pasa a su versión y modo, y el origen al estudio de la suya', () => {
    expect(interpretada(anterior)).toEqual({ copia: { exploracion: entrada } });
    expect(interpretada({ ...anterior, modo: 'evaluacion', origen })).toEqual({
      copia: { evaluacion: entrada }, alias: { exploracion: vista },
    });
    expect(interpretada({ ...anterior, modo: 'evaluacion', origen: { ...origen, varianteId: 'copia' } })).toEqual({
      copia: { exploracion: vista, evaluacion: entrada },
    });
  });

  it('el origen solo existía en evaluación', () => {
    expect(interpretada({ ...anterior, origen })).toEqual({ copia: { exploracion: entrada } });
  });

  it.each([{ varianteId: 'nada' }, { cursor: 9 }])(
    'con %j en lo principal se conserva el origen', (cambios) => {
      expect(interpretada({ ...anterior, modo: 'evaluacion', origen, ...cambios })?.alias).toEqual({ exploracion: vista });
    });

  it.each([{ varianteId: 'nada' }, { cursor: 9 }, { resolucion: 'comprobada' }, { pistas: 9 }])(
    'C5: un origen con %j se descarta solo él', (cambios) => {
      expect(interpretada({ ...anterior, modo: 'evaluacion', origen: { ...origen, ...cambios } })).toEqual({
        copia: { evaluacion: entrada },
      });
    });
});

const guardado = { copia: { exploracion: entrada } };

describe('crearAlmacen', () => {
  it('borra la clave de DSP-1.1 sin leerla', () => {
    const datos = new Map([['dspl:evaluacion', '{"referencias":{"varianteId":"copia","estado":"bloqueada"}}']]);
    expect(crearAlmacen(enMemoria(undefined, datos)).leer('referencias')).toBeUndefined();
    expect(datos.size).toBe(0);
  });

  it('guarda y lee por capítulo, versión y modo', () => {
    const soporte = enMemoria();
    crearAlmacen(soporte).guardar('referencias', 'copia', 'exploracion', entrada);
    const otro = crearAlmacen(soporte);
    expect(otro.leer('referencias')).toEqual(guardado);
    expect(otro.leer('tipos')).toBeUndefined();
  });

  it('guardar un intento no toca los demás', () => {
    const almacen = crearAlmacen(enMemoria());
    almacen.guardar('referencias', 'copia', 'exploracion', entrada);
    almacen.guardar('referencias', 'copia', 'evaluacion', vista);
    almacen.guardar('referencias', 'alias', 'evaluacion', vista);
    expect(almacen.leer('referencias')).toEqual({ copia: { exploracion: entrada, evaluacion: vista }, alias: { evaluacion: vista } });
  });

  it('sustituye datos corruptos al guardar', () => {
    const almacen = crearAlmacen(enMemoria('{roto'));
    expect(almacen.leer('referencias')).toBeUndefined();
    almacen.guardar('referencias', 'copia', 'exploracion', entrada);
    expect(almacen.leer('referencias')).toEqual(guardado);
  });

  it.each([['sin soporte', null], ['con soporte que falla', roto]])('%s conserva el estado en memoria', (_, soporte) => {
    const almacen = crearAlmacen(soporte);
    almacen.guardar('referencias', 'copia', 'exploracion', entrada);
    expect(almacen.leer('referencias')).toEqual(guardado);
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
    almacen.guardar('referencias', 'copia', 'exploracion', entrada);
    expect(almacen.leer('referencias')).toEqual(guardado);
  });

  it('la memoria prevalece sobre lo que quedó escrito', () => {
    const almacen = crearAlmacen(soloLectura(JSON.stringify({ referencias: guardado })));
    almacen.guardar('referencias', 'copia', 'exploracion', { ...entrada, cursor: 1 });
    expect(almacen.leer('referencias')?.copia?.exploracion?.cursor).toBe(1);
  });

  it('vuelve a leer del soporte cuando la escritura se recupera', () => {
    let falla = true;
    const base = enMemoria();
    const soporte: Soporte = {
      ...base,
      setItem: (k, v) => { if (falla) throw new Error('cuota'); base.setItem(k, v); },
    };
    const almacen = crearAlmacen(soporte);
    almacen.guardar('referencias', 'copia', 'exploracion', entrada);
    falla = false;
    almacen.guardar('tipos', 'texto', 'exploracion', { ...entrada, cursor: 1, opcion: null, pistas: 0 });
    expect(crearAlmacen(soporte).leer('referencias')).toEqual(guardado);
  });
});
