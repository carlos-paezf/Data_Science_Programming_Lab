// DSP-2: las expectativas están escritas a mano a partir de los programas; ninguna sale del motor.
import { describe, expect, it } from 'vitest';
import { buscar, buscarCapitulo } from '../content/buscar';
import { listado } from '../content/listado';
import { alinear, definicionEn, validarComparacion } from './alineacion';
import { crearComparacion, ladosEn, reducirComparacion } from './comparacion';
import { ConfiguracionInvalida } from './errores';
import { contadorDe, principalDe } from './estudio';
import { formatear, formatearDiccionario, valorDeNombre } from './formato';
import { aplanar, esLineal, validarPrograma } from './programa';
import { comparacionDisponible, crearSesion, recorridoVisible, reducir, resuelta, type Sesion } from './sesion';
import type { Comparador, Estado, Instruccion, ModoId } from './tipos';
import { decisionEn, estadoEn, generarTraza, pasoDe, puntoPrediccion, siguienteDe, trazarPrograma } from './traza';

const lineas = (c: string, v: string) => generarTraza(c, v).pasos.map((p) => Number(p.operacion.sentencia.slice(1)));
const vueltas = (c: string, v: string) => generarTraza(c, v).pasos.map((p) => p.operacion.vuelta);
const ver = (e: Estado, nombre: string): string | undefined => {
  const valor = valorDeNombre(e, nombre);
  if (!valor) return undefined;
  if (valor.tipo === 'ref') return formatear(e.listas.find((l) => l.id === valor.lista)!, 'repr');
  if (valor.tipo === 'tuple') return formatear(e.tuplas.find((t) => t.id === valor.tupla)!, 'repr');
  if (valor.tipo === 'dict') return formatearDiccionario(e, e.diccionarios[0]!);
  return formatear(valor, 'repr');
};
const en = (c: string, v: string, paso: number) => estadoEn(generarTraza(c, v), paso);
const fin = (c: string, v: string) => en(c, v, generarTraza(c, v).pasos.length);
const sesion = (capituloId: string, varianteId: string, paso: number, modo: ModoId = 'presentacion'): Sesion =>
  reducir(crearSesion({ capituloId, varianteId, modo }), { tipo: 'saltar', paso });
const DEMORAS = ['mayor', 'mayor-igual', 'sin-datos'];
const PROMEDIO = ['varias', 'ninguna', 'un-cero'];

describe('secuencias de líneas y vueltas', () => {
  it.each([
    ['demoras', 'mayor', [1, 2, 3, 4, 5, 3, 4, 3, 4, 3, 4, 5, 3, 6]],
    ['demoras', 'mayor-igual', [1, 2, 3, 4, 5, 3, 4, 3, 4, 5, 3, 4, 5, 3, 6]],
    ['demoras', 'sin-datos', [1, 2, 3, 6]],
    ['promedio', 'varias', [1, 5, 6, 2, 4, 6, 7]],
    ['promedio', 'ninguna', [1, 5, 6, 2, 3, 6, 7]],
    ['promedio', 'un-cero', [1, 5, 6, 2, 4, 6, 7]],
    ['coordenadas', 'sur-vertical', [1, 2, 3, 4]],
    ['coordenadas', 'sede-ausente', [1, 2]],
    ['coordenadas', 'posicion-ausente', [1, 2, 3]],
  ])('%s/%s', (c, v, esperado) => {
    expect(lineas(c, v)).toEqual(esperado);
  });

  it('la vuelta cuenta desde 1 y la visita que agota el ciclo no tiene', () => {
    expect(vueltas('demoras', 'mayor')).toEqual([null, null, 1, 1, 1, 2, 2, 3, 3, 4, 4, 4, null, null]);
    expect(vueltas('demoras', 'sin-datos')).toEqual([null, null, null, null]);
  });

  it('el único paso didáctico es recibir, en la línea de la llamada', () => {
    for (const v of PROMEDIO)
      expect(generarTraza('promedio', v).pasos.flatMap((p) => (p.operacion.didactico ? [p.operacion.ordinal] : []))).toEqual([6]);
    for (const v of DEMORAS) expect(generarTraza('demoras', v).pasos.some((p) => p.operacion.didactico)).toBe(false);
  });

  it('listado da una fila por línea, con su sangría aparte', () => {
    expect(listado('demoras', 'mayor').map((l) => '    '.repeat(l.nivel) + l.codigo)).toEqual([
      'retrasos = [12, 8, 10, 15]', 'aceptados = []', 'for minutos in retrasos:', '    if minutos > 10:',
      '        aceptados.append(minutos)', 'print(aceptados)',
    ]);
    expect(listado('promedio', 'ninguna').map((l) => [l.numero, l.nivel, l.codigo])).toEqual([
      [1, 0, 'def promedio(datos):'], [2, 1, 'if not datos:'], [3, 2, 'return None'],
      [4, 1, 'return sum(datos) / len(datos)'], [5, 0, 'notas = []'], [6, 0, 'media = promedio(notas)'],
      [7, 0, 'print(media)'],
    ]);
    expect(listado('coordenadas', 'sur-vertical').map((l) => l.codigo)).toEqual([
      'sedes = {"N": (4, 7), "S": (2, 9)}', 'punto = sedes["S"]', 'valor = punto[1]', 'print(valor)',
    ]);
  });
});

