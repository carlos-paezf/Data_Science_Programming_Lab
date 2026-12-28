import { describe, expect, it } from 'vitest';
import { capitulos } from '../content';
import { ConfiguracionInvalida } from './errores';
import { formatear, resolverIndice } from './formato';
import { estadoEn, generarTraza, metricas, operacionEn, puntoPrediccion, trazarPrograma } from './traza';
import type { Estado, Instruccion } from './tipos';

// Transcrita de la matriz del apartado 2 de docs/diseno.md.
const matriz = [
  ['tipos', 'texto', 3, 1, '777', null],
  ['tipos', 'entero', 3, 1, '21', null],
  ['tipos', 'invalido', 2, 1, null, ['ValueError', 'L2', "invalid literal for int() with base 10: '7x'"]],
  ['indices', 'ultimo', 4, 2, 'Duitama', null],
  ['indices', 'primero', 4, 2, 'Tunja', null],
  ['indices', 'fuera', 3, 2, null, ['IndexError', 'L3', 'list index out of range']],
  ['indices', 'vacia', 3, 2, null, ['IndexError', 'L3', 'list index out of range']],
  ['referencias', 'alias', 4, 2, '[2, 0, 3]', null],
  ['referencias', 'copia', 4, 2, '[2, 1, 3]', null],
  ['referencias', 'alias-fuera', 3, 2, null, ['IndexError', 'L3', 'list assignment index out of range']],
  ['referencias', 'copia-fuera', 3, 2, null, ['IndexError', 'L3', 'list assignment index out of range']],
] as const;

const final = (c: string, v: string): Estado => {
  const t = generarTraza(c, v);
  return estadoEn(t, t.pasos.length);
};
const vars = (e: Estado) => Object.fromEntries(e.nombres.map((n) => [n.nombre, formatear(n.valor, 'repr')]));
const listas = (e: Estado) => Object.fromEntries(e.listas.map((l) => [l.id, formatear(l, 'repr')]));

describe('matriz de resultados', () => {
  it('cubre exactamente las 11 variantes', () => {
    // Los tres casos publicados; los demás tienen su matriz en tests/fixtures/matriz-dsp2.json.
    expect(capitulos.slice(0, 3).flatMap((c) => c.variantes.map((v) => `${c.id}/${v.id}`))).toEqual(
      matriz.map(([c, v]) => `${c}/${v}`),
    );
  });

  it.each(matriz)('%s/%s', (c, v, pasos, pEstrella, salida, error) => {
    const t = generarTraza(c, v);
    const fin = final(c, v);
    expect(t.pasos).toHaveLength(pasos);
    expect(puntoPrediccion(c, v)).toBe(pEstrella);
    expect(fin.salida).toEqual(salida === null ? [] : [salida]);
    expect(fin.excepcion && [fin.excepcion.clase, fin.excepcion.sentencia, fin.excepcion.mensaje]).toEqual(error);
    expect(t.pasos.map((p) => p.operacion.desenlace)).toEqual(
      t.pasos.map((_, n) => (error && n === pasos - 1 ? 'excepcion' : 'completada')),
    );
  });

  it('cuenta 6 impresiones y 5 excepciones', () => {
    // La cuenta es de los tres casos publicados; la fila de un caso nuevo no la cambia.
    const finales = matriz.filter(([c]) => ['tipos', 'indices', 'referencias'].includes(c)).map(([c, v]) => final(c, v));
    expect(finales.filter((e) => e.salida.length === 1)).toHaveLength(6);
    expect(finales.map((e) => e.excepcion?.clase).filter(Boolean).sort()).toEqual([
      'IndexError', 'IndexError', 'IndexError', 'IndexError', 'ValueError',
    ]);
  });

  it('deja el estado final relevante', () => {
    expect(vars(final('tipos', 'texto')).resultado).toBe("'777'");
    expect(vars(final('tipos', 'entero')).resultado).toBe('21');
    expect(vars(final('tipos', 'invalido'))).toEqual({ unidades: "'7x'" });
    expect(vars(final('indices', 'ultimo')).destino).toBe("'Duitama'");
    expect(vars(final('indices', 'fuera')).destino).toBeUndefined();
    expect(vars(final('indices', 'vacia')).destino).toBeUndefined();
    expect(listas(final('referencias', 'alias'))).toEqual({ A: '[2, 0, 3]' });
    expect(listas(final('referencias', 'copia'))).toEqual({ A: '[2, 1, 3]', B: '[2, 0, 3]' });
    expect(listas(final('referencias', 'alias-fuera'))).toEqual({ A: '[2, 1, 3]' });
    expect(listas(final('referencias', 'copia-fuera'))).toEqual({ A: '[2, 1, 3]', B: '[2, 1, 3]' });
  });
});

