import { describe, expect, it } from 'vitest';
import { capitulos } from '../content';
import { ConfiguracionInvalida } from './errores';
import { crearSesion, limite, reducir, type AccionSesion, type Sesion } from './sesion';
import { estadoEn, generarTraza, puntoPrediccion } from './traza';

const todas = capitulos.flatMap((c) => c.variantes.map((v) => [c.id, v.id] as const));
const aplicar = (s: Sesion, ...acciones: AccionSesion[]) => acciones.reduce(reducir, s);
const estado = (s: Sesion) => estadoEn(generarTraza(s.capituloId, s.varianteId), s.cursor);
const tics = (n: number): AccionSesion[] => Array.from({ length: n }, () => ({ tipo: 'tic' }));
const evaluar = (c = 'referencias', v = 'alias') => crearSesion({ capituloId: c, varianteId: v, modo: 'evaluacion' });

describe('reproducción', () => {
  it('empieza en pausa, en el paso 0 y con la variante predeterminada', () => {
    expect(crearSesion({ capituloId: 'indices' })).toMatchObject({
      varianteId: 'ultimo', modo: 'presentacion', cursor: 0, reproduciendo: false,
      velocidad: 1, pausarEnPrediccion: true, evaluacion: null, opcionElegida: null,
    });
  });

  it.each(todas)('%s/%s: salto = avance = retroceso = tics', (c, v) => {
    const inicio = crearSesion({ capituloId: c, varianteId: v });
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
    const inicio = crearSesion({ capituloId: 'referencias' });
    const recorrido = ([0.5, 1, 2] as const).map((valor) =>
      aplicar(inicio, { tipo: 'velocidad', valor }, { tipo: 'pausar-en-prediccion', valor: false }, { tipo: 'reproducir' }, ...tics(3)),
    );
    for (const s of recorrido) {
      expect(s.cursor).toBe(3);
      expect(estado(s)).toEqual(estado(recorrido[0]!));
    }
  });

  it('se detiene en la predicción y continúa al reproducir de nuevo', () => {
    const pausa = aplicar(crearSesion({ capituloId: 'indices' }), { tipo: 'reproducir' }, ...tics(5));
    expect(pausa).toMatchObject({ cursor: 2, reproduciendo: false });
    const fin = aplicar(pausa, { tipo: 'reproducir' }, ...tics(5));
    expect(fin).toMatchObject({ cursor: 4, reproduciendo: false });
    expect(aplicar(fin, { tipo: 'reproducir' })).toMatchObject({ cursor: 0, reproduciendo: true });
  });

  it('avanzar, retroceder, saltar y reiniciar detienen; saltar se acota', () => {
    const base = aplicar(crearSesion({ capituloId: 'indices', varianteId: 'primero' }), { tipo: 'saltar', paso: 1 }, { tipo: 'reproducir' });
    for (const a of [{ tipo: 'avanzar' }, { tipo: 'retroceder' }, { tipo: 'saltar', paso: 1 }, { tipo: 'reiniciar' }, { tipo: 'pausar' }] as const) {
      expect(reducir(base, a).reproduciendo).toBe(false);
    }
    expect(reducir(base, { tipo: 'saltar', paso: 99 }).cursor).toBe(4);
    expect(reducir(base, { tipo: 'saltar', paso: -5 }).cursor).toBe(0);
    expect(reducir(base, { tipo: 'reiniciar' })).toMatchObject({ cursor: 0, varianteId: 'primero' });
  });

  it('las acciones no aplicables devuelven la misma referencia', () => {
    const s = crearSesion({ capituloId: 'tipos' });
    const sinEfecto: AccionSesion[] = [
      { tipo: 'pausar' }, { tipo: 'retroceder' }, { tipo: 'reiniciar' }, { tipo: 'tic' },
      { tipo: 'saltar', paso: 0 }, { tipo: 'saltar', paso: NaN }, { tipo: 'velocidad', valor: 1 },
      { tipo: 'variante', id: 'texto' }, { tipo: 'modo', id: 'presentacion' },
      { tipo: 'pausar-en-prediccion', valor: true }, { tipo: 'elegir', opcion: 'o1' },
      { tipo: 'revelar' }, { tipo: 'nueva-prediccion' },
    ];
    for (const a of sinEfecto) expect(reducir(s, a)).toBe(s);
  });

  it('variante nueva: paso 0 y detenida; inválida lanza', () => {
    const s = aplicar(crearSesion({ capituloId: 'tipos' }), { tipo: 'saltar', paso: 2 }, { tipo: 'reproducir' });
    expect(reducir(s, { tipo: 'variante', id: 'entero' })).toMatchObject({ cursor: 0, reproduciendo: false });
    expect(() => reducir(s, { tipo: 'variante', id: 'x' })).toThrow(ConfiguracionInvalida);
    expect(() => crearSesion({ capituloId: 'x' })).toThrow(ConfiguracionInvalida);
    expect(() => crearSesion({ capituloId: 'tipos', varianteId: 'x' })).toThrow(ConfiguracionInvalida);
  });
});