describe('estado y ámbitos', () => {
  it('cada paso de demoras tiene sus valores, también al retroceder', () => {
    const A = '[]';
    const B = '[12]';
    const esperado = {
      mayor: [undefined, undefined, A, A, A, B, B, B, B, B, B, B, '[12, 15]', '[12, 15]', '[12, 15]'],
      'mayor-igual': [undefined, undefined, A, A, A, B, B, B, B, B, '[12, 10]', '[12, 10]', '[12, 10]',
        '[12, 10, 15]', '[12, 10, 15]', '[12, 10, 15]'],
    };
    for (const [v, aceptados] of Object.entries(esperado)) {
      let s = sesion('demoras', v, aceptados.length - 1);
      for (let p = aceptados.length - 1; p >= 0; p--, s = reducir(s, { tipo: 'retroceder' })) {
        expect(s.cursor).toBe(p);
        expect(ver(en('demoras', v, s.cursor), 'aceptados'), `${v}, paso ${p}`).toBe(aceptados[p]);
      }
    }
    expect(Array.from({ length: 15 }, (_, p) => ver(en('demoras', 'mayor', p), 'minutos'))).toEqual([
      undefined, undefined, undefined, '12', '12', '12', '8', '8', '10', '10', '15', '15', '15', '15', '15',
    ]);
  });

  it('retroceder desde cualquier paso de cualquier variante restaura estado y vínculos', () => {
    for (const c of ['coordenadas', 'demoras', 'promedio'])
      for (const v of buscarCapitulo(c).variantes) {
        const traza = generarTraza(c, v.id);
        const fotos = traza.pasos.map((_, p) => JSON.stringify(estadoEn(traza, p)));
        for (let p = traza.pasos.length; p > 0; p--) {
          const atras = reducir(sesion(c, v.id, p), { tipo: 'retroceder' });
          expect(JSON.stringify(estadoEn(traza, atras.cursor))).toBe(fotos[p - 1]);
        }
      }
  });

  it('append cambia la misma lista y no crea otra', () => {
    for (const { estado } of generarTraza('demoras', 'mayor').pasos.slice(1)) {
      expect(estado.listas.map((l) => l.id)).toEqual(['A', 'B']);
      expect(valorDeNombre(estado, 'aceptados')).toEqual({ tipo: 'ref', lista: 'B' });
    }
  });

  it('punto es la misma tupla que guarda sedes, no una copia', () => {
    for (const [v, tupla] of [['sur-vertical', 'T2'], ['norte-vertical', 'T1']] as const) {
      const e = fin('coordenadas', v);
      expect(valorDeNombre(e, 'punto')).toEqual({ tipo: 'tuple', tupla });
      expect(e.diccionarios[0]!.entradas).toEqual([{ clave: 'N', tupla: 'T1' }, { clave: 'S', tupla: 'T2' }]);
      expect(e.tuplas).toHaveLength(2);
    }
  });

  it('tras un fallo no se asigna nada', () => {
    const clave = fin('coordenadas', 'sede-ausente');
    expect(clave.excepcion).toEqual({ clase: 'KeyError', mensaje: "'E'", sentencia: 'L2' });
    expect(clave.nombres.map((n) => n.nombre)).toEqual(['sedes']);
    const posicion = fin('coordenadas', 'posicion-ausente');
    expect(posicion.excepcion).toEqual({ clase: 'IndexError', mensaje: 'tuple index out of range', sentencia: 'L3' });
    expect(posicion.nombres.map((n) => n.nombre)).toEqual(['sedes', 'punto']);
    expect(siguienteDe(generarTraza('coordenadas', 'sede-ausente'), 2)).toBeNull();
  });

  it('el ámbito local existe desde la llamada hasta que la línea recibe el valor', () => {
    const marco = (p: number) => en('promedio', 'varias', p).marco;
    const datos = { nombre: 'datos', valor: { tipo: 'ref', lista: 'A' } };
    expect([marco(1), marco(2)]).toEqual([null, null]);
    expect(marco(3)).toEqual({ funcion: 'promedio', nombres: [datos], devuelto: null });
    expect(marco(5)).toEqual({ funcion: 'promedio', nombres: [datos], devuelto: { tipo: 'float', valor: 4 } });
    expect(marco(6)).toBeNull();
    // datos y notas son la misma lista, y datos nunca existe fuera.
    expect(valorDeNombre(en('promedio', 'varias', 3), 'notas')).toEqual(datos.valor);
    expect(en('promedio', 'varias', 3).listas).toHaveLength(1);
    for (const { estado } of generarTraza('promedio', 'varias').pasos)
      expect(estado.nombres.map((n) => n.nombre)).not.toContain('datos');
    expect(ver(en('promedio', 'varias', 5), 'media')).toBeUndefined();
    expect(ver(en('promedio', 'varias', 6), 'media')).toBe('4.0');
    expect(ver(en('promedio', 'varias', 6), 'promedio')).toBe('función promedio(datos)');
  });

  it.each([['varias', '4.0'], ['ninguna', 'None'], ['un-cero', '0.0']])('%s imprime %s', (v, salida) => {
    expect(fin('promedio', v).salida).toEqual([salida]);
  });
});