describe('índices', () => {
  const programa = (i: number): Instruccion[] => [
    { id: 'L1', op: 'asignar-lista', nombre: 'paradas', elementos: ['Tunja', 'Paipa', 'Duitama'] },
    { id: 'L2', op: 'asignar-literal', nombre: 'i', valor: i },
    { id: 'L3', op: 'leer-indice', destino: 'destino', lista: 'paradas', indice: 'i' },
    { id: 'L4', op: 'imprimir', nombre: 'destino' },
  ];

  it('-3 selecciona la primera celda y -4 falla sin dar la vuelta', () => {
    const tres = trazarPrograma('x', 'x', programa(-3));
    expect(vars(estadoEn(tres, 3)).destino).toBe("'Tunja'");
    const cuatro = trazarPrograma('x', 'x', programa(-4));
    expect(estadoEn(cuatro, 3).excepcion?.mensaje).toBe('list index out of range');
    expect(vars(estadoEn(cuatro, 3)).destino).toBeUndefined();
  });

  it('resolverIndice aplica -n <= i < n', () => {
    expect([-4, -3, -1, 0, 2, 3].map((i) => resolverIndice(3, i))).toEqual([null, 0, 2, 0, 2, null]);
    expect([-1, 0].map((i) => resolverIndice(0, i))).toEqual([null, null]);
  });
});

const todas = matriz.map(([c, v]) => [c, v] as const);

describe('invariantes', () => {
  it.each(todas)('%s/%s: determinista y congelada en profundidad', (c, v) => {
    const t = generarTraza(c, v);
    expect(generarTraza(c, v)).toEqual(t);
    const revisar = (x: unknown): void => {
      if (typeof x !== 'object' || x === null) return;
      expect(Object.isFrozen(x)).toBe(true);
      Object.values(x).forEach(revisar);
    };
    revisar(t);
  });

  it.each(todas)('%s/%s: una excepción conserva el estado previo', (c, v) => {
    const t = generarTraza(c, v);
    t.pasos.forEach((p, n) => {
      if (!p.estado.excepcion) return;
      expect({ ...p.estado, excepcion: null }).toEqual(estadoEn(t, n));
      expect(p.operacion.destino).toBeNull();
      expect(p.operacion.cambio).toBeNull();
      expect(n).toBe(t.pasos.length - 1);
    });
  });

  it.each(todas)('%s/%s: cada lista figura una vez y toda referencia existe', (c, v) => {
    for (const { estado } of generarTraza(c, v).pasos) {
      const ids = estado.listas.map((l) => l.id);
      expect(new Set(ids).size).toBe(ids.length);
      for (const n of estado.nombres) if (n.valor.tipo === 'ref') expect(ids).toContain(n.valor.lista);
    }
  });

  it('alias comparte identidad; copia crea otra aunque el contenido sea igual', () => {
    const ref = (e: Estado, nombre: string) => e.nombres.find((n) => n.nombre === nombre)!.valor;
    const alias = estadoEn(generarTraza('referencias', 'alias'), 2);
    expect(ref(alias, 'prueba')).toEqual(ref(alias, 'cupos'));
    expect(metricas(alias)).toEqual({ nombres: 2, listas: 1, impresiones: 0 });
    const copia = estadoEn(generarTraza('referencias', 'copia'), 2);
    expect(ref(copia, 'prueba')).not.toEqual(ref(copia, 'cupos'));
    expect(listas(copia)).toEqual({ A: '[2, 1, 3]', B: '[2, 1, 3]' });
  });

  it.each(['alias', 'copia'])('%s: retroceder de L3 a L2 restaura el 1 y los vínculos', (v) => {
    const t = generarTraza('referencias', v);
    const antes = estadoEn(t, 2);
    expect(listas(estadoEn(t, 3))).not.toEqual(listas(antes));
    expect(listas(antes).A).toBe('[2, 1, 3]');
    expect(estadoEn(t, 3).nombres).toEqual(antes.nombres);
  });

  it('estadoEn y operacionEn validan el paso', () => {
    const t = generarTraza('tipos', 'texto');
    expect(operacionEn(t, 0)).toBeNull();
    expect(operacionEn(t, 1)?.sentencia).toBe('L1');
    expect(estadoEn(t, 0)).toEqual({
      nombres: [], listas: [], tuplas: [], diccionarios: [], marco: null, salida: [], excepcion: null,
    });
    for (const p of [-1, 4, 1.5]) {
      expect(() => estadoEn(t, p)).toThrow(RangeError);
      expect(() => operacionEn(t, p)).toThrow(RangeError);
    }
  });

  it('una configuración inválida lanza ConfiguracionInvalida', () => {
    expect(() => generarTraza('nada', 'texto')).toThrow(ConfiguracionInvalida);
    expect(() => generarTraza('tipos', 'nada')).toThrow(ConfiguracionInvalida);
    expect(() => trazarPrograma('x', 'x', [{ id: 'L1', op: 'imprimir', nombre: 'z' }])).toThrow(ConfiguracionInvalida);
  });

  it('formatea como Python', () => {
    expect(formatear({ tipo: 'str', valor: '7' }, 'repr')).toBe("'7'");
    expect(formatear({ tipo: 'str', valor: '7' }, 'str')).toBe('7');
    expect(formatear({ tipo: 'ref', lista: 'A' }, 'repr')).toBe('lista A');
    expect(formatear({ id: 'A', elementos: [{ tipo: 'str', valor: 'a' }] }, 'str')).toBe("['a']");
  });
});

