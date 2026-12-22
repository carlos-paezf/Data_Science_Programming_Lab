// Servidor estatico de prueba sobre dist/. Sirve la compilacion en "/" y en "/cursos/dsp/".
// Puerto 4417 o E2E_PORT. Si el puerto esta ocupado termina con error: nunca reutiliza uno ajeno.
import { createReadStream, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const puerto = Number(process.env.E2E_PORT ?? 4417);
const SUBRUTA = '/cursos/dsp/';
const tipos = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

try {
  statSync(join(dist, 'index.html'));
} catch {
  console.error('ERROR: no existe dist/index.html. Ejecuta antes "npm run build".');
  process.exit(1);
}

const servidor = createServer((peticion, respuesta) => {
  const noEncontrado = () => {
    respuesta.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
    respuesta.end('No encontrado');
  };
  let ruta;
  try {
    ruta = decodeURIComponent(new URL(peticion.url ?? '/', 'http://local').pathname);
  } catch {
    return noEncontrado();
  }
  if (ruta === SUBRUTA.slice(0, -1)) {
    respuesta.writeHead(301, { location: SUBRUTA });
    return respuesta.end();
  }
  // Bajo la subruta solo se resuelve lo que cuelga de ella, como en un alojamiento real.
  let relativa = ruta.startsWith(SUBRUTA) ? ruta.slice(SUBRUTA.length) : ruta.slice(1);
  if (relativa === '') relativa = 'index.html';
  const archivo = normalize(join(dist, relativa));
  if (!archivo.startsWith(normalize(dist + sep).replace(/[\\/]+$/, sep))) return noEncontrado();
  try {
    if (!statSync(archivo).isFile()) return noEncontrado();
  } catch {
    return noEncontrado();
  }
  respuesta.writeHead(200, {
    'content-type': tipos[extname(archivo)] ?? 'application/octet-stream',
    'cache-control': 'no-store',
  });
  createReadStream(archivo).pipe(respuesta);
});

servidor.on('error', (error) => {
  console.error(`ERROR: no se pudo abrir el puerto ${puerto}: ${error.message}`);
  process.exit(1);
});
servidor.listen(puerto, '127.0.0.1', () => console.log(`Sirviendo dist/ en http://127.0.0.1:${puerto}/ y ${SUBRUTA}`));