describe('evaluación', () => {
  const acciones: AccionSesion[] = [
    { tipo: 'reproducir' }, { tipo: 'tic' }, { tipo: 'pausar' }, { tipo: 'avanzar' }, { tipo: 'retroceder' },
    { tipo: 'saltar', paso: 99 }, { tipo: 'saltar', paso: -1 }, { tipo: 'reiniciar' }, { tipo: 'velocidad', valor: 2 },
    { tipo: 'modo', id: 'presentacion' }, { tipo: 'modo', id: 'exploracion' }, { tipo: 'modo', id: 'evaluacion' },
    { tipo: 'pausar-en-prediccion', valor: false }, { tipo: 'elegir', opcion: 'o2' }, { tipo: 'nueva-prediccion' },
  ];

  it.each(todas)('%s/%s: ninguna secuencia sin revelar pasa de p*', (c, v) => {
    const p = puntoPrediccion(c, v);
    const inicio = evaluar(c, v);
    expect(inicio).toMatchObject({ evaluacion: 'bloqueada', cursor: p });
    expect(limite(inicio)).toBe(p);
    // Exploración exhaustiva de todos los estados alcanzables.
    const vistos = new Set<string>();
    const cola = [inicio];
    while (cola.length) {
      const s = cola.pop()!;
      expect(s).toMatchObject({ modo: 'evaluacion', evaluacion: 'bloqueada', varianteId: v });
      expect(s.cursor).toBeGreaterThanOrEqual(0);
      expect(s.cursor).toBeLessThanOrEqual(p);
      for (const a of acciones) {
        const n = reducir(s, a);
        const clave = JSON.stringify(n);
        if (!vistos.has(clave)) {
          vistos.add(clave);
          cola.push(n);
        }
      }
    }
  });

  it('cambiar de variante bloqueada sigue bloqueada en su p* y sin opción', () => {
    const s = aplicar(evaluar('tipos', 'texto'), { tipo: 'elegir', opcion: 'o1' }, { tipo: 'variante', id: 'invalido' });
    expect(s).toMatchObject({ evaluacion: 'bloqueada', cursor: 1, opcionElegida: null });
  });

  it('revelar libera el límite desde p*; nueva predicción vuelve a bloquear', () => {
    const s = aplicar(evaluar(), { tipo: 'elegir', opcion: 'o4' }, { tipo: 'retroceder' }, { tipo: 'revelar' });
    expect(s).toMatchObject({ evaluacion: 'revelada', cursor: 2, opcionElegida: 'o4' });
    expect(limite(s)).toBe(4);
    expect(reducir(s, { tipo: 'elegir', opcion: 'o1' })).toBe(s);
    expect(reducir(s, { tipo: 'revelar' })).toBe(s);
    const libre = aplicar(s, { tipo: 'avanzar' }, { tipo: 'modo', id: 'exploracion' });
    expect(libre).toMatchObject({ modo: 'exploracion', cursor: 3, evaluacion: null, opcionElegida: null });
    expect(reducir(s, { tipo: 'nueva-prediccion' })).toMatchObject({ evaluacion: 'bloqueada', cursor: 2, opcionElegida: null });
  });

  it('revelada, reproducir no se pausa en p* y llega al final', () => {
    const s = aplicar(evaluar(), { tipo: 'revelar' }, { tipo: 'reiniciar' }, { tipo: 'reproducir' }, ...tics(4));
    expect(s).toMatchObject({ cursor: 4, reproduciendo: false });
  });

  it('entrar en evaluación detiene y bloquea; restaura lo guardado', () => {
    const s = aplicar(crearSesion({ capituloId: 'indices' }), { tipo: 'saltar', paso: 4 }, { tipo: 'modo', id: 'evaluacion' });
    expect(s).toMatchObject({ evaluacion: 'bloqueada', cursor: 2, reproduciendo: false });
    const r = crearSesion({ capituloId: 'indices', modo: 'evaluacion', evaluacion: 'revelada', opcionElegida: 'o2' });
    expect(r).toMatchObject({ evaluacion: 'revelada', cursor: 2, opcionElegida: 'o2' });
    expect(crearSesion({ capituloId: 'indices', modo: 'evaluacion', opcionElegida: 'zz' }).opcionElegida).toBeNull();
    expect(reducir(s, { tipo: 'elegir', opcion: 'zz' })).toBe(s);
  });
});
