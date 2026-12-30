// Apartados 1 a 4 de docs/diseno-2.1.md, por datos: todo el catálogo y el banco, también lo que se añada.
import { describe, expect, it } from 'vitest';
import { capitulos as banco } from '../../e2e/banco/capitulos';
import { capitulos, type Capitulo } from '../content';
import { validarCapitulo } from './capitulo';
import { faseDe } from './estudio';
import { explicacionDe, textoDe } from './explicacion';
import { formatear } from './formato';
import { crearSesion, reducir, type AccionSesion, type Sesion } from './sesion';
import type { Estado, Valor } from './tipos';
import { aplanar } from './programa';
import { generarTraza, pasoDe, puntoPrediccion, trazarPrograma } from './traza';

const publicadas = capitulos.flatMap((c) => c.variantes.map((v) => [c.id, v.id, c, v] as const));
const todas = [...capitulos, ...banco].flatMap((c) => c.variantes.map((v) => [c.id, v.id, v] as const));

describe.each(publicadas)('%s/%s en Presentación', (capituloId, varianteId) => {
  const { pasos } = generarTraza(capituloId, varianteId);
  const inicio = crearSesion({ capituloId, varianteId });

  it('solo pasa por inicio, avance y cierre, se llegue como se llegue', () => {
    const esperada = (s: Sesion) => (s.cursor === 0 ? 'inicio' : s.cursor === pasos.length ? 'cierre' : 'avance');
    const revisar = (s: Sesion, ...acciones: AccionSesion[]): Sesion =>
      acciones.reduce((antes, a) => {
        const n = reducir(antes, a);
        expect(faseDe(n), `${a.tipo} → ${n.cursor}`).toBe(esperada(n));
        return n;
      }, s);
    expect(faseDe(inicio)).toBe('inicio');
    for (let p = 0; p <= pasos.length; p += 1)
      revisar(inicio, { tipo: 'saltar', paso: p }, { tipo: 'reproducir' }, { tipo: 'pausar' }, { tipo: 'retroceder' }, { tipo: 'avanzar' });
    for (const valor of [0.5, 1, 2] as const) {
      let s = revisar(inicio, { tipo: 'velocidad', valor }, { tipo: 'reproducir' });
      while (s.reproduciendo) s = revisar(s, { tipo: 'tic' });
      expect(s.cursor).toBe(pasos.length);
    }
    // Desde una pregunta abierta de cada práctica.
    for (const modo of ['exploracion', 'evaluacion'] as const) {
      const abierta = reducir(crearSesion({ capituloId, varianteId, modo }), { tipo: 'saltar', paso: 99 });
      expect(faseDe(abierta)).toBe('pregunta');
      revisar(abierta, { tipo: 'modo', id: 'presentacion' }, { tipo: 'avanzar' }, { tipo: 'retroceder' });
    }
  });

  it('hay explicación en cada paso menos el 0, con el matiz solo donde se declara', () => {
    expect(explicacionDe(capituloId, varianteId, 0)).toBeNull();
    expect(explicacionDe(capituloId, varianteId, pasos.length + 1)).toBeNull();
    const { demostracion } = capitulos.find((c) => c.id === capituloId)!.variantes.find((v) => v.id === varianteId)!;
    const conMatiz = demostracion ? pasoDe(generarTraza(capituloId, varianteId), demostracion.tras) : null;
    pasos.forEach(({ operacion: { narracion: n } }, i) => {
      const e = explicacionDe(capituloId, varianteId, i + 1)!;
      expect(e).toMatchObject({ frase: n.frase, memoria: n.memoria });
      expect([n.razon, null]).toContain(e.razon);
      expect(e.consola.startsWith(n.consola)).toBe(true);
      expect(e.matiz).toBe(i + 1 === conMatiz ? demostracion!.texto : null);
      const partes = [e.frase, e.razon, e.matiz, `Memoria: ${e.memoria}`, `Salida: ${e.consola}`].filter(Boolean);
      expect(textoDe(e)).toBe(partes.join(' '));
    });
  });
});

const nombresDe = (e: Estado) => new Map([...e.nombres, ...(e.marco?.nombres ?? [])].map((v) => [v.nombre, v.valor]));
const listasDe = (e: Estado) => new Map(e.listas.map((l) => [l.id, formatear(l, 'repr')]));
const escalar = (v: Valor) => (v.tipo === 'str' || v.tipo === 'int' || v.tipo === 'float' || v.tipo === 'NoneType' ? formatear(v, 'repr') : null);
/** La frase ya lo dice: no llevan razón aparte. */
const SIN_RAZON = ['asignar-escalar', 'crear-lista', 'crear-diccionario', 'compartir', 'copiar', 'definir', 'agotar', 'importar'];

