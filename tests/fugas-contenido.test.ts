import { expect, it } from 'vitest';
import { capitulos, listado } from '../src/content';
import { estadoEn, generarTraza } from '../src/domain';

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

// T4, C12: todo lo que se puede leer antes de resolver. Las opciones quedan fuera: ofrecen todos los resultados.
it.each(variantes)('$nombre: ningún texto previo contiene su resultado ni su excepción', ({ capitulo, v }) => {
  const { pasos } = generarTraza(capitulo.id, v.id);
  const fin = estadoEn(generarTraza(capitulo.id, v.id), pasos.length);
  const programa = listado(capitulo.id, v.id).map((l) => l.codigo).join('\n');
  const terminos = capitulo.terminos.filter((t) => !t.enCodigo || programa.includes(t.enCodigo));
  const visible = [
    capitulo.titulo, capitulo.tema, capitulo.situacion, capitulo.invitacion, capitulo.objetivo, ...capitulo.conceptos,
    // C12: el aviso del capítulo se define igual en todas las variantes, fallen o no.
    ...terminos.filter((t) => !/Error$/.test(t.termino)).flatMap((t) => [t.termino, t.definicion]),
    v.etiqueta, v.etiquetaNeutra, v.proposito, v.consigna, ...Object.values(v.anotaciones),
    v.prediccion.pregunta, v.prediccion.evidenciaVisible, ...v.prediccion.pistas,
  ].join('\n');
  expect(visible).not.toMatch(/ValueError|IndexError|excepci[oó]n|lanza|se detiene/i);
  if (fin.excepcion) expect(visible).not.toContain(fin.excepcion.mensaje);
  // Un resultado que ya está escrito en los datos de entrada no revela nada.
  const datos = v.datosPrevistos.map((d) => d.texto).join(' ');
  for (const salida of fin.salida) if (!datos.includes(salida)) expect(visible).not.toContain(salida);
});

it.each(capitulos)('$id: los términos solo cambian entre variantes por `enCodigo`', (c) => {
  const programas = c.variantes.map((v) => listado(c.id, v.id).map((l) => l.codigo).join('\n'));
  for (const t of c.terminos.filter((x) => x.enCodigo))
    expect(programas.some((p) => p.includes(t.enCodigo!)), t.termino).toBe(true);
  // La excepción que alguna variante puede producir tiene su término; los tres casos publicados, además, la suya.
  const publicada: Record<string, string> = { tipos: 'ValueError', indices: 'IndexError', referencias: 'IndexError' };
  const posibles = c.variantes.flatMap((v) => generarTraza(c.id, v.id).pasos.flatMap((p) => p.estado.excepcion?.clase ?? []));
  for (const clase of new Set([...posibles, ...(publicada[c.id] ? [publicada[c.id]!] : [])]))
    expect(c.terminos.some((t) => t.termino === clase && !t.enCodigo), clase).toBe(true);
  expect(new Set(c.terminos.map((t) => t.termino)).size).toBe(c.terminos.length);
});
