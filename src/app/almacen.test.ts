import { describe, expect, it } from 'vitest';
import { CLAVE, crearAlmacen, interpretar, type Soporte } from './almacen';

const enMemoria = (inicial?: string): Soporte => {
  const datos = new Map<string, string>(inicial === undefined ? [] : [[CLAVE, inicial]]);
  return { getItem: (k) => datos.get(k) ?? null, setItem: (k, v) => void datos.set(k, v) };
};
const roto: Soporte = {
  getItem: () => { throw new Error('denegado'); },
  setItem: () => { throw new Error('lleno'); },
};
const entrada = { varianteId: 'copia', estado: 'bloqueada', opcion: 'o2' } as const;

describe('interpretar', () => {
  it.each(['', '{', 'null', '7', '"x"', '[]', '{"__proto__":{"estado":"bloqueada"}}', '{"referencias":null}',
    '{"referencias":{"varianteId":"nada","estado":"bloqueada"}}',
    '{"referencias":{"varianteId":"copia","estado":"otro"}}',
  ])('ignora %j', (texto) => {
    expect(interpretar(texto).size).toBe(0);
  });

  it('conserva las entradas válidas y descarta una opción desconocida', () => {
    const texto = JSON.stringify({
      referencias: { ...entrada, opcion: '__proto__' },
      indices: { varianteId: 'copia', estado: 'bloqueada' }, // variante de otro capítulo
    });
    expect([...interpretar(texto)]).toEqual([['referencias', { ...entrada, opcion: null }]]);
  });
});

describe('crearAlmacen', () => {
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
  });

  it('conserva el bloqueo en memoria', () => {
    const almacen = crearAlmacen(soloLectura());
    almacen.guardar('referencias', entrada);
    expect(almacen.leer('referencias')).toEqual(entrada);
  });

  it('la memoria prevalece sobre lo que quedó escrito', () => {
    const almacen = crearAlmacen(soloLectura(JSON.stringify({ referencias: entrada })));
    almacen.guardar('referencias', { ...entrada, estado: 'revelada' });
    expect(almacen.leer('referencias')?.estado).toBe('revelada');
    almacen.borrar('referencias');
    expect(almacen.leer('referencias')).toBeUndefined();
  });

  it('vuelve a leer del soporte cuando la escritura se recupera', () => {
    let falla = true;
    const base = enMemoria();
    const soporte: Soporte = {
      getItem: base.getItem,
      setItem: (k, v) => { if (falla) throw new Error('cuota'); base.setItem(k, v); },
    };
    const almacen = crearAlmacen(soporte);
    almacen.guardar('referencias', entrada);
    falla = false;
    almacen.guardar('tipos', { varianteId: 'texto', estado: 'bloqueada', opcion: null });
    expect(crearAlmacen(soporte).leer('referencias')).toEqual(entrada);
  });
});
