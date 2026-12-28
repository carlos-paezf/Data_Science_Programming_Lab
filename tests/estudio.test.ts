// Apartado 2 y ajustes C3–C7 de docs/diseno-1.2.md.
import { describe, expect, it } from 'vitest';
import { capitulos } from '../src/content';
import {
  crearSesion, explicarIndice, faseDe, generarTraza, limite, principalDe, puntoPrediccion, reducir,
  type AccionSesion, type DetalleIndice, type ModoId, type Origen, type Sesion,
} from '../src/domain';

const MODOS: readonly ModoId[] = ['presentacion', 'exploracion', 'evaluacion'];
const aplicar = (s: Sesion, ...a: AccionSesion[]) => a.reduce(reducir, s);
const abrir = (modo: ModoId, varianteId = 'alias') => crearSesion({ capituloId: 'referencias', varianteId, modo });
const saltar = (paso: number): AccionSesion => ({ tipo: 'saltar', paso });
const elegir: AccionSesion = { tipo: 'elegir', opcion: 'o1' };
const comprobar: AccionSesion = { tipo: 'comprobar' };
const aModo = (id: ModoId): AccionSesion => ({ tipo: 'modo', id });
const volver: AccionSesion = { tipo: 'volver-a-estudiar' };

// Clave de un estado, para no repetir los equivalentes: ignora la velocidad y cuántas pistas van (solo si hay alguna).
// Un codificador por campo: si el estado gana uno, no compila, y en ejecución la clave falla en vez de ignorarlo.
const texto = (v: string | null) => (v === null ? '' : `=${v}`);
const DE_ORIGEN: { [K in keyof Origen]: (v: Origen[K]) => string } = {
  varianteId: texto,
  cursor: String,
  resolucion: texto,
  opcionElegida: texto,
  pistas: (v) => String(Math.min(v, 1)),
};
const DE_SESION: { [K in keyof Sesion]: (v: Sesion[K]) => string } = {
  ...DE_ORIGEN,
  capituloId: texto,
  modo: texto,
  reproduciendo: String,
  velocidad: () => '',
  pausarEnPrediccion: String,
  origen: (v) => (v === null ? '' : codificar(v, DE_ORIGEN, '\u001e')),
};
/** Inyectiva: ningún valor contiene los separadores (lo comprueba) y null no se confunde con ningún texto. */
function codificar<T extends object>(o: T, por: { [K in keyof T]: (v: T[K]) => string }, separador: string): string {
  const campos = Object.keys(por) as (keyof T & string)[];
  if (Object.keys(o).length !== campos.length) throw new Error(`campos sin codificar en el estado: ${Object.keys(o).join(', ')}`);
  let clave = '';
  for (const k of campos) {
    const parte = por[k](o[k]);
    // La parte de `origen` usa \u001e por dentro; ninguna puede traer \u001f.
    if (parte.includes('\u001f') || (k !== 'origen' && parte.includes('\u001e'))) throw new Error(`separador dentro de ${k}`);
    clave += parte + separador;
  }
  return clave;
}
const clave = (s: Sesion) => codificar(s, DE_SESION, '\u001f');

describe.each(capitulos)('$id: todos los estados alcanzables', (capitulo) => {
  const acciones: AccionSesion[] = [
    { tipo: 'reproducir' }, { tipo: 'pausar' }, { tipo: 'tic' }, { tipo: 'avanzar' }, { tipo: 'retroceder' },
    saltar(99), saltar(-1), saltar(3), { tipo: 'reiniciar' }, { tipo: 'velocidad', valor: 2 },
    { tipo: 'pausar-en-prediccion', valor: false }, { tipo: 'pausar-en-prediccion', valor: true },
    elegir, { tipo: 'elegir', opcion: 'zz' }, comprobar, { tipo: 'ver-explicacion' }, { tipo: 'reintentar' },
    { tipo: 'pedir-pista' }, volver,
    ...MODOS.map(aModo),
    ...capitulo.variantes.map((v): AccionSesion => ({ tipo: 'variante', id: v.id })),
  ];
  it('cursor entre 0 y el límite, y estado coherente, en las tres formas de entrar', () => {
    const cola = capitulo.variantes.flatMap((v) =>
      MODOS.map((modo) => crearSesion({ capituloId: capitulo.id, varianteId: v.id, modo })),
    );
    const vistos = new Set(cola.map(clave));
    const fallos: Sesion[] = [];
    while (cola.length) {
      const s = cola.pop()!;
      for (const a of acciones) {
        const n = reducir(s, a);
        const k = clave(n);
        if (vistos.has(k)) continue;
        vistos.add(k);
        cola.push(n);
        const o = n.origen;
        const bien =
          n.cursor >= 0 && n.cursor <= limite(n) &&
          (n.resolucion !== 'comprobada' || n.opcionElegida !== null) &&
          (n.resolucion !== 'vista' || n.opcionElegida === null) &&
          (o === null || (n.modo === 'evaluacion' && o.cursor <= limite({ ...n, ...o, modo: 'exploracion' })));
        if (!bien) fallos.push(n);
      }
    }
    expect(fallos.slice(0, 3)).toEqual([]);
    expect(vistos.size).toBeGreaterThan(1000);
  }, 120_000);
});

