// globalSetup: compila la aplicación con el catálogo del banco fuera de dist/. servidor.mjs la sirve en /banco/.
import { fileURLToPath } from 'node:url';
import { build } from 'vite';

export default async function compilarBanco() {
  const raiz = fileURLToPath(new URL('../../', import.meta.url));
  const banco = fileURLToPath(new URL('./capitulos.ts', import.meta.url));
  const real = '/src/content/capitulos.ts';
  let sustituido = false;
  // El barrido se genera aquí, con el motor: dentro de la aplicación ejecutarlo al cargar cerraría un ciclo de módulos.
  const generadas = (await import('./capitulos')).capitulos.filter((c) => c.id.startsWith('barrido-'));
  const mezclas = `export const barrido = () => ${JSON.stringify(generadas)};`;
  await build({
    root: raiz,
    configFile: `${raiz}vite.config.ts`,
    logLevel: 'error',
    build: { outDir: process.env.E2E_BANCO ?? `${raiz}node_modules/.cache/dspl-banco`, emptyOutDir: true },
    plugins: [
      {
        name: 'catalogo-del-banco',
        enforce: 'pre',
        load: (id) => (id.replaceAll('\\', '/').endsWith('/e2e/banco/barrido.ts') ? mezclas : null),
        async resolveId(origen, importador, opciones) {
          // El propio banco sí importa el catálogo real.
          if (!importador || importador.replaceAll('\\', '/').endsWith('/e2e/banco/capitulos.ts')) return null;
          const resuelto = await this.resolve(origen, importador, { ...opciones, skipSelf: true });
          if (!resuelto?.id.replaceAll('\\', '/').endsWith(real)) return null;
          sustituido = true;
          return banco;
        },
      },
    ],
  });
  if (!sustituido) throw new Error('El banco se compiló sin sustituir el catálogo');
}
