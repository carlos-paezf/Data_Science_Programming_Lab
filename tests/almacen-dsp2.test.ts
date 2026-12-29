// El cursor guardado es un paso de la traza: con ciclos puede pasar del número de líneas.
import { expect, it } from 'vitest';
import { interpretar } from '../src/app/almacen';
import { crearSesion, contadorDe } from '../src/domain';

const leer = (entrada: object) =>
  interpretar(JSON.stringify({ demoras: { mayor: { exploracion: { pistas: 0, ...entrada } } } })).get('demoras')?.mayor?.exploracion;

it('restaura el mismo paso y la misma vuelta, y rechaza un cursor imposible', () => {
  const resuelta = { resolucion: 'vista', opcion: null };
  const guardado = leer({ ...resuelta, cursor: 12 })!;
  expect(guardado.cursor).toBe(12);
  const sesion = { ...crearSesion({ capituloId: 'demoras', modo: 'exploracion' }), cursor: guardado.cursor, resolucion: guardado.resolucion };
  expect(contadorDe(sesion)).toBe('Paso 12 · línea 5 · vuelta 4');
  expect(leer({ ...resuelta, cursor: 15 })).toBeUndefined();
  // Pendiente, no se pasa de la pausa: el paso 8.
  expect(leer({ resolucion: 'pendiente', opcion: null, cursor: 8 })?.cursor).toBe(8);
  expect(leer({ resolucion: 'pendiente', opcion: null, cursor: 9 })).toBeUndefined();
});