const demoras = (retrasos: number[], operador: Comparador, umbral: number): Instruccion[] => [
  { id: 'L1', op: 'asignar-lista', nombre: 'retrasos', elementos: retrasos },
  { id: 'L2', op: 'asignar-lista', nombre: 'aceptados', elementos: [] },
  { id: 'L3', op: 'para', variable: 'minutos', lista: 'retrasos', cuerpo: [
    { id: 'L4', op: 'si', condicion: { clase: 'comparar', nombre: 'minutos', operador, umbral }, cuerpo: [
      { id: 'L5', op: 'agregar', lista: 'aceptados', elemento: 'minutos' }] }] },
  { id: 'L6', op: 'imprimir', nombre: 'aceptados' },
];
const conNotas = (notas: number[]): Instruccion[] => [
  { id: 'L1', op: 'definir', funcion: 'promedio', parametro: 'datos', cuerpo: [
    { id: 'L2', op: 'si', condicion: { clase: 'vacia', nombre: 'datos' }, cuerpo: [{ id: 'L3', op: 'devolver-none' }] },
    { id: 'L4', op: 'devolver-media', lista: 'datos' }] },
  { id: 'L5', op: 'asignar-lista', nombre: 'notas', elementos: notas },
  { id: 'L6', op: 'llamar', destino: 'media', funcion: 'promedio', argumento: 'notas' },
  { id: 'L7', op: 'imprimir', nombre: 'media' },
];
const salida = (programa: Instruccion[]) => trazarPrograma('x', 'x', programa).pasos.at(-1)!.estado.salida;

