// Capturas de revisión del índice y de un caso, a escritorio y teléfono.
// Uso: npm run build && node tools/capturas.mjs <carpeta-de-salida> [caso] [version]
//   Solo el índice y unos pasos en Presentación: node tools/capturas.mjs <carpeta> --pasos vector:01:4 vector:01:fin
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const [carpeta, ...resto] = process.argv.slice(2);
const pasos = resto[0] === '--pasos' ? resto.slice(1).map((p) => p.split(':')) : null;
const [caso = 'demoras', version = '01'] = pasos ? [] : resto;
if (!carpeta) {
  console.error('Uso: node tools/capturas.mjs <carpeta-de-salida> [caso] [version] | --pasos caso:version:paso...');
  process.exit(2);
}
const salida = resolve(carpeta);
const puerto = process.env.E2E_PORT ?? '4419';
const raiz = `http://127.0.0.1:${puerto}/`;
const VENTANAS = [[1280, 720], [390, 844]];
const PASOS_EN_CICLO = 4;

const servidor = spawn(process.execPath, [fileURLToPath(new URL('../e2e/servidor.mjs', import.meta.url))], {
  env: { ...process.env, E2E_PORT: puerto },
  stdio: ['ignore', 'pipe', 'inherit'],
});

try {
  await new Promise((listo, fallo) => {
    servidor.stdout.once('data', listo);
    servidor.once('exit', (codigo) => fallo(new Error(`el servidor terminó (${codigo})`)));
  });
  mkdirSync(salida, { recursive: true });
  const navegador = await chromium.launch();
  try {
    for (const [width, height] of VENTANAS) {
      const contexto = await navegador.newContext({ viewport: { width, height }, deviceScaleFactor: 1, locale: 'es-CO' });
      const page = await contexto.newPage();
      const capturar = async (nombre, opciones = {}) => {
        // El final de cada animación, no un fotograma intermedio.
        await page.evaluate(async () => {
          const dos = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
          await dos();
          document.getAnimations().forEach((a) => a.finish());
          await dos();
        });
        await page.screenshot({ path: join(salida, `${nombre}-${width}x${height}.png`), ...opciones });
        console.log(`${nombre}-${width}x${height}.png`);
      };
      const abrir = async (hash) => {
        await page.goto('about:blank');
        await page.goto(raiz + hash);
      };
      const paso = page.getByRole('slider', { name: 'Paso' });
      const principal = page.locator('.principal:not(dialog *):visible');

      await abrir('#/');
      await page.getByRole('heading', { level: 1 }).waitFor();
      await capturar('indice');
      await capturar('indice-completo', { fullPage: true });

      if (pasos) {
        for (const [id, v, cual] of pasos) {
          await abrir(`#/caso/${id}?modo=presentacion&v=${v}`);
          await paso.waitFor();
          const hasta = cual === 'fin' ? Number(await paso.getAttribute('max')) : Number(cual);
          for (let i = 0; i < hasta; i += 1) await principal.click();
          await capturar(`${id}-${v}-paso-${hasta}`);
        }
        await contexto.close();
        continue;
      }

      await abrir(`#/caso/${caso}?modo=presentacion&v=${version}`);
      await paso.waitFor();
      await capturar('presentacion-inicio');
      for (let i = 0; i < PASOS_EN_CICLO; i += 1) await principal.click();
      await capturar('presentacion-ciclo');
      // En Presentación, sin excepción, el máximo del deslizador es el último paso.
      await paso.fill((await paso.getAttribute('max')) ?? '0');
      await capturar('presentacion-cierre');

      await abrir(`#/caso/${caso}?modo=exploracion&v=${version}`);
      await paso.waitFor();
      const pregunta = page.getByRole('region', { name: 'Predicción', exact: true });
      for (let i = 0; i < 40 && !(await pregunta.count()); i += 1) await principal.click();
      await pregunta.waitFor();
      await capturar('estudiar-pregunta');
      await page.getByRole('button', { name: 'Ver explicación', exact: true }).click();
      await capturar('estudiar-respuesta');
      await paso.fill((await paso.getAttribute('max')) ?? '0');
      await capturar('estudiar-cierre');

      await abrir(`#/caso/${caso}?modo=evaluacion&v=${version}`);
      await paso.waitFor();
      await capturar('autoevaluarme-pregunta');
      // Con una respuesta elegida, a diferencia de Estudiar.
      await page.getByRole('radio').first().check();
      await page.getByRole('button', { name: 'Comprobar mi respuesta', exact: true }).click();
      await capturar('autoevaluarme-respuesta');
      await paso.fill((await paso.getAttribute('max')) ?? '0');
      await capturar('autoevaluarme-cierre');

      await abrir(`#/caso/${caso}?modo=presentacion&v=${version}`);
      for (const dialogo of ['Opciones', 'Ayuda']) {
        await page.getByRole('button', { name: dialogo, exact: true }).click();
        await capturar(dialogo.toLowerCase());
        await page.keyboard.press('Escape');
      }
      await contexto.close();
    }
  } finally {
    await navegador.close();
  }
} finally {
  servidor.kill();
}
