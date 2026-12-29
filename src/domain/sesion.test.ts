import { describe, expect, it } from 'vitest';
import { capitulos } from '../content';
import { ConfiguracionInvalida } from './errores';
import { crearSesion, limite, MODO_POR_DEFECTO, practicar, reducir, type AccionSesion, type Practicas, type Sesion } from './sesion';
import { estadoEn, generarTraza } from './traza';

const todas = capitulos.flatMap((c) => c.variantes.map((v) => [c.id, v.id] as const));
const aplicar = (s: Sesion, ...acciones: AccionSesion[]) => acciones.reduce(reducir, s);
const estado = (s: Sesion) => estadoEn(generarTraza(s.capituloId, s.varianteId), s.cursor);
const tics = (n: number): AccionSesion[] => Array.from({ length: n }, () => ({ tipo: 'tic' }));
// La sesión nueva es de Presentación, con recorrido libre; la compuerta es de las prácticas.
const presentar = (capituloId: string, varianteId?: string) =>
  crearSesion({ capituloId, ...(varianteId && { varianteId }), modo: 'presentacion' });

describe('reproducción', () => {
  it('empieza en Presentación, en pausa, en el paso 0 y con la variante predeterminada', () => {
    expect(crearSesion({ capituloId: 'indices' })).toMatchObject({
      varianteId: 'ultimo', modo: MODO_POR_DEFECTO, cursor: 0, reproduciendo: false,
      velocidad: 1, resolucion: 'pendiente', opcionElegida: null, pistas: 0,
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
      const auto = aplicar(inicio, { tipo: 'reproducir' }, ...tics(p));
      expect([salto.cursor, avance.cursor, atras.cursor, auto.cursor]).toEqual([p, p, p, p]);
      expect(estado(avance)).toEqual(estado(salto));
      expect(estado(atras)).toEqual(estado(salto));
      expect(estado(auto)).toEqual(estado(salto));
    }
  });

  it('la velocidad no cambia cursor ni valores', () => {
    const inicio = presentar('referencias');
    const recorrido = ([0.5, 1, 2] as const).map((valor) =>
      aplicar(inicio, { tipo: 'velocidad', valor }, { tipo: 'reproducir' }, ...tics(3)),
    );
    for (const s of recorrido) {
      expect(s.cursor).toBe(3);
      expect(estado(s)).toEqual(estado(recorrido[0]!));
    }
  });

  it('Estudiar se detiene en la predicción; Presentación llega al final y vuelve a empezar', () => {
    const pausa = aplicar(crearSesion({ capituloId: 'indices', modo: 'exploracion' }), { tipo: 'reproducir' }, ...tics(5));
    expect(pausa).toMatchObject({ cursor: 2, reproduciendo: false });
    const fin = aplicar(presentar('indices'), { tipo: 'reproducir' }, ...tics(5));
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
      { tipo: 'elegir', opcion: 'o1' },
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

describe('P5: empezar o retomar una práctica', () => {
  // referencias/alias: la pausa es el paso 2.
  const sesion = { capituloId: 'referencias', varianteId: 'alias', velocidad: 2 } as const;
  const estudio = { cursor: 3, resolucion: 'comprobada', opcion: 'o1', pistas: 2 } as const;
  const evaluacion = { cursor: 4, resolucion: 'comprobada', opcion: 'o2', pistas: 0 } as const;
  const pendiente = { cursor: 2, resolucion: 'pendiente', opcion: null, pistas: 0 } as const;
  const inicio = (modo: 'exploracion' | 'evaluacion') => ({
    ...crearSesion({ capituloId: 'referencias', varianteId: 'alias', modo }), velocidad: 2 as const,
  });
  const comoEstudio = { cursor: 3, resolucion: 'comprobada', opcionElegida: 'o1', pistas: 2 } as const;
  const comoEvaluacion = { cursor: 4, resolucion: 'comprobada', opcionElegida: 'o2', pistas: 0 } as const;

  it('1: la versión y el modo pedidos se recuperan enteros', () => {
    const guardado = { alias: { exploracion: estudio, evaluacion } };
    expect(practicar(sesion, 'exploracion', guardado)).toEqual({ ...inicio('exploracion'), ...comoEstudio });
    expect(practicar(sesion, 'evaluacion', guardado)).toEqual({ ...inicio('evaluacion'), ...comoEvaluacion });
  });

  it.each([
    ['nada guardado', 'exploracion', undefined],
    ['solo otra versión', 'exploracion', { copia: { exploracion: estudio, evaluacion } }],
    ['solo otra versión', 'evaluacion', { copia: { exploracion: estudio, evaluacion } }],
    ['una autoevaluación sin resolver', 'exploracion', { alias: { evaluacion: pendiente } }],
    ['una autoevaluación resuelta', 'exploracion', { alias: { evaluacion } }],
    ['solo el estudio de la versión', 'evaluacion', { alias: { exploracion: estudio } }],
  ] as const)('2: con %s, %s empieza de cero', (_, modo, guardado) => {
    expect(practicar(sesion, modo, guardado)).toEqual(inicio(modo));
  });

  it('P6: «Volver a estudiar» abre la versión que se ve; sin responder y sin estudio previo, en la pausa', () => {
    const volver = (guardado?: Practicas) => reducir(inicio('evaluacion'), { tipo: 'volver-a-estudiar', guardado });
    expect(volver()).toEqual({ ...inicio('exploracion'), cursor: 2 });
    expect(volver({ alias: { evaluacion: pendiente }, copia: { exploracion: estudio } })).toEqual({ ...inicio('exploracion'), cursor: 2 });
    expect(volver({ alias: { exploracion: estudio } })).toEqual({ ...inicio('exploracion'), ...comoEstudio });
  });

  it('P6: sin estudio previo, sigue desde la autoevaluación resuelta que se deja, también por Opciones', () => {
    const evaluada = { ...inicio('evaluacion'), ...comoEvaluacion };
    const esperado = { ...inicio('exploracion'), ...comoEvaluacion };
    expect(reducir(evaluada, { tipo: 'volver-a-estudiar' })).toEqual(esperado);
    expect(reducir(evaluada, { tipo: 'modo', id: 'exploracion', guardado: { alias: { evaluacion } } })).toEqual(esperado);
  });

  it('el selector retoma la versión elegida en el modo que se ve', () => {
    const a = (modo: 'exploracion' | 'evaluacion') =>
      reducir({ ...inicio(modo), varianteId: 'copia' }, { tipo: 'variante', id: 'alias', guardado: { alias: { exploracion: estudio, evaluacion } } });
    expect(a('exploracion')).toEqual({ ...inicio('exploracion'), ...comoEstudio });
    expect(a('evaluacion')).toEqual({ ...inicio('evaluacion'), ...comoEvaluacion });
  });

  it('P6: salir de Presentación usa lo que lleva la acción', () => {
    const s = aplicar(presentar('referencias'), { tipo: 'velocidad', valor: 2 }, { tipo: 'saltar', paso: 4 }, { tipo: 'reproducir' });
    expect(reducir(s, { tipo: 'modo', id: 'exploracion', guardado: { alias: { exploracion: estudio } } })).toEqual(
      { ...inicio('exploracion'), ...comoEstudio },
    );
    expect(reducir(s, { tipo: 'modo', id: 'exploracion' })).toEqual(inicio('exploracion'));
  });
});
