import { expect, it } from 'vitest';
import { capitulos as banco } from '../e2e/banco/capitulos';
import { capitulos as publicados } from '../src/content';
import { codigo } from '../src/content/codigo';
import type { Capitulo, Variante } from '../src/content/tipos';
import { aplanar, estadoEn, pasoDe, trazarPrograma } from '../src/domain';

// Lo publicado y, además, lo que solo existe en el banco: un ejemplar no puede pasar allí y fallar al publicarse.
const capitulos = [...publicados, ...banco.filter((c) => !publicados.some((p) => p.id === c.id))];
const trazaDe = (c: Capitulo, v: Variante) => trazarPrograma(c.id, v.id, v.instrucciones);
const lineasDe = (v: Variante) => aplanar(v.instrucciones).map((l) => codigo(l.instruccion)).join('\n');

// Cualquier nombre de error, no una lista: `KeyError`, `ZeroDivisionError`…
const NOMBRE_DE_ERROR = /\b\w+Error\b/;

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

// Lo acordado para los casos publicados de DSP-2. Un caso nuevo solo queda sujeto a los márgenes de arriba.
const ACORDADO: Record<string, [opciones: number, pistas: number]> = { coordenadas: [4, 3], demoras: [4, 3], promedio: [4, 3] };
it.each(variantes.filter((x) => x.capitulo.id in ACORDADO))('$nombre: opciones y pistas acordadas', ({ capitulo, v }) => {
  expect([v.prediccion.opciones.length, v.prediccion.pistas.length]).toEqual(ACORDADO[capitulo.id]);
});

it.each(variantes)('$nombre: pregunta, pistas y evidencia no dicen la respuesta', ({ v }) => {
  const visible = [v.prediccion.pregunta, ...v.prediccion.pistas, v.prediccion.evidenciaVisible].join('\n');
  expect(visible).not.toContain(v.prediccion.respuesta);
  expect(visible).not.toContain(v.prediccion.justificacion);
  expect(visible).not.toContain(v.prediccion.opciones.find((o) => o.correcta)!.texto);
  expect(visible).not.toMatch(NOMBRE_DE_ERROR);
});

it.each(variantes)('$nombre: «siguiente» no anticipa el fallo', ({ capitulo, v }) => {
  const { pasos } = trazaDe(capitulo, v);
  for (const paso of pasos.slice(0, -1)) {
    expect(paso.operacion.narracion.siguiente).not.toMatch(/Error|fallar|excepci[oó]n/i);
  }
});

// T4, C12: todo lo que se puede leer antes de resolver. Las opciones quedan fuera: ofrecen todos los resultados.
it.each(variantes)('$nombre: ningún texto previo contiene su resultado ni su excepción', ({ capitulo, v }) => {
  const traza = trazaDe(capitulo, v);
  const fin = estadoEn(traza, traza.pasos.length);
  const programa = lineasDe(v);
  const terminos = capitulo.terminos.filter((t) => !t.enCodigo || programa.includes(t.enCodigo));
  const visible = [
    capitulo.titulo, capitulo.tema, capitulo.situacion, capitulo.invitacion, capitulo.objetivo, ...capitulo.conceptos,
    // C12: el aviso del capítulo se define igual en todas las variantes, fallen o no.
    // «excepción» es del glosario del capítulo y sale igual en todas sus variantes (se comprueba abajo).
    ...terminos.filter((t) => !/Error$|^excepción$/.test(t.termino)).flatMap((t) => [t.termino, t.definicion]),
    v.etiqueta, v.etiquetaNeutra, v.proposito, v.consigna, ...Object.values(v.anotaciones),
    v.prediccion.pregunta, v.prediccion.evidenciaVisible, ...v.prediccion.pistas,
  ].join('\n');
  expect(visible).not.toMatch(NOMBRE_DE_ERROR);
  expect(visible).not.toMatch(/excepci[oó]n|lanza|se detiene/i);
  if (fin.excepcion) expect(visible).not.toContain(fin.excepcion.mensaje);
  // Un resultado que ya está escrito en los datos de entrada o en el código no revela nada.
  const datos = `${v.datosPrevistos.map((d) => d.texto).join(' ')}\n${programa}`;
  for (const salida of fin.salida) if (!datos.includes(salida)) expect(visible).not.toContain(salida);
});

it.each(capitulos)('$id: «excepción» y los nombres de error se definen igual en todas las variantes', (c) => {
  const avisos = c.terminos.filter((t) => /Error$|^excepción$/.test(t.termino));
  // Sin `enCodigo` no pueden aparecer en una variante y faltar en otra, fallen o no.
  expect(avisos.filter((t) => t.enCodigo).map((t) => t.termino)).toEqual([]);
});

it.each(variantes)('$nombre: ni la narración, ni la pregunta, ni las pistas dicen «excepción» antes de resolver', ({ capitulo, v }) => {
  const traza = trazaDe(capitulo, v);
  const pausa = pasoDe(traza, v.prediccion.pausaTras);
  const previo = [
    v.prediccion.pregunta, ...v.prediccion.pistas,
    // Lo narrado en los pasos ya ejecutados y el anuncio de cada línea hasta la pausa.
    ...traza.pasos.slice(0, pausa).map((p) => JSON.stringify(p.operacion.narracion)),
  ].join('\n');
  expect(previo).not.toMatch(/excepci[oó]n/i);
});

it.each(capitulos)('$id: los términos solo cambian entre variantes por `enCodigo`', (c) => {
  const programas = c.variantes.map(lineasDe);
  for (const t of c.terminos.filter((x) => x.enCodigo))
    expect(programas.some((p) => p.includes(t.enCodigo!)), t.termino).toBe(true);
  // La excepción que alguna variante puede producir tiene su término; los tres casos publicados, además, la suya.
  const publicada: Record<string, string> = { tipos: 'ValueError', indices: 'IndexError', referencias: 'IndexError' };
  const posibles = c.variantes.flatMap((v) => trazaDe(c, v).pasos.flatMap((p) => p.estado.excepcion?.clase ?? []));
  for (const clase of new Set([...posibles, ...(publicada[c.id] ? [publicada[c.id]!] : [])]))
    expect(c.terminos.some((t) => t.termino === clase && !t.enCodigo), clase).toBe(true);
  expect(new Set(c.terminos.map((t) => t.termino)).size).toBe(c.terminos.length);
});

// DSP-2.1 P22: lo que Presentación toma del contenido no pide predecir, responder ni detenerse.
const PIDE = /predi[cg]|predec|pregunt|respuest|respond|anticip|adivin|\bpide\b|\bdetente\b|opci[oó]n|elige|comenta|[¿?]/i;

it.each(capitulos)('$id: la ayuda docente, los objetivos y lo que se añade al presentar no piden nada', (c) => {
  const textos = [...c.ayudaDocente, ...c.variantes.flatMap((v) => [v.proposito, v.demostracion?.texto ?? ''])];
  for (const texto of textos) expect(texto).not.toMatch(PIDE);
});
