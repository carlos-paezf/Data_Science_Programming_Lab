import { describe, expect, it } from 'vitest';
import { crearSesion, limite, reducir, type AccionSesion, type Sesion } from '../src/domain';
import { casos } from './apoyo';

const aplicar = (s: Sesion, ...acciones: AccionSesion[]) => acciones.reduce(reducir, s);
const repetir = (a: AccionSesion, n: number): AccionSesion[] => Array.from({ length: n }, () => a);

describe.each(casos)('$nombre', ({ capitulo, variante, pasos, pausa }) => {
  // T1: el recorrido libre es el de Presentación; Estudiar se detiene en la predicción.
  const base = crearSesion({ capituloId: capitulo, varianteId: variante, modo: 'presentacion' });

  it('saltar, avanzar, retroceder y reiniciar son equivalentes', () => {
    for (let p = 0; p <= pasos; p += 1) {
      const porSalto = aplicar(base, { tipo: 'saltar', paso: p });
      expect(porSalto.cursor).toBe(p);
      expect(aplicar(base, ...repetir({ tipo: 'avanzar' }, p))).toEqual(porSalto);
      expect(aplicar(base, { tipo: 'saltar', paso: pasos }, ...repetir({ tipo: 'retroceder' }, pasos - p))).toEqual(porSalto);
    }
    expect(aplicar(base, { tipo: 'saltar', paso: 99 }).cursor).toBe(pasos);
    expect(aplicar(base, { tipo: 'saltar', paso: -9 }).cursor).toBe(0);
    expect(aplicar(base, { tipo: 'saltar', paso: pasos }, { tipo: 'reiniciar' })).toEqual(base);
  });

  it('la velocidad no cambia el cursor ni el recorrido; Presentación no se detiene en p* y «Repetir»', () => {
    for (const valor of [0.5, 1, 2] as const) {
      let s = aplicar(base, { tipo: 'velocidad', valor }, { tipo: 'reproducir' });
      const visitados = [s.cursor];
      while (s.reproduciendo) visitados.push((s = reducir(s, { tipo: 'tic' })).cursor);
      expect([s.cursor, s.velocidad]).toEqual([pasos, valor]);
      expect(new Set(visitados)).toEqual(new Set(Array.from({ length: pasos + 1 }, (_, i) => i)));
      expect(reducir(s, { tipo: 'reproducir' })).toMatchObject({ cursor: 0, reproduciendo: true });
    }
  });

  it('Estudiar reproduce hasta p* y ahí se detiene', () => {
    let s = aplicar(crearSesion({ capituloId: capitulo, varianteId: variante, modo: 'exploracion' }), { tipo: 'reproducir' });
    while (s.reproduciendo) s = reducir(s, { tipo: 'tic' });
    expect(s.cursor).toBe(pausa);
  });

  // T2, T3: la compuerta de Estudiar y Autoevaluación sustituye al bloqueo.
  it.each(['exploracion', 'evaluacion'] as const)('%s: solo resolver pasa de p*; reintentar vuelve a la compuerta', (modo) => {
    let s = crearSesion({ capituloId: capitulo, varianteId: variante, modo });
    s = aplicar(s, { tipo: 'saltar', paso: 99 });
    expect([s.cursor, limite(s)]).toEqual([pausa, pausa]);
    expect(reducir(s, { tipo: 'comprobar' }), 'sin opción no comprueba').toBe(s);
    const resuelta = aplicar(s, { tipo: 'elegir', opcion: 'o2' }, { tipo: 'comprobar' });
    expect(resuelta).toMatchObject({ resolucion: 'comprobada', cursor: pausa, opcionElegida: 'o2' });
    expect(reducir(resuelta, { tipo: 'saltar', paso: 99 }).cursor).toBe(pasos);
    expect(aplicar(s, { tipo: 'ver-explicacion' })).toMatchObject({ resolucion: 'vista', cursor: pausa, opcionElegida: null });
    expect(reducir(resuelta, { tipo: 'reintentar' })).toMatchObject({ resolucion: 'pendiente', cursor: pausa, opcionElegida: null });
  });
});