describe('narración', () => {
  it('sigue la escena 3.2 en alias', () => {
    const n = operacionEn(generarTraza('referencias', 'alias'), 3)!.narracion;
    expect(n.ocurrio).toBe('La posición 1 pasó de 1 a 0.');
    expect(n.porque).toBe('Ambos nombres apuntan a la lista A.');
    expect(n.siguiente).toBe('Ahora se imprimirá cupos.');
  });

  it('cambia con la variante', () => {
    const n = operacionEn(generarTraza('referencias', 'copia'), 3)!.narracion;
    expect(n.porque).toBe(
      'Solo prueba apunta a la lista B. La lista A no cambia. La copia es superficial: no duplica objetos anidados.',
    );
  });

  it.each(todas)('%s/%s: `siguiente` no anticipa resultados ni fallos', (c, v) => {
    const t = generarTraza(c, v);
    t.pasos.slice(0, -1).forEach((p) => {
      expect(p.operacion.narracion.siguiente).not.toMatch(/Error|fall|detuvo|777|\b21\b|Duitama"|\[2, 0, 3\]/);
    });
    const ultimo = t.pasos.at(-1)!;
    expect(ultimo.operacion.narracion.siguiente).toMatch(ultimo.estado.excepcion ? /se detuvo/ : /terminó/);
  });
});

describe('regresiones de la revisión', () => {
  it('R1-1: la razón del tipo int no vale para cualquier número sin comillas', () => {
    const porque = operacionEn(generarTraza('indices', 'ultimo'), 2)!.narracion.porque;
    expect(porque).toBe('-1 está escrito solo con signo y dígitos: es un entero (int).');
  });

  it('R1b-2: la razón del entero se deriva del valor', () => {
    const porque = (v: string) => operacionEn(generarTraza('indices', v), 2)!.narracion.porque;
    expect(porque('primero')).toBe('0 está escrito solo con dígitos: es un entero (int).');
    expect(porque('fuera')).toBe('3 está escrito solo con dígitos: es un entero (int).');
  });

  it('R1-4: el fallo nombra la variable que no se creó', () => {
    expect(operacionEn(generarTraza('tipos', 'invalido'), 2)!.narracion.cambio).toContain('No se creó resultado.');
    expect(operacionEn(generarTraza('indices', 'fuera'), 3)!.narracion.cambio).toContain('No se creó destino.');
    expect(operacionEn(generarTraza('indices', 'vacia'), 3)!.narracion.cambio).toContain('No se creó destino.');
  });

  it.each(todas)('R1-4: %s/%s: `accion` solo dice «Intentar» si la operación falla', (c, v) => {
    for (const { operacion } of generarTraza(c, v).pasos) {
      expect(operacion.accion.startsWith('Intentar ')).toBe(operacion.desenlace === 'excepcion');
    }
  });
});

describe('frase causal', () => {
  const frases = (c: string, v: string) => generarTraza(c, v).pasos.map((p) => p.operacion.narracion.frase);

  it.each(todas)('%s/%s: cada paso tiene una sola oración corta', (c, v) => {
    for (const f of frases(c, v)) {
      expect(f.length).toBeGreaterThan(20);
      expect(f.length).toBeLessThanOrEqual(110);
      expect(f.endsWith('.')).toBe(true);
      expect(f.slice(0, -1)).not.toMatch(/\. /);
    }
  });

  it('usa los valores del estado, también en los fallos', () => {
    expect(frases('tipos', 'invalido')[1]).toBe("int() no admite «x» en '7x', así que la línea 2 se detiene y no se crea resultado.");
    expect(frases('indices', 'vacia')[0]).toBe('Los corchetes crean la lista A, sin elementos, y paradas queda apuntando a ella.');
    expect(frases('indices', 'ultimo')[2]).toBe("El índice -1 cuenta desde el final: destino recibe 'Duitama', de la posición 2.");
    expect(frases('indices', 'fuera')[2]).toBe('Una lista de 3 elementos no tiene índice 3, así que no se crea destino.');
    expect(frases('referencias', 'alias')[2]).toBe('Como cupos y prueba comparten la lista A, la posición 1 pasa de 1 a 0 para ambos.');
    expect(frases('referencias', 'copia')[2]).toBe('Solo prueba apunta a la lista B: allí la posición 1 pasa de 1 a 0 y la lista A no cambia.');
    expect(frases('referencias', 'copia')[3]).toBe('print(cupos) lee la lista A, así que la salida muestra [2, 1, 3].');
  });

  it('distingue crear una lista con corchetes de consultar una posición', () => {
    for (const v of ['ultimo', 'vacia']) {
      expect(operacionEn(generarTraza('indices', v), 1)!.narracion.porque).toBe(
        'Aquí los corchetes crean una lista nueva. Detrás del nombre de una lista, consultan una posición.',
      );
    }
    expect(operacionEn(generarTraza('indices', 'ultimo'), 3)!.narracion.porque).toContain('consultan una posición: no crean');
  });
});

describe('correcciones de la primera revisión', () => {
  const narracion = (c: string, v: string, p: number) => operacionEn(generarTraza(c, v), p)!.narracion;

  it.each(['alias-fuera', 'copia-fuera'])('R1-01: %s dice «índice», no una variable i que no existe', (v) => {
    const n = narracion('referencias', v, 3);
    expect(n.porque).toContain('Los índices válidos van de -3 a 2.');
    expect(Object.values(n).join(' ')).not.toMatch(/\bi\b/);
    expect(narracion('indices', 'fuera', 3).porque).toContain('Los índices válidos van de -3 a 2. El último índice es 2, no 3.');
  });

  it('R1-02: solo habla de lista original cuando hay dos listas', () => {
    expect(narracion('referencias', 'alias', 3).siguiente).toBe('Ahora se imprimirá cupos.');
    expect(narracion('referencias', 'copia', 3).siguiente).toBe('Ahora se imprimirá la lista original.');
  });

  it('R1-04: la razón de print() corresponde al tipo impreso', () => {
    expect(narracion('tipos', 'texto', 3).porque).toBe('print() muestra un texto sin las comillas que lo delimitan.');
    expect(narracion('tipos', 'entero', 3).porque).toBe('print() muestra un entero con sus dígitos.');
    expect(narracion('referencias', 'alias', 4).porque).toBe(
      'print() muestra una lista tal como se escribe: entre corchetes y con comas.',
    );
  });
});
