import { describe, expect, it } from 'vitest';
import { capitulos } from '../src/content';
import { crearSesion, limite, reducir, type AccionSesion, type Sesion } from '../src/domain';
import { casos } from './apoyo';

const aplicar = (s: Sesion, ...acciones: AccionSesion[]) => acciones.reduce(reducir, s);
const repetir = (a: AccionSesion, n: number): AccionSesion[] => Array.from({ length: n }, () => a);

describe.each(casos)('$nombre', ({ capitulo, variante, pasos, pausa }) => {
  const base = crearSesion({ capituloId: capitulo, varianteId: variante });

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

  it('la velocidad no cambia el cursor ni el recorrido; la pausa de predicción y «Repetir»', () => {
    for (const valor of [0.5, 1, 2] as const) {
      let s = aplicar(base, { tipo: 'velocidad', valor }, { tipo: 'reproducir' });
      const visitados = [s.cursor];
      while (s.reproduciendo) visitados.push((s = reducir(s, { tipo: 'tic' })).cursor);
      expect(s.cursor, 'se detiene en p*').toBe(pausa);
      s = reducir(s, { tipo: 'reproducir' });
      while (s.reproduciendo) visitados.push((s = reducir(s, { tipo: 'tic' })).cursor);
      expect([s.cursor, s.velocidad]).toEqual([pasos, valor]);
      expect(new Set(visitados)).toEqual(new Set(Array.from({ length: pasos + 1 }, (_, i) => i)));
      expect(reducir(s, { tipo: 'reproducir' })).toMatchObject({ cursor: 0, reproduciendo: true });
    }
  });

  it('bloqueada: ninguna secuencia de acciones supera p* ni abandona la evaluación', () => {
    const variantes = capitulos.find((c) => c.id === capitulo)!.variantes.map((v) => v.id);
    const acciones: AccionSesion[] = [
      { tipo: 'reproducir' }, { tipo: 'pausar' }, { tipo: 'tic' }, { tipo: 'avanzar' }, { tipo: 'retroceder' }, { tipo: 'reiniciar' },
      { tipo: 'saltar', paso: 99 }, { tipo: 'saltar', paso: pasos }, { tipo: 'velocidad', valor: 2 },
      { tipo: 'modo', id: 'presentacion' }, { tipo: 'modo', id: 'exploracion' }, { tipo: 'modo', id: 'evaluacion' },
      { tipo: 'pausar-en-prediccion', valor: false }, { tipo: 'elegir', opcion: 'o1' }, { tipo: 'nueva-prediccion' },
      ...variantes.map((id): AccionSesion => ({ tipo: 'variante', id })),
    ];
    const inicial = crearSesion({ capituloId: capitulo, varianteId: variante, modo: 'evaluacion' });
    expect(inicial).toMatchObject({ evaluacion: 'bloqueada', cursor: pausa, opcionElegida: null });
    const vistos = new Set([JSON.stringify(inicial)]);
    const pendientes = [inicial];
    while (pendientes.length) {
      const s = pendientes.pop()!;
      for (const a of acciones) {
        const t = reducir(s, a);
        expect(t.evaluacion).toBe('bloqueada');
        expect(t.modo).toBe('evaluacion');
        const p = casos.find((c) => c.capitulo === t.capituloId && c.variante === t.varianteId)!.pausa;
        expect(t.cursor).toBeLessThanOrEqual(p);
        expect(limite(t)).toBe(p);
        const clave = JSON.stringify(t);
        if (!vistos.has(clave)) { vistos.add(clave); pendientes.push(t); }
      }
    }
    expect(vistos.size).toBeGreaterThan(variantes.length);
  });

  it('solo revelar libera; nueva predicción vuelve a bloquear', () => {
    const bloqueada = crearSesion({ capituloId: capitulo, varianteId: variante, modo: 'evaluacion' });
    const revelada = aplicar(bloqueada, { tipo: 'elegir', opcion: 'o2' }, { tipo: 'revelar' });
    expect(revelada).toMatchObject({ evaluacion: 'revelada', cursor: pausa, opcionElegida: 'o2' });
    expect(limite(revelada)).toBe(pasos);
    expect(reducir(revelada, { tipo: 'saltar', paso: 99 }).cursor).toBe(pasos);
    expect(reducir(revelada, { tipo: 'modo', id: 'exploracion' })).toMatchObject({ evaluacion: null, opcionElegida: null, cursor: pausa });
    expect(reducir(revelada, { tipo: 'nueva-prediccion' })).toMatchObject({ evaluacion: 'bloqueada', cursor: pausa, opcionElegida: null });
  });
});