describe('otros datos', () => {
  it.each([
    [[10, 10, 11], '>', 10, '[11]'],
    [[10, 10, 11], '>=', 10, '[10, 10, 11]'],
    [[7, 8, 7, 9], '>', 7, '[8, 9]'],
  ] as const)('%j %s %i deja %s', (retrasos, operador, umbral, esperado) => {
    expect(salida(demoras([...retrasos], operador, umbral))).toEqual([esperado]);
  });

  it('la media de 3 y 4 es 3.5', () => {
    expect(salida(conNotas([3, 4]))).toEqual(['3.5']);
  });

  it('formatea float, None y la tupla de un elemento como Python', () => {
    expect(formatear({ tipo: 'float', valor: 4 }, 'str')).toBe('4.0');
    expect(formatear({ tipo: 'NoneType', valor: null }, 'repr')).toBe('None');
    expect(formatear({ id: 'T1', elementos: [{ tipo: 'int', valor: 4 }] }, 'repr')).toBe('(4,)');
    for (const valor of [1e16, 1e-5, Infinity, NaN])
      expect(() => formatear({ tipo: 'float', valor }, 'repr')).toThrow(ConfiguracionInvalida);
  });
});

describe('pausa', () => {
  it.each([
    ['coordenadas', 'sur-vertical', 1],
    ['demoras', 'mayor', 8],
    ['demoras', 'mayor-igual', 8],
    ['demoras', 'sin-datos', 2],
    ['promedio', 'varias', 3],
  ])('%s/%s se detiene tras el paso %i', (c, v, paso) => {
    expect(puntoPrediccion(c, v)).toBe(paso);
  });

  it('la visita cuenta también el paso que recibe', () => {
    expect(pasoDe(generarTraza('promedio', 'varias'), { linea: 'L6', visita: 2 })).toBe(6);
  });

  it.each([
    ['demoras', 'mayor', 'L3'],
    ['demoras', 'mayor', { linea: 'L3', visita: 6 }],
    ['demoras', 'sin-datos', 'L5'],
    ['promedio', 'varias', 'L6'],
    ['promedio', 'varias', 'L9'],
  ] as const)('%s/%s: %j es ambiguo o no existe', (c, v, punto) => {
    expect(() => pasoDe(generarTraza(c, v), punto)).toThrow(ConfiguracionInvalida);
  });
});

describe('validarPrograma', () => {
  const lista = { id: 'L1', op: 'asignar-lista', nombre: 'a', elementos: [1] } as const;
  const devuelve = { op: 'devolver-none' } as const;
  const define = (cuerpo: Instruccion[]): Instruccion => ({ id: 'L1', op: 'definir', funcion: 'f', parametro: 'x', cuerpo });
  const llama = (id: `L${number}`): Instruccion => ({ id, op: 'llamar', destino: 'r', funcion: 'f', argumento: 'a' });

  it.each<[string, Instruccion[]]>([
    ['el ciclo agrega a la lista que recorre', [lista, { id: 'L2', op: 'para', variable: 'x', lista: 'a', cuerpo: [
      { id: 'L3', op: 'agregar', lista: 'a', elemento: 'x' }] }]],
    ['ciclos anidados', [lista, { id: 'L2', op: 'para', variable: 'x', lista: 'a', cuerpo: [
      { id: 'L3', op: 'para', variable: 'y', lista: 'a', cuerpo: [] }] }]],
    ['return fuera de una función', [{ id: 'L1', ...devuelve }]],
    ['función que puede acabar sin return', [define([
      { id: 'L2', op: 'si', condicion: { clase: 'vacia', nombre: 'x' }, cuerpo: [{ id: 'L3', ...devuelve }] }])]],
    ['llamada antes de la definición', [llama('L1'), { id: 'L2', op: 'definir', funcion: 'f', parametro: 'x', cuerpo: [{ id: 'L3', ...devuelve }] }]],
    ['recursión', [define([llama('L2'), { id: 'L3', ...devuelve }])]],
    ['función dentro de un bloque', [lista, { id: 'L2', op: 'para', variable: 'x', lista: 'a', cuerpo: [
      { id: 'L3', op: 'definir', funcion: 'f', parametro: 'y', cuerpo: [{ id: 'L4', ...devuelve }] }] }]],
    ['claves repetidas', [{ id: 'L1', op: 'asignar-diccionario', nombre: 'd', entradas: [
      { clave: 'N', valores: [1] }, { clave: 'N', valores: [2] }] }]],
    ['identificadores fuera de orden', [{ ...lista, id: 'L2' }]],
    ['número decimal', [{ ...lista, elementos: [1.5] }]],
    ['entero no seguro', [{ id: 'L1', op: 'asignar-literal', nombre: 'n', valor: 2 ** 53 }]],
  ])('rechaza: %s', (_, programa) => {
    expect(() => validarPrograma(programa)).toThrow(ConfiguracionInvalida);
    expect(() => trazarPrograma('x', 'x', programa)).toThrow(ConfiguracionInvalida);
  });

  it('tampoco deja agregar a la lista recorrida por otro nombre', () => {
    const programa: Instruccion[] = [
      lista,
      { id: 'L2', op: 'compartir', destino: 'b', origen: 'a' },
      { id: 'L3', op: 'para', variable: 'x', lista: 'a', cuerpo: [{ id: 'L4', op: 'agregar', lista: 'b', elemento: 'x' }] },
    ];
    expect(() => trazarPrograma('x', 'x', programa)).toThrow(ConfiguracionInvalida);
  });

  it('aplanar recorre en orden de fuente y distingue los programas lineales', () => {
    const { instrucciones } = buscar('promedio', 'varias').variante;
    expect(aplanar(instrucciones).map((l) => [l.instruccion.id, l.nivel])).toEqual([
      ['L1', 0], ['L2', 1], ['L3', 2], ['L4', 1], ['L5', 0], ['L6', 0], ['L7', 0],
    ]);
    expect(esLineal(instrucciones)).toBe(false);
    expect(esLineal(buscar('coordenadas', 'sur-vertical').variante.instrucciones)).toBe(true);
  });
});

