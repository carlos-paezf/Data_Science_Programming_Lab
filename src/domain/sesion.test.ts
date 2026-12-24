import { describe, expect, it } from 'vitest';
import { capitulos } from '../content';
import { ConfiguracionInvalida } from './errores';
import { crearSesion, limite, reducir, type AccionSesion, type Sesion } from './sesion';
import { estadoEn, generarTraza } from './traza';

const todas = capitulos.flatMap((c) => c.variantes.map((v) => [c.id, v.id] as const));
const aplicar = (s: Sesion, ...acciones: AccionSesion[]) => acciones.reduce(reducir, s);
const estado = (s: Sesion) => estadoEn(generarTraza(s.capituloId, s.varianteId), s.cursor);
const tics = (n: number): AccionSesion[] => Array.from({ length: n }, () => ({ tipo: 'tic' }));
// T1: la sesión nueva es de Estudiar y tiene compuerta; el recorrido libre se prueba en Presentación.
const presentar = (capituloId: string, varianteId?: string) =>
  crearSesion({ capituloId, ...(varianteId && { varianteId }), modo: 'presentacion' });

describe('reproducción', () => {
  // T1, T3: Estudiar por defecto y sin `evaluacion`.
  it('empieza en pausa, en el paso 0 y con la variante predeterminada', () => {
    expect(crearSesion({ capituloId: 'indices' })).toMatchObject({
      varianteId: 'ultimo', modo: 'exploracion', cursor: 0, reproduciendo: false,
      velocidad: 1, pausarEnPrediccion: true, resolucion: 'pendiente', opcionElegida: null, pistas: 0, origen: null,
    });
  });

  it.each(todas)('%s/%s: salto = avance = retroceso = tics', (c, v) => {
    const inicio = presentar(c, v);
    const fin = limite(inicio);
    for (let p = 0; p <= fin; p++) {
      const salto = aplicar(inicio, { tipo: 'saltar', paso: p });
      const avance = aplicar(inicio, ...Array.from({ length: p }, (): AccionSesion => ({ tipo: 'avanzar' })));
      const atras = aplicar(
        inicio,
        { tipo: 'saltar', paso: fin },
        ...Array.from({ length: fin - p }, (): AccionSesion => ({ tipo: 'retroceder' })),
      );
      const auto = aplicar(
        inicio,
        { tipo: 'pausar-en-prediccion', valor: false },
        { tipo: 'reproducir' },
        ...tics(p),
      );
      expect([salto.cursor, avance.cursor, atras.cursor, auto.cursor]).toEqual([p, p, p, p]);
      expect(estado(avance)).toEqual(estado(salto));
      expect(estado(atras)).toEqual(estado(salto));
      expect(estado(auto)).toEqual(estado(salto));
    }
  });

  it('la velocidad no cambia cursor ni valores', () => {
    const inicio = presentar('referencias');
    const recorrido = ([0.5, 1, 2] as const).map((valor) =>
      aplicar(inicio, { tipo: 'velocidad', valor }, { tipo: 'pausar-en-prediccion', valor: false }, { tipo: 'reproducir' }, ...tics(3)),
    );
    for (const s of recorrido) {
      expect(s.cursor).toBe(3);
      expect(estado(s)).toEqual(estado(recorrido[0]!));
    }
  });

  it('se detiene en la predicción y continúa al reproducir de nuevo', () => {
    const pausa = aplicar(presentar('indices'), { tipo: 'reproducir' }, ...tics(5));
    expect(pausa).toMatchObject({ cursor: 2, reproduciendo: false });
    const fin = aplicar(pausa, { tipo: 'reproducir' }, ...tics(5));
    expect(fin).toMatchObject({ cursor: 4, reproduciendo: false });
    expect(aplicar(fin, { tipo: 'reproducir' })).toMatchObject({ cursor: 0, reproduciendo: true });
  });

  it('avanzar, retroceder, saltar y reiniciar detienen; saltar se acota', () => {
    const base = aplicar(presentar('indices', 'primero'), { tipo: 'saltar', paso: 1 }, { tipo: 'reproducir' });
    for (const a of [{ tipo: 'avanzar' }, { tipo: 'retroceder' }, { tipo: 'saltar', paso: 1 }, { tipo: 'reiniciar' }, { tipo: 'pausar' }] as const) {
      expect(reducir(base, a).reproduciendo).toBe(false);
    }
    expect(reducir(base, { tipo: 'saltar', paso: 99 }).cursor).toBe(4);
    expect(reducir(base, { tipo: 'saltar', paso: -5 }).cursor).toBe(0);
    expect(reducir(base, { tipo: 'reiniciar' })).toMatchObject({ cursor: 0, varianteId: 'primero' });
  });

  it('las acciones no aplicables devuelven la misma referencia', () => {
    const s = presentar('tipos');
    const sinEfecto: AccionSesion[] = [
      { tipo: 'pausar' }, { tipo: 'retroceder' }, { tipo: 'reiniciar' }, { tipo: 'tic' },
      { tipo: 'saltar', paso: 0 }, { tipo: 'saltar', paso: NaN }, { tipo: 'velocidad', valor: 1 },
      { tipo: 'variante', id: 'texto' }, { tipo: 'modo', id: 'presentacion' },
      { tipo: 'pausar-en-prediccion', valor: true }, { tipo: 'elegir', opcion: 'o1' },
      // T2: en Presentación no hay predicción que resolver.
      { tipo: 'comprobar' }, { tipo: 'ver-explicacion' }, { tipo: 'reintentar' }, { tipo: 'pedir-pista' },
      { tipo: 'volver-a-estudiar' },
    ];
    for (const a of sinEfecto) expect(reducir(s, a)).toBe(s);
  });

  it('variante nueva: paso 0 y detenida; inválida lanza', () => {
    const s = aplicar(presentar('tipos'), { tipo: 'saltar', paso: 2 }, { tipo: 'reproducir' });
    expect(reducir(s, { tipo: 'variante', id: 'entero' })).toMatchObject({ cursor: 0, reproduciendo: false });
    expect(() => reducir(s, { tipo: 'variante', id: 'x' })).toThrow(ConfiguracionInvalida);
    expect(() => crearSesion({ capituloId: 'x' })).toThrow(ConfiguracionInvalida);
    expect(() => crearSesion({ capituloId: 'tipos', varianteId: 'x' })).toThrow(ConfiguracionInvalida);
  });
});
