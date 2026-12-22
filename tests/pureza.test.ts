import { readdirSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

// Quita comentarios y texto de cadenas; conserva las expresiones ${...} de las plantillas.
function soloCodigo(fuente: string): string {
  return fuente.replace(
    /\/\*[\s\S]*?\*\/|\/\/[^\n]*|'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`(?:\\.|[^`\\])*`/g,
    (t) => (t[0] === '`' ? (t.match(/\$\{[^}]*\}/g) ?? []).join(' ') : t[0] === '/' ? ' ' : "''"),
  );
}
const archivos = ['domain', 'content'].flatMap((carpeta) => {
  const base = new URL(`../src/${carpeta}/`, import.meta.url);
  return (readdirSync(base, { recursive: true }) as string[])
    .filter((f) => /\.tsx?$/.test(f) && !/\.test\.tsx?$/.test(f))
    .map((f) => ({ nombre: `src/${carpeta}/${f}`, fuente: readFileSync(new URL(f.replaceAll('\\', '/'), base), 'utf8') }));
});

const PROHIBIDO =
  /\b(window|document|navigator|localStorage|sessionStorage|globalThis|performance|setTimeout|setInterval|requestAnimationFrame|queueMicrotask|fetch|XMLHttpRequest|crypto|HTMLElement|Date)\b|Math\s*\.\s*random|\beval\s*\(|new\s+Function\b/;

it('hay módulos de dominio y contenido', () => expect(archivos.length).toBeGreaterThan(3));

it.each(archivos)('$nombre no usa DOM, reloj, React ni azar', ({ nombre, fuente }) => {
  expect(soloCodigo(fuente).match(PROHIBIDO)?.[0] ?? null).toBeNull();
  const importados = [...fuente.matchAll(/(?:from\s*|import\s*\(?\s*)['"]([^'"]+)['"]/g)].map((m) => m[1]!);
  expect(importados.filter((r) => !r.startsWith('.'))).toEqual([]);
  expect(importados.filter((r) => /\/(app|ui)\//.test(r))).toEqual([]);
  if (nombre === 'src/domain/tipos.ts') expect(importados.filter((r) => r.includes('content'))).toEqual([]);
});
