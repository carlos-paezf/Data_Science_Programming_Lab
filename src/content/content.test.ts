import { describe, expect, it } from 'vitest';
import { ConfiguracionInvalida } from '../domain/errores';
import { estadoEn, generarTraza } from '../domain/traza';
import { capitulos, glosario, listado } from '.';

const todas = capitulos.flatMap((c) => c.variantes.map((v) => ({ nombre: `${c.id}/${v.id}`, c, v })));
const codigo = (c: string, v: string) => listado(c, v).map((l) => l.codigo);
// Lo escrito a mano vale para los tres casos publicados; las reglas generales, para todos.
const PUBLICADOS = ['tipos', 'indices', 'referencias'];
const publicadas = todas.filter((x) => PUBLICADOS.includes(x.c.id));

describe('contenido', () => {
  it('tiene los tres capítulos, títulos y predeterminadas', () => {
    expect(capitulos.slice(0, 3).map((c) => [c.id, c.titulo, c.variantePredeterminada])).toEqual([
      ['tipos', 'Tipos de datos', 'texto'],
      ['indices', 'Índices de una lista', 'ultimo'],
      ['referencias', 'Referencias y copias de listas', 'alias'],
    ]);
    for (const c of capitulos) expect(c.variantes[0]!.id).toBe(c.variantePredeterminada);
    expect(glosario.length).toBeGreaterThan(0);
    expect(Object.isFrozen(capitulos[0]!.variantes[0]!.prediccion)).toBe(true);
  });

  it('genera el código Python del encargo', () => {
    expect(codigo('tipos', 'texto')).toEqual(['unidades = "7"', 'resultado = unidades * 3', 'print(resultado)']);
    expect(codigo('tipos', 'invalido')).toEqual(['unidades = "7x"', 'resultado = int(unidades) * 3', 'print(resultado)']);
    expect(codigo('indices', 'ultimo')).toEqual([
      'paradas = ["Tunja", "Paipa", "Duitama"]', 'i = -1', 'destino = paradas[i]', 'print(destino)',
    ]);
    expect(codigo('indices', 'vacia')[0]).toBe('paradas = []');
    expect(codigo('referencias', 'alias')).toEqual(['cupos = [2, 1, 3]', 'prueba = cupos', 'prueba[1] = 0', 'print(cupos)']);
    expect(codigo('referencias', 'copia-fuera')).toEqual(['cupos = [2, 1, 3]', 'prueba = cupos.copy()', 'prueba[3] = 0', 'print(cupos)']);
    expect(() => listado('tipos', 'x')).toThrow(ConfiguracionInvalida);
  });

  it('usa posiciones variadas para la respuesta', () => {
    for (const c of capitulos) {
      const posiciones = c.variantes.map((v) => v.prediccion.opciones.findIndex((o) => o.correcta));
      expect(new Set(posiciones).size).toBeGreaterThan(1);
    }
  });

  it.each(todas)('$nombre: esperado, opciones y respuesta coherentes con la traza', ({ c, v }) => {
    const t = generarTraza(c.id, v.id);
    const fin = estadoEn(t, t.pasos.length);
    const p = v.prediccion;
    expect(p.esperado).toEqual({
      salida: fin.salida[0] ?? null,
      excepcion: fin.excepcion?.clase ?? null,
      listas: fin.listas.length,
    });
    expect(p.opciones.length).toBeGreaterThanOrEqual(3);
    expect(p.opciones.length).toBeLessThanOrEqual(4);
    expect(p.opciones.map((o) => o.id)).toEqual(p.opciones.map((_, n) => `o${n + 1}`));
    expect(new Set(p.opciones.map((o) => o.texto)).size).toBe(p.opciones.length);
    const correctas = p.opciones.filter((o) => o.correcta);
    expect(correctas).toHaveLength(1);
    expect(p.respuesta).toBe(correctas[0]!.texto);

    // La respuesta correcta nombra el resultado que calcula el motor, y ningún distractor lo comparte.
    const cumple = (texto: string): boolean => {
      if (c.id === 'tipos') {
        const r = fin.nombres.find((n) => n.nombre === 'resultado')?.valor;
        if (!r || r.tipo === 'ref') return texto === `resultado no se crea: hay ${fin.excepcion!.clase}`;
        return texto === `resultado recibe ${r.tipo === 'str' ? JSON.stringify(r.valor) : r.valor}, de tipo ${r.tipo}`;
      }
      if (c.id === 'indices')
        return fin.excepcion
          ? texto.startsWith('Ninguna: ') && texto.includes(fin.excepcion.clase)
          : texto.endsWith(` celda, la de "${fin.salida[0]}"`);
      if (c.id !== 'referencias') {
        // Otros casos: la correcta nombra la excepción, o el último valor que produce el programa.
        if (fin.excepcion) return texto.includes(fin.excepcion.clase);
        const ultimo = fin.nombres.at(-1)!.valor;
        return texto.includes(fin.salida.at(-1) ?? String(ultimo.tipo === 'ref' ? '' : ultimo.valor));
      }
      if (fin.excepcion) return texto.startsWith(`No, se detiene con ${fin.excepcion.clase}`);
      return fin.salida[0] === '[2, 1, 3]'
        ? texto === 'No, cupos seguirá en [2, 1, 3]: la escritura llega a una lista distinta'
        : texto.startsWith(`Sí, cupos quedará en ${fin.salida[0]}`);
    };
    expect(p.opciones.filter((o) => cumple(o.texto))).toEqual(correctas);
  });

  it.each(todas)('$nombre: ningún texto previo a la respuesta nombra excepción ni resultado', ({ c, v }) => {
    const p = v.prediccion;
    const visible = [
      c.invitacion, c.situacion, v.consigna, p.pregunta, p.evidenciaVisible, ...p.pistas,
      v.etiqueta, v.etiquetaNeutra, v.proposito, ...c.ayudaDocente,
    ].join(' ');
    expect(visible).not.toContain(p.respuesta);
    expect(visible).not.toMatch(
      /777|7x7x|\b21\b|Error|excepci|falla|se detiene|Tunja|Paipa|Duitama|\[2, 0, 3\]|dos listas|hay una lista|una sola lista|repite|no convertible/i,
    );
    const notas = Object.values(v.anotaciones).join(' ');
    expect(notas).not.toMatch(/777|\b21\b|Error|falla|Duitama|\[2,/);
  });

  it.each(todas)('$nombre: datos previstos son solo literales y la pausa es la del diseño', ({ c, v }) => {
    const literales = v.instrucciones.flatMap((i) => (i.op === 'asignar-literal' || i.op === 'asignar-lista' ? [i.nombre] : []));
    const esperados = ({ tipos: ['unidades'], indices: ['paradas', 'i'], referencias: ['cupos'] } as Record<string, string[]>)[c.id] ?? literales;
    expect(v.datosPrevistos.map((d) => d.nombre)).toEqual(esperados);
    if (PUBLICADOS.includes(c.id)) expect(v.prediccion.pausaTras).toBe(c.id === 'tipos' ? 'L1' : 'L2');
    // Siempre queda al menos la línea que se predice.
    expect(v.instrucciones.findIndex((i) => i.id === v.prediccion.pausaTras)).toBeGreaterThanOrEqual(0);
    expect(v.instrucciones.at(-1)!.id).not.toBe(v.prediccion.pausaTras);
  });
});

describe('regresiones de la revisión', () => {
  it('R1-2: la regla del último índice excluye la lista vacía', () => {
    const textos = [
      glosario.find((g) => g.termino === 'Longitud')!.definicion,
      capitulos.find((c) => c.id === 'indices')!.ampliacion.errorFrecuente,
    ];
    for (const t of textos) {
      expect(t).toMatch(/n ≥ 1|no está vacía/);
      expect(t).toMatch(/vacía no tiene índices válidos/);
    }
  });
});

const variante = (c: string, v: string) => todas.find((x) => x.nombre === `${c}/${v}`)!.v;

describe('contrato 1.1', () => {
  // Literales congelados: cambiar el orden de las variantes no puede cambiar su versión.
  it.each([
    ['tipos', 'texto', '01', 'Texto "7"'],
    ['tipos', 'invalido', '02', 'int() con "7x"'],
    ['tipos', 'entero', '03', 'int() con "7"'],
    ['indices', 'ultimo', '01', 'Índice -1'],
    ['indices', 'vacia', '02', 'Lista vacía, índice -1'],
    ['indices', 'fuera', '03', 'Índice 3'],
    ['indices', 'primero', '04', 'Índice 0'],
    ['referencias', 'alias-fuera', '01', 'Asignación directa, índice 3'],
    ['referencias', 'copia', '02', 'Copia con copy(), índice 1'],
    ['referencias', 'alias', '03', 'Asignación directa, índice 1'],
    ['referencias', 'copia-fuera', '04', 'Copia con copy(), índice 3'],
  ])('%s/%s es la versión %s', (c, v, version, etiqueta) => {
    expect(variante(c, v)).toMatchObject({ version, etiqueta, etiquetaNeutra: `Versión ${Number(version)}` });
  });

  it('las versiones son únicas en su capítulo', () => {
    for (const c of capitulos) expect(new Set(c.variantes.map((v) => v.version)).size).toBe(c.variantes.length);
  });

  it('genera las consignas y preguntas desde los datos del programa', () => {
    expect(publicadas.map(({ v }) => v.consigna)).toEqual([
      '¿Qué hace el asterisco cuando unidades vale "7"?',
      '¿Qué sucede al aplicar int() a "7" antes de multiplicar?',
      '¿Qué sucede al aplicar int() a "7x" antes de multiplicar?',
      '¿Qué ocurre al consultar paradas[-1] en esta lista?',
      '¿Qué ocurre al consultar paradas[0] en esta lista?',
      '¿Qué ocurre al consultar paradas[3] en esta lista?',
      '¿Qué ocurre al consultar paradas[-1] en una lista sin elementos?',
      'Con prueba = cupos, ¿cambia cupos al ejecutar prueba[1] = 0?',
      'Con prueba = cupos.copy(), ¿cambia cupos al ejecutar prueba[1] = 0?',
      'Con prueba = cupos, ¿cambia cupos al ejecutar prueba[3] = 0?',
      'Con prueba = cupos.copy(), ¿cambia cupos al ejecutar prueba[3] = 0?',
    ]);
    const celda = (i: number) => `Con i = ${i}, ¿qué celda leerá la línea 3, si lee alguna?`;
    const cupos = 'Si ejecutamos la línea 3, ¿cambiará cupos? Elige el resultado y su razón.';
    expect(publicadas.map(({ v }) => v.prediccion.pregunta)).toEqual([
      '¿Qué sucede al aplicar * 3 a "7"? Indica el tipo y el valor, si los hay.',
      '¿Qué sucede al aplicar int() antes de multiplicar?',
      '¿Qué sucede al aplicar int() antes de multiplicar?',
      celda(-1), celda(0), celda(3), celda(-1),
      cupos, cupos, cupos, cupos,
    ]);
    for (const { c, v } of todas.filter((x) => x.c.id === 'indices')) {
      expect(c.id).toBe('indices');
      expect(v.prediccion.pistas).toContain(
        'La primera posición tiene índice 0. Los índices negativos cuentan desde el final.',
      );
    }
  });

  it.each([
    ['indices', ['ultimo', 'primero', 'fuera']],
    ['referencias', ['alias', 'copia']],
    ['referencias', ['alias-fuera', 'copia-fuera']],
  ] as const)('%s %j comparten las cuatro opciones', (c, ids) => {
    const textos = ids.map((id) => variante(c, id).prediccion.opciones.map((o) => o.texto).sort());
    for (const t of textos) expect(t).toEqual(textos[0]);
  });

  it('las hermanas de referencias cambian el orden y cada opción explica su propia causa', () => {
    for (const [a, b] of [['alias', 'copia'], ['alias-fuera', 'copia-fuera']] as const) {
      const [x, y] = [a, b].map((id) => variante('referencias', id).prediccion.opciones);
      expect(x!.map((o) => o.texto)).not.toEqual(y!.map((o) => o.texto));
      for (const o of x!) expect(y!.find((p) => p.texto === o.texto)!.explicacion).not.toBe(o.explicacion);
    }
  });

  it('las opciones de la lista vacía empiezan igual y las de tipos tienen las mismas formas', () => {
    for (const o of variante('indices', 'vacia').prediccion.opciones) expect(o.texto).toMatch(/^Ninguna: /);
    for (const v of capitulos[0]!.variantes) {
      const formas = v.prediccion.opciones.map((o) => o.texto.replace(/"(777|7x7x7x)"/, 'repetido'));
      expect(formas.sort()).toEqual([
        'resultado no se crea: hay ValueError',
        'resultado recibe "21", de tipo str',
        'resultado recibe 21, de tipo int',
        'resultado recibe repetido, de tipo str',
      ]);
    }
  });

  // T5: `ensayo` desaparece (lo cubre `cierre.siguiente`). T10: comparan las cuatro de referencias.
  it('solo las cuatro de referencias ofrecen comparación', () => {
    expect(publicadas.filter((x) => x.v.comparacion).map((x) => [x.v.id, x.v.comparacion!.con])).toEqual([
      ['alias', 'copia'],
      ['copia', 'alias'],
      ['alias-fuera', 'copia-fuera'],
      ['copia-fuera', 'alias-fuera'],
    ]);
  });

  it.each(todas)('$nombre: tiene comprobación, sin el resultado', ({ v }) => {
    // Se comprueba ejecutando la línea que sigue a la pausa.
    expect(v.prediccion.comprobacion).toMatch(new RegExp(`^Ejecuta la línea ${Number(v.prediccion.pausaTras.slice(1)) + 1}[ ,]`));
    expect(v.prediccion.comprobacion).not.toMatch(/777|\b21\b|Error|Duitama|\[2,/);
  });
});

describe('correcciones de la primera revisión', () => {
  it('R1-03: la comprobación de "7x" mira la excepción y que resultado no aparece', () => {
    expect(variante('tipos', 'invalido').prediccion.comprobacion).toBe(
      'Ejecuta la línea 2, mira la excepción y comprueba que resultado no aparece en memoria.',
    );
  });

  it('las opciones de tipos contestan por toda la L2', () => {
    for (const v of capitulos[0]!.variantes)
      for (const o of v.prediccion.opciones)
        expect(o.texto).toMatch(/^resultado (recibe \S+, de tipo (int|str)|no se crea: hay ValueError)$/);
  });

  it.each(todas)('R2-3: $nombre: las opciones tienen longitudes comparables', ({ v }) => {
    const largos = v.prediccion.opciones.map((o) => o.texto.length);
    expect(Math.max(...largos) / Math.min(...largos)).toBeLessThanOrEqual(1.25);
  });

  it.each(['indices/fuera', 'referencias/alias-fuera', 'referencias/copia-fuera'])(
    'R2-3: %s: la correcta no es la más larga ni la más corta',
    (nombre) => {
      const { opciones } = todas.find((x) => x.nombre === nombre)!.v.prediccion;
      const correcta = opciones.find((o) => o.correcta)!.texto.length;
      const otras = opciones.filter((o) => !o.correcta).map((o) => o.texto.length);
      expect(correcta).toBeLessThanOrEqual(Math.max(...otras));
      expect(correcta).toBeGreaterThanOrEqual(Math.min(...otras));
    },
  );
});

describe('contrato 1.2', () => {
  // C7
  it.each(capitulos)('$id: la cadena «siguiente» recorre cada variante una vez y termina', (c) => {
    const visitadas: string[] = [];
    let id: string | undefined = c.variantePredeterminada;
    while (id && !visitadas.includes(id)) {
      visitadas.push(id);
      id = variante(c.id, id).cierre.siguiente?.varianteId;
    }
    expect(id).toBeUndefined();
    expect([...visitadas].sort()).toEqual(c.variantes.map((v) => v.id).sort());
  });

  // C2: la salida esperada la contrasta `npm run verify:python` con CPython.
  it.each(todas)('$nombre: el reto tiene una sola opción correcta', ({ v }) => {
    const { opciones, codigo: lineas, esperado } = v.transferencia;
    expect(opciones.filter((o) => o.correcta)).toHaveLength(1);
    expect(opciones.map((o) => o.id)).toEqual(opciones.map((_, n) => `o${n + 1}`));
    expect(new Set(opciones.map((o) => o.texto)).size).toBe(opciones.length);
    expect(lineas.length).toBeGreaterThan(0);
    expect(esperado).not.toBe('');
    // Sin hueco, cada opción es una salida posible: la marcada como correcta es la que imprime CPython.
    // Con hueco, `verify:python` ejecuta el programa con cada opción.
    if (!lineas.some((l) => l.includes('___')))
      expect(opciones.filter((o) => o.texto === esperado)).toEqual(opciones.filter((o) => o.correcta));
  });
});
