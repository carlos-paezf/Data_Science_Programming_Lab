import { describe, expect, it } from 'vitest';
import { ConfiguracionInvalida } from '../domain/errores';
import { estadoEn, generarTraza } from '../domain/traza';
import { capitulos, glosario, listado } from '.';

const todas = capitulos.flatMap((c) => c.variantes.map((v) => ({ nombre: `${c.id}/${v.id}`, c, v })));
const codigo = (c: string, v: string) => listado(c, v).map((l) => l.codigo);

describe('contenido', () => {
  it('tiene los tres capítulos, títulos y predeterminadas', () => {
    expect(capitulos.map((c) => [c.id, c.titulo, c.variantePredeterminada])).toEqual([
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

  it('usa etiquetas neutras y posiciones variadas para la respuesta', () => {
    for (const c of capitulos) {
      expect(c.variantes.map((v) => v.etiquetaNeutra)).toEqual(c.variantes.map((_, n) => `Versión ${n + 1}`));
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

    // La respuesta correcta nombra el resultado que calcula el motor.
    if (c.id === 'tipos') {
      const r = fin.nombres.find((n) => n.nombre === 'resultado')?.valor;
      expect(p.respuesta).toContain(
        r ? `${r.tipo} ${r.tipo === 'str' ? JSON.stringify(r.valor) : String((r as { valor: number }).valor)}` : fin.excepcion!.clase,
      );
    } else if (c.id === 'indices') {
      expect(p.respuesta).toContain(fin.excepcion ? fin.excepcion.clase : `"${fin.salida[0]}"`);
    } else {
      expect(p.respuesta).toContain(fin.excepcion ? 'L3 falla' : `Imprime ${fin.salida[0]}`);
      expect(p.respuesta).toContain(fin.listas.length === 1 ? 'una lista' : 'dos listas');
    }
  });

  it.each(todas)('$nombre: pregunta, pistas y evidencia no anticipan la respuesta', ({ c, v }) => {
    const p = v.prediccion;
    const visible = [p.pregunta, p.evidenciaVisible, ...p.pistas].join(' ');
    expect(visible).not.toContain(p.respuesta);
    expect(visible).not.toMatch(/777|\b21\b|Error|Tunja|Paipa|Duitama|\[2,|dos listas|una lista\b|repite/);
    if (p.esperado.salida) expect(visible).not.toContain(p.esperado.salida);
    const notas = Object.values(v.anotaciones).join(' ');
    expect(notas).not.toMatch(/777|\b21\b|Error|falla|Duitama|\[2,/);
    expect(c.pregunta).toBeTruthy();
  });

  it.each(todas)('$nombre: datos previstos son solo literales y la pausa es la del diseño', ({ c, v }) => {
    const esperados = { tipos: ['unidades'], indices: ['paradas', 'i'], referencias: ['cupos'] }[c.id];
    expect(v.datosPrevistos.map((d) => d.nombre)).toEqual(esperados);
    expect(v.prediccion.pausaTras).toBe(c.id === 'tipos' ? 'L1' : 'L2');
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

  it.each(capitulos.find((c) => c.id === 'referencias')!.variantes)(
    'R2-3: $id: las opciones discrepan sobre el número de listas',
    (v) => {
      const textos = v.prediccion.opciones.map((o) => o.texto);
      expect(textos.some((t) => t.includes('hay una lista'))).toBe(true);
      expect(textos.some((t) => t.includes('hay dos listas'))).toBe(true);
    },
  );
});
