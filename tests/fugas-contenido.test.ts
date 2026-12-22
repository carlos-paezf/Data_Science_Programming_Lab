import { expect, it } from 'vitest';
import { capitulos } from '../src/content';
import { generarTraza } from '../src/domain';

const variantes = capitulos.flatMap((c) => c.variantes.map((v) => ({ capitulo: c, v, nombre: `${c.id}/${v.id}` })));

it('rótulos neutros, opciones neutras y correcta en posiciones distintas', () => {
  const posiciones = new Set<number>();
  for (const { v, nombre } of variantes) {
    expect(v.etiquetaNeutra, nombre).toMatch(/^Versión \d+$/);
    const { opciones } = v.prediccion;
    expect(opciones.length, nombre).toBeGreaterThanOrEqual(3);
    expect(opciones.length, nombre).toBeLessThanOrEqual(4);
    expect(opciones.map((o) => o.id).sort(), nombre).toEqual(opciones.map((_, i) => `o${i + 1}`));
    expect(opciones.filter((o) => o.correcta), nombre).toHaveLength(1);
    posiciones.add(opciones.findIndex((o) => o.correcta));
  }
  expect(posiciones.size).toBeGreaterThan(1);
});

it.each(variantes)('$nombre: pregunta, pistas y evidencia no dicen la respuesta', ({ v }) => {
  const visible = [v.prediccion.pregunta, ...v.prediccion.pistas, v.prediccion.evidenciaVisible].join('\n');
  expect(visible).not.toContain(v.prediccion.respuesta);
  expect(visible).not.toContain(v.prediccion.justificacion);
  expect(visible).not.toContain(v.prediccion.opciones.find((o) => o.correcta)!.texto);
  expect(visible).not.toMatch(/ValueError|IndexError/);
});

it.each(variantes)('$nombre: «siguiente» no anticipa el fallo', ({ capitulo, v }) => {
  const { pasos } = generarTraza(capitulo.id, v.id);
  for (const paso of pasos.slice(0, -1)) {
    expect(paso.operacion.narracion.siguiente).not.toMatch(/Error|fallar|excepci[oó]n/i);
  }
});
