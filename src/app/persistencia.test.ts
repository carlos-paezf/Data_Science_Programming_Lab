import { describe, expect, it } from 'vitest';
import { crearSesion, reducir } from '../domain';
import { crearAlmacen } from './almacen';
import { persistir } from './navegacion';

describe('persistir', () => {
  it('guarda la evaluación y la borra al salir de ella', () => {
    const almacen = crearAlmacen(null);
    let sesion = crearSesion({ capituloId: 'indices', modo: 'evaluacion' });
    persistir(sesion, almacen);
    expect(almacen.leer('indices')).toEqual({ varianteId: 'ultimo', estado: 'bloqueada', opcion: null });

    sesion = reducir(sesion, { tipo: 'revelar' });
    persistir(sesion, almacen);
    expect(almacen.leer('indices')?.estado).toBe('revelada');

    persistir(reducir(sesion, { tipo: 'modo', id: 'presentacion' }), almacen);
    expect(almacen.leer('indices')).toBeUndefined();
  });
});