describe.each(todas)('%s/%s: razón, memoria y salida', (capituloId, varianteId, v) => {
  const traza = trazarPrograma(capituloId, varianteId, v.instrucciones);

  it('dicen lo que cambia entre un estado y el siguiente, sin adelantarse', () => {
    let antes = traza.inicial;
    for (const { operacion, estado } of traza.pasos) {
      const { razon, memoria, consola, frase } = operacion.narracion;
      const d = operacion.detalle;
      const paso = `paso ${operacion.ordinal}: ${memoria} | ${consola}`;

      const igualdad = d.clase === 'comparar' && d.valor.valor === d.umbral;
      const sinRazon = SIN_RAZON.includes(d.clase) || (d.clase === 'comparar' && !igualdad);
      if (sinRazon) expect(razon, paso).toBeNull();
      else if (d.clase !== 'repetir-texto') expect(razon, paso).toBeTruthy();
      expect(razon, paso).not.toBe(frase);

      const nuevas = estado.salida.slice(antes.salida.length);
      // La frase va en un renglón: los de una serie se separan con «;» y sin el relleno de las columnas.
      if (nuevas.length) for (const x of nuevas) expect(consola, paso).toContain(x.includes('\n') ? x.split('\n').map((r) => r.replace(/ {2,}/g, ' ')).join('; ') : x);
      else if (antes.salida.length) for (const x of antes.salida) expect(consola, paso).toContain(x);
      else expect(consola, paso).toMatch(/^sigue vacía\./);

      const previos = nombresDe(antes);
      const ahora = nombresDe(estado);
      let cambios = 0;
      for (const [nombre, valor] of ahora) {
        const previo = previos.get(nombre);
        if (previo && JSON.stringify(previo) === JSON.stringify(valor)) continue;
        cambios += 1;
        expect(memoria, paso).toContain(nombre);
        if (previo) for (const x of [previo, valor]) expect(memoria, paso).toContain(escalar(x)!);
      }
      for (const nombre of previos.keys())
        if (!ahora.has(nombre)) {
          cambios += 1;
          expect(memoria, paso).toMatch(new RegExp(`${nombre} ya no existe`));
        }
      const listas = listasDe(antes);
      for (const [id, contenido] of listasDe(estado)) {
        if (listas.get(id) === contenido) continue;
        cambios += 1;
        // La lista que sale de `*` la escribe la frase; la memoria dice cuál es y de cuántos elementos.
        expect(d.clase === 'repetir-lista' ? frase : memoria, paso).toContain(contenido);
        if (listas.has(id)) expect(memoria, paso).toContain(listas.get(id)!);
      }
      const devuelve = estado.marco?.devuelto && !antes.marco?.devuelto;
      if (devuelve) expect(memoria, paso).toContain(formatear(estado.marco!.devuelto!, 'repr'));
      else if (!cambios) expect(memoria, paso).toMatch(/sin cambios|no existe|no cambia|sigue en/);

      // Toda lista escrita es la de uno de los dos estados.
      const vistas = new Set([...listas.values(), ...listasDe(estado).values(), ...estado.salida, ...estado.salida.flatMap((x) => x.match(/\[[^\]]*\]/g) ?? [])]);
      for (const [escrita] of `${memoria} ${consola}`.matchAll(/\[[^\]]*\]/g)) expect(vistas, paso).toContain(escrita);
      antes = estado;
    }
  });
});

describe('P15: demostracion', () => {
  const base = capitulos.find((c) => c.id === 'indices')!;
  const [v, ...resto] = base.variantes;
  const con = (demostracion: NonNullable<(typeof v & object)['demostracion']>): Capitulo => ({
    ...base,
    variantes: [{ ...v!, demostracion }, ...resto],
  });

  it('admite un punto existente y posterior a la pausa', () => {
    expect(() => validarCapitulo(con({ tras: 'L3', texto: 'El número es la posición.' }))).not.toThrow();
  });

  it.each([
    ['L3', '  ', /necesita un texto/],
    ['L2', 'x', /posterior a la pausa/],
    ['L1', 'x', /posterior a la pausa/],
    ['L9', 'x', /demostracion: Punto ausente/],
  ] as const)('rechaza %s con «%s»', (tras, texto, motivo) => {
    expect(() => validarCapitulo(con({ tras, texto }))).toThrow(motivo);
  });
});