it('la clave no ignora un campo que no conoce', () => {
  const conOtro = { ...abrir('exploracion'), nuevo: 1 } as Sesion;
  expect(() => clave(conOtro)).toThrow(/campos sin codificar/);
});

describe('faseDe y principalDe', () => {
  const libre = { tipo: 'avanzar', vuelve: false } as const;
  const falta = { tipo: 'comprobar', falta: true } as const;
  const lista = { tipo: 'comprobar', falta: false } as const;
  const siguiente = { tipo: 'siguiente', varianteId: 'alias-fuera', texto: 'Probar con el índice 3' } as const;
  const resuelta: AccionSesion[] = [saltar(2), elegir, comprobar];

  // [caso, modo, acciones, fase, principal]
  it.each<[string, ModoId, AccionSesion[], string, object]>([
    ['Estudiar al empezar', 'exploracion', [], 'inicio', { ...libre, linea: 1 }],
    ['antes de la pausa', 'exploracion', [saltar(1)], 'avance', { ...libre, linea: 2 }],
    ['pausa sin opción', 'exploracion', [saltar(2)], 'pregunta', falta],
    ['pausa con opción', 'exploracion', [saltar(2), elegir], 'pregunta', lista],
    ['elegida y retrocedida', 'exploracion', [saltar(2), elegir, saltar(1)], 'avance', { ...libre, linea: 2 }],
    ['recién comprobada', 'exploracion', resuelta, 'respuesta', { ...libre, linea: 3 }],
    ['explicación vista', 'exploracion', [{ tipo: 'ver-explicacion' }], 'respuesta', { ...libre, linea: 3 }],
    ['resuelta, paso 0', 'exploracion', [...resuelta, saltar(0)], 'inicio', { ...libre, linea: 1 }],
    ['resuelta, paso 3', 'exploracion', [...resuelta, saltar(3)], 'avance', { ...libre, linea: 4 }],
    ['final', 'exploracion', [...resuelta, saltar(4)], 'cierre', siguiente],
    ['Presentación al empezar', 'presentacion', [], 'inicio', { ...libre, linea: 1 }],
    ['Presentación en la pausa', 'presentacion', [saltar(2)], 'pregunta', { ...libre, linea: 3 }],
    ['Presentación sin pausar', 'presentacion', [{ tipo: 'pausar-en-prediccion', valor: false }, saltar(2)], 'avance', { ...libre, linea: 3 }],
    ['Presentación reproduciendo', 'presentacion', [saltar(2), { tipo: 'reproducir' }], 'avance', { ...libre, linea: 3 }],
    ['Presentación al final', 'presentacion', [saltar(4)], 'cierre', siguiente],
    ['Autoevaluación', 'evaluacion', [], 'pregunta', falta],
    ['Autoevaluación con opción', 'evaluacion', [elegir], 'pregunta', lista],
    ['C3: sin opción, atrás', 'evaluacion', [saltar(0)], 'pregunta', { ...libre, linea: 1 }],
    ['C3: con opción, atrás', 'evaluacion', [elegir, saltar(0)], 'pregunta', lista],
    ['Autoevaluación resuelta', 'evaluacion', [elegir, comprobar], 'respuesta', { ...libre, linea: 3 }],
  ])('%s', (_, modo, acciones, fase, principal) => {
    const s = aplicar(abrir(modo), ...acciones);
    expect([faseDe(s), principalDe(s)]).toEqual([fase, principal]);
  });

  it('C7: la última de la cadena ofrece elegir otro caso', () => {
    const s = aplicar(abrir('presentacion', 'copia-fuera'), saltar(9));
    expect([faseDe(s), principalDe(s)]).toEqual(['cierre', { tipo: 'otro-caso' }]);
  });
});

describe('resolver y reintentar', () => {
  it('las cuatro acciones detienen la reproducción y mover el cursor no cambia la resolución', () => {
    const andando = aplicar(abrir('exploracion'), { tipo: 'reproducir' });
    for (const a of [elegir, { tipo: 'ver-explicacion' } as const])
      expect(reducir(andando, a).reproduciendo).toBe(false);
    const s = aplicar(andando, elegir, comprobar);
    for (const a of [{ tipo: 'reiniciar' }, { tipo: 'avanzar' }, { tipo: 'retroceder' }] as const)
      expect(reducir(s, a)).toMatchObject({ resolucion: 'comprobada', opcionElegida: 'o1' });
  });

  it('reproducir en la compuerta no hace nada', () => {
    const s = aplicar(abrir('exploracion'), saltar(2));
    expect(reducir(s, { tipo: 'reproducir' })).toBe(s);
  });

  it('C6: las pistas se piden de una en una hasta agotarlas y solo mientras está pendiente', () => {
    const pista: AccionSesion = { tipo: 'pedir-pista' };
    const s = aplicar(abrir('exploracion'), pista, pista, pista, pista);
    expect(s.pistas).toBe(3);
    const resuelta = reducir(s, { tipo: 'ver-explicacion' });
    expect(reducir(resuelta, pista)).toBe(resuelta);
  });

  it('reintentar limpia todo y deja el cursor en p*', () => {
    const s = aplicar(
      abrir('exploracion'), { tipo: 'pedir-pista' }, saltar(2), elegir, comprobar, saltar(4), { tipo: 'reproducir' },
      { tipo: 'reintentar' },
    );
    expect(s).toMatchObject({ resolucion: 'pendiente', opcionElegida: null, pistas: 0, cursor: 2, reproduciendo: false });
    expect(limite(s)).toBe(2);
  });

  it('cambiar de variante empieza limpio', () => {
    const s = aplicar(abrir('exploracion'), { tipo: 'pedir-pista' }, saltar(2), elegir, { tipo: 'variante', id: 'copia' });
    expect(s).toMatchObject({ cursor: 0, resolucion: 'pendiente', opcionElegida: null, pistas: 0 });
  });
});