describe('decisión de la vuelta en curso', () => {
  const marco = { senales: { condicion: true, agregado: true } };
  const d = (numero: number, valor: number, resultado: boolean | null, estado: string) => ({
    ...marco,
    ciclo: 'en-vuelta',
    vueltas: numero,
    vuelta: {
      numero,
      nombre: 'minutos',
      valor: { tipo: 'int', valor },
      condicion: { expresion: `${valor} > 10`, resultado },
      agregado:
        estado === 'agregado' ? { estado, elementos: [{ lista: 'aceptados', valor: { tipo: 'int', valor } }] } : { estado },
    },
  });
  const antes = { ...marco, ciclo: 'sin-empezar', vueltas: 0, vuelta: null };
  const despues = { ...marco, ciclo: 'terminado', vueltas: 4, vuelta: null };
  it('solo cuenta lo ya ejecutado en esa vuelta', () => {
    const traza = generarTraza('demoras', 'mayor');
    expect(Array.from({ length: 15 }, (_, p) => decisionEn(traza, p))).toEqual([
      antes, antes, antes,
      d(1, 12, null, 'sin-decidir'), d(1, 12, true, 'todavia-no'), d(1, 12, true, 'agregado'),
      d(2, 8, null, 'sin-decidir'), d(2, 8, false, 'ninguno'),
      d(3, 10, null, 'sin-decidir'), d(3, 10, false, 'ninguno'),
      d(4, 15, null, 'sin-decidir'), d(4, 15, true, 'todavia-no'), d(4, 15, true, 'agregado'),
      despues, despues,
    ]);
  });
});