describe('revisión de las explicaciones: reglas por clase de operación', () => {
  const de = (c: string, v: string, p: number) => explicacionDe(c, v, p)!;

  it.each([
    ['varias', '12 es la suma de datos y 3, su cantidad; / da siempre un número con decimales.'],
    ['un-cero', '0 es la suma de datos y 1, su cantidad; / da siempre un número con decimales.'],
  ])('al dividir (%s), la razón dice de dónde salen los números', (v, razon) => {
    expect(de('promedio', v, 5).razon).toBe(razon);
    if (v === 'varias') expect(de('promedio', v, 5).matiz).toBeNull();
  });

  it('al escribir fuera de rango, la memoria dice que ninguna lista cambia', () => {
    expect(de('referencias', 'copia-fuera', 3).memoria).toBe('ninguna lista cambia: A sigue en [2, 1, 3] y B en [2, 1, 3].');
    expect(de('referencias', 'alias-fuera', 3).memoria).toBe('la lista A sigue en [2, 1, 3].');
  });

  it('una clave que falta no habla de posiciones', () => {
    expect(de('coordenadas', 'sede-ausente', 2).razon).toBe("Es un KeyError: las claves de sedes son 'N' y 'S', y Python no elige otra.");
  });

  it('con índice no negativo se nombran las posiciones; con negativo, el rango completo', () => {
    expect(de('coordenadas', 'posicion-ausente', 3).razon).toBe('Es un IndexError: punto tiene las posiciones 0 y 1; los índices válidos van de -2 a 1.');
    expect(de('indices', 'fuera', 3).razon).toBe('Es un IndexError: paradas tiene las posiciones 0, 1 y 2; los índices válidos van de -3 a 2.');
    expect(de('referencias', 'copia-fuera', 3).razon).toBe(
      'Es un IndexError: los índices válidos van de -3 a 2, y asignar por índice no añade elementos.',
    );
    const lejos = trazarPrograma('x', 'y', [
      { id: 'L1', op: 'asignar-lista', nombre: 'a', elementos: ['x', 'z'] },
      { id: 'L2', op: 'asignar-literal', nombre: 'i', valor: -3 },
      { id: 'L3', op: 'leer-indice', destino: 'v', lista: 'a', indice: 'i' },
      { id: 'L4', op: 'imprimir', nombre: 'v' },
    ]).pasos[2]!.operacion.narracion.razon;
    expect(lejos).toBe('Es un IndexError: los índices válidos van de -2 a 1.');
  });

  it('el índice negativo solo añade la cuenta', () => {
    expect(de('indices', 'ultimo', 3).razon).toBe('3 + (-1) = 2: la longitud más el índice da la posición.');
  });

  it('al mostrar un float, la razón da su escritura en español', () => {
    expect(de('promedio', 'varias', 7).razon).toBe('print() muestra 4.0 con punto (en español, 4,0).');
    expect(de('promedio', 'un-cero', 7).razon).toBe('print() muestra 0.0 con punto (en español, 0,0).');
  });

  it('not dice lo contrario', () => {
    expect(de('promedio', 'varias', 4).razon).toBe('Una lista con elementos cuenta como verdadera, y not da lo contrario: falso.');
    expect(de('promedio', 'ninguna', 4).razon).toBe('Una lista sin elementos cuenta como falsa, y not da lo contrario: verdadero.');
  });

  it.each(publicadas)('%s/%s: una razón ya dada no se repite, salvo en la operación preguntada', (c, v) => {
    const { pasos } = generarTraza(c, v);
    const dadas = new Set<string>();
    pasos.forEach(({ operacion: { narracion: { razon } } }, i) => {
      const repetida = razon !== null && dadas.has(razon) && i !== puntoPrediccion(c, v);
      expect(de(c, v, i + 1).razon, `paso ${i + 1}`).toBe(repetida ? null : razon);
      if (razon) dadas.add(razon);
    });
  });

  it.each(publicadas)('%s/%s: tras una excepción dice qué líneas quedan sin ejecutar', (c, v, _, variante) => {
    const { pasos } = generarTraza(c, v);
    pasos.forEach(({ estado }, i) => {
      const { consola } = de(c, v, i + 1);
      if (!estado.excepcion) return expect(consola).not.toContain('se detiene aquí');
      const visitadas = new Set(pasos.map((p) => p.operacion.sentencia));
      const faltan = aplanar(variante.instrucciones).map((l) => l.instruccion.id).filter((id) => !visitadas.has(id)).map((id) => id.slice(1));
      const resto = !faltan.length
        ? '.'
        : faltan.length === 1
          ? `: la línea ${faltan[0]} no se ejecuta.`
          : `: las líneas ${faltan.slice(0, -1).join(', ')} y ${faltan.at(-1)} no se ejecutan.`;
      expect(consola).toBe(`sigue vacía. El programa se detiene aquí${resto}`);
    });
  });
});