describe('cambio de modo', () => {
  it('C4: Presentación conserva resolución, opción y pistas', () => {
    const s = aplicar(abrir('exploracion'), { tipo: 'pedir-pista' }, saltar(2), elegir, aModo('presentacion'));
    expect(s).toMatchObject({ cursor: 2, resolucion: 'pendiente', opcionElegida: 'o1', pistas: 1 });
    expect(reducir(s, aModo('exploracion'))).toMatchObject({ resolucion: 'pendiente', opcionElegida: 'o1', pistas: 1 });
  });

  it('al volver a Estudiar con el cursor pasado de p*, el resultado ya se vio', () => {
    const s = aplicar(abrir('presentacion'), saltar(3), aModo('exploracion'));
    expect(s).toMatchObject({ cursor: 3, resolucion: 'vista', opcionElegida: null });
  });

  it('entrar en autoevaluación deja p* sin responder y guarda el origen', () => {
    const s = aplicar(abrir('exploracion'), saltar(2), elegir, comprobar, saltar(4), aModo('evaluacion'));
    expect(s).toMatchObject({ cursor: 2, resolucion: 'pendiente', opcionElegida: null, pistas: 0 });
    expect(s.origen).toEqual({ varianteId: 'alias', cursor: 4, resolucion: 'comprobada', opcionElegida: 'o1', pistas: 0 });
  });

  it('C5: el origen se normaliza al crearlo', () => {
    const s = aplicar(abrir('presentacion'), saltar(3), aModo('evaluacion'));
    expect(s.origen).toMatchObject({ cursor: 3, resolucion: 'vista', opcionElegida: null });
  });
});

describe('volver a estudiar', () => {
  it.each([
    ['sin resolver', [{ tipo: 'pedir-pista' }, saltar(2), elegir] as AccionSesion[]],
    ['resuelto', [saltar(2), elegir, comprobar, saltar(4)] as AccionSesion[]],
  ])('con origen %s: lo restaura tal cual, aunque se cambie de versión', (_, antes) => {
    const origen = aplicar(abrir('exploracion'), ...antes);
    const s = aplicar(origen, aModo('evaluacion'), { tipo: 'variante', id: 'copia' }, elegir, comprobar, volver);
    expect(s).toEqual(origen);
    expect(aplicar(origen, aModo('evaluacion'), aModo('exploracion'))).toEqual(origen);
  });

  it('sin origen y sin resolver: la misma variante en p*, limpia', () => {
    const s = aplicar(abrir('evaluacion', 'copia'), elegir, saltar(0), volver);
    expect(s).toMatchObject({ modo: 'exploracion', varianteId: 'copia', cursor: 2, resolucion: 'pendiente', opcionElegida: null, origen: null });
  });

  it('sin origen y resuelto: conserva resolución y cursor', () => {
    const s = aplicar(abrir('evaluacion', 'copia'), elegir, comprobar, saltar(4), volver);
    expect(s).toMatchObject({ modo: 'exploracion', varianteId: 'copia', cursor: 4, resolucion: 'comprobada', opcionElegida: 'o1' });
  });

  it('fuera de la autoevaluación no hace nada', () => {
    for (const modo of ['exploracion', 'presentacion'] as const) {
      const s = abrir(modo);
      expect(reducir(s, volver)).toBe(s);
    }
  });
});

describe('explicarIndice', () => {
  const de = (capitulo: string, variante: string): string => {
    const paso = generarTraza(capitulo, variante).pasos[puntoPrediccion(capitulo, variante)]!;
    return explicarIndice(paso.operacion.detalle as DetalleIndice);
  };

  it.each([
    ['indices', 'primero', 'Hay tres elementos. El índice 0 señala el primero.'],
    ['referencias', 'alias', 'Hay tres elementos. El índice 1 señala el segundo.'],
    ['indices', 'ultimo', 'Hay tres elementos. El índice -1 cuenta desde el final y señala el tercero.'],
    ['indices', 'fuera', 'Hay tres elementos, en las posiciones 0, 1 y 2. No hay ninguno en el índice 3.'],
    ['indices', 'vacia', 'La lista no tiene elementos: ningún índice señala uno.'],
  ])('%s/%s', (c, v, frase) => {
    expect(de(c, v)).toBe(frase);
  });
});