describe('recorrido visible, contador y acción principal', () => {
  it('con la predicción pendiente, el máximo no distingue variantes', () => {
    const maximo = (c: string, v: string) => recorridoVisible(sesion(c, v, 0, 'exploracion'));
    expect(DEMORAS.map((v) => maximo('demoras', v))).toEqual([16, 16, 16]);
    expect(PROMEDIO.map((v) => maximo('promedio', v))).toEqual([7, 7, 7]);
    for (const v of buscarCapitulo('coordenadas').variantes) expect(maximo('coordenadas', v.id)).toBe(4);
    expect([maximo('tipos', 'invalido'), maximo('indices', 'fuera'), maximo('referencias', 'alias-fuera')]).toEqual([3, 4, 4]);
  });

  it('resuelta, muestra el total real; con excepción conserva la cota', () => {
    const tras = (c: string, v: string) => reducir(sesion(c, v, 0, 'exploracion'), { tipo: 'ver-explicacion' });
    expect(DEMORAS.map((v) => recorridoVisible(tras('demoras', v)))).toEqual([14, 15, 4]);
    expect(recorridoVisible(tras('coordenadas', 'sede-ausente'))).toBe(4);
    expect(recorridoVisible(tras('indices', 'fuera'))).toBe(4);
  });

  it('en Presentación no hay nada que proteger; en Estudiar, solo responder resuelve', () => {
    expect([8, 9].map((p) => resuelta(sesion('demoras', 'mayor', p, 'exploracion')))).toEqual([false, false]);
    expect([8, 9].map((p) => resuelta(sesion('demoras', 'mayor', p)))).toEqual([true, true]);
  });

  it('el contador no dice cuántos pasos habrá', () => {
    const texto = (c: string, v: string, p: number) => contadorDe(sesion(c, v, p));
    expect(texto('demoras', 'mayor', 0)).toBe('Sin ejecutar · 6 líneas');
    expect(texto('demoras', 'mayor', 8)).toBe('Paso 8 · línea 3 · vuelta 3');
    expect(texto('demoras', 'mayor', 13)).toBe('Paso 13 · línea 3');
    expect(texto('coordenadas', 'sur-vertical', 2)).toBe('Línea 2 de 4');
    expect(texto('promedio', 'varias', 6)).toBe('Paso 6 · línea 6');
  });

  it('la acción principal nombra la línea que sigue en la traza', () => {
    const principal = (p: number) => principalDe(sesion('promedio', 'varias', p));
    expect(principal(1)).toEqual({ tipo: 'avanzar', linea: 5, vuelve: false });
    expect(principal(3)).toEqual({ tipo: 'avanzar', linea: 2, vuelve: false });
    expect(principal(5)).toEqual({ tipo: 'avanzar', linea: 6, vuelve: true });
    expect(principal(6)).toEqual({ tipo: 'avanzar', linea: 7, vuelve: false });
  });
});

describe('narración', () => {
  const narracion = (c: string, v: string, p: number) => generarTraza(c, v).pasos[p - 1]!.operacion.narracion;

  it('la llamada en curso no dice que se ejecutó, y el siguiente sale de la traza', () => {
    expect(narracion('promedio', 'varias', 3).ocurrio).toBe('La línea 6 llamó a promedio() y espera su resultado.');
    expect(narracion('promedio', 'varias', 3).siguiente).toBe('Ahora se ejecutará L2: if not datos:');
    expect(narracion('promedio', 'varias', 5).siguiente).toBe('Ahora la línea 6 recibirá lo que devolvió la función.');
    expect(narracion('promedio', 'varias', 6).ocurrio).toBe('La línea 6 recibió 4.0 y lo nombró media.');
    expect(narracion('demoras', 'mayor', 5).siguiente).toBe('Ahora se ejecutará L3: for minutos in retrasos:');
  });

  it('cada paso de DSP-2 tiene una sola oración causal corta', () => {
    for (const c of ['coordenadas', 'demoras', 'promedio'])
      for (const v of buscarCapitulo(c).variantes)
        for (const { operacion } of generarTraza(c, v.id).pasos) {
          const f = operacion.narracion.frase;
          expect(f.length, f).toBeLessThanOrEqual(110);
          expect(f.endsWith('.') && !f.slice(0, -1).includes('. '), f).toBe(true);
        }
  });
});

