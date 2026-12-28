// Uso: node tools/inventario.mjs [archivo-de-salida]
// Lista los archivos del producto con su SHA-256 y una huella global.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const salida = process.argv[2] ? resolve(process.argv[2]) : null;

const carpetasExcluidas = new Set([
  'node_modules', 'dist', '.claude', '.git', '__pycache__',
  'coverage', 'reports', 'reportes', 'playwright-report', 'test-results', 'blob-report', '.vitest',
]);
const archivosExcluidos = new Set([
  'Prompt_DSP_Claude_Code.md', 'INICIO_DSP.md', '.DS_Store', 'Thumbs.db',
]);
const esLocal = (nombre) => /^\.env(\.|$)|\.log$|\.tsbuildinfo$/.test(nombre);

function recorrer(carpeta) {
  return readdirSync(carpeta, { withFileTypes: true }).flatMap((entrada) => {
    const ruta = join(carpeta, entrada.name);
    if (entrada.isDirectory()) return carpetasExcluidas.has(entrada.name) ? [] : recorrer(ruta);
    const excluido = archivosExcluidos.has(entrada.name) || esLocal(entrada.name) || ruta === salida;
    return excluido ? [] : [ruta];
  });
}

const sha256 = (datos) => createHash('sha256').update(datos).digest('hex');

const lineas = recorrer(raiz)
  .map((ruta) => ({ ruta, nombre: relative(raiz, ruta).split(sep).join('/') }))
  .sort((a, b) => (a.nombre < b.nombre ? -1 : a.nombre > b.nombre ? 1 : 0))
  .map(({ ruta, nombre }) => `${sha256(readFileSync(ruta))}  ${nombre}`);

const texto = `${lineas.join('\n')}\n\narchivos: ${lineas.length}\nhuella: ${sha256(lineas.join('\n'))}\n`;

if (salida) writeFileSync(salida, texto);
else process.stdout.write(texto);
