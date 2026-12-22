import { expect, it } from 'vitest';
import { crearSesion, estadoEn, generarTraza, reducir } from '../src/domain';
import { casos } from './apoyo';

function medir(n: number, accion: (i: number) => void) {
  const muestras = Array.from({ length: n }, (_, i) => {
    const inicio = performance.now();
    accion(i);
    return performance.now() - inicio;
  }).sort((a, b) => a - b);
  const en = (q: number) => muestras[Math.floor(q * (n - 1))]!;
  return { mediana: en(0.5), p95: en(0.95), max: en(1) };
}
const texto = (m: ReturnType<typeof medir>) =>
  `mediana ${m.mediana.toFixed(4)} ms, p95 ${m.p95.toFixed(4)} ms, máx ${m.max.toFixed(3)} ms`;

// El mayor tamaño admitido en DSP-1 son 4 sentencias; los umbrales son holgados para no depender del equipo.
it('generar traza y saltar (11 variantes)', () => {
  const generar = medir(2200, (i) => {
    const c = casos[i % casos.length]!;
    generarTraza(c.capitulo, c.variante);
  });
  const trazas = casos.map((c) => generarTraza(c.capitulo, c.variante));
  const saltar = medir(2200, (i) => {
    const c = casos[i % casos.length]!;
    const s = reducir(crearSesion({ capituloId: c.capitulo, varianteId: c.variante }), { tipo: 'saltar', paso: c.pasos });
    estadoEn(trazas[i % casos.length]!, s.cursor);
  });
  process.stdout.write(`[rendimiento] generarTraza: ${texto(generar)}\n[rendimiento] saltar+estadoEn: ${texto(saltar)}\n`);
  expect(generar.p95).toBeLessThan(20);
  expect(saltar.p95).toBeLessThan(20);
});