describe('comparación por momentos', () => {
  const abrir = (v: string, p: number) => crearComparacion(sesion('demoras', v, p));
  const vista = (c: ReturnType<typeof abrir>) => {
    const { izquierda, derecha } = ladosEn(c);
    return ([[c.izquierda, izquierda], [c.derecha, derecha]] as const).map(([traza, lado]) => {
      const e = estadoEn(traza, lado.paso);
      return [ver(e, 'aceptados'), e.salida.length, lado.omite];
    });
  };

  it('funde las dos ejecuciones por línea y vuelta', () => {
    const c = abrir('mayor', 9);
    expect(c.momentos.map((m) => m.sentencia)).toEqual(
      [1, 2, 3, 4, 5, 3, 4, 3, 4, 5, 3, 4, 5, 3, 6].map((n) => `L${n}`),
    );
    expect(c.momentos.map((m) => m.izquierda.omite)).toEqual(c.momentos.map((_, i) => i === 9));
    expect(c.momentos.some((m) => m.derecha.omite)).toBe(false);
  });

  it('en L5 de la vuelta 3 solo la segunda ha agregado el 10, sin salida en ninguna', () => {
    const c = reducirComparacion(abrir('mayor', 9), { tipo: 'saltar', paso: 10 });
    expect(c.momentos[9]).toMatchObject({ sentencia: 'L5', vuelta: 3 });
    expect(vista(c)).toEqual([['[12]', 0, true], ['[12, 10]', 0, false]]);
    expect(vista(reducirComparacion(c, { tipo: 'retroceder' }))).toEqual([['[12]', 0, false], ['[12]', 0, false]]);
  });

  it('abre en el momento del paso de origen, desde cualquiera de las dos', () => {
    expect(Array.from({ length: 15 }, (_, p) => abrir('mayor', p).cursor)).toEqual(
      [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 12, 13, 14, 15],
    );
    expect(Array.from({ length: 16 }, (_, p) => abrir('mayor-igual', p).cursor)).toEqual(Array.from({ length: 16 }, (_, p) => p));
    expect(abrir('mayor', 10).cursor).toBe(11);
  });

  it('vuelve a la tercera entrega y no pasa de los extremos', () => {
    const c = abrir('mayor', 14);
    expect(c.definicion.textoRetorno).toBe('Volver a la tercera entrega');
    expect(reducirComparacion(c, { tipo: 'volver-al-retorno' }).cursor).toBe(8);
    expect(reducirComparacion(c, { tipo: 'avanzar' })).toBe(c);
  });

  it('está disponible desde la condición del 10, resuelta, sin evaluación ni reproducción', () => {
    expect([8, 9].map((p) => comparacionDisponible(sesion('demoras', 'mayor', p)))).toEqual([false, true]);
    expect(comparacionDisponible(sesion('demoras', 'sin-datos', 4))).toBe(false);
    expect(comparacionDisponible({ ...sesion('demoras', 'mayor', 9), reproduciendo: true })).toBe(false);
    expect(comparacionDisponible({ ...sesion('demoras', 'mayor', 9), modo: 'evaluacion' })).toBe(false);
    expect(comparacionDisponible(sesion('demoras', 'mayor', 14, 'exploracion'))).toBe(false); // se detiene en la pausa
  });

  it('rechaza comparaciones sin definición o con puntos que no coinciden', () => {
    const { capitulo, variante } = buscar('demoras', 'mayor');
    expect(() => definicionEn({ ...capitulo, comparaciones: [] }, variante)).toThrow(ConfiguracionInvalida);
    const [a, b] = [generarTraza('demoras', 'mayor'), generarTraza('demoras', 'mayor-igual')];
    const definicion = capitulo.comparaciones![0]!;
    expect(() => validarComparacion(definicion, a, b, [8, 8])).not.toThrow();
    expect(() => validarComparacion(definicion, a, b, [9, 8]), 'desde no queda tras la pausa').toThrow(ConfiguracionInvalida);
    // La segunda visita de L5 es la vuelta 4 en un lado y la 3 en el otro.
    expect(() => validarComparacion({ ...definicion, retorno: { linea: 'L5', visita: 2 } }, a, b, [8, 8])).toThrow(ConfiguracionInvalida);
    expect(alinear(a, a)).toHaveLength(a.pasos.length);
  });
});

it('la traza de una variante se calcula una sola vez', () => {
  expect(generarTraza('demoras', 'mayor')).toBe(generarTraza('demoras', 'mayor'));
});
