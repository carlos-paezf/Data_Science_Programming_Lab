import { test as base, expect, type BrowserContext, type Page } from '@playwright/test';
import { casos, pasosReferencia, type PasoReferencia } from '../tests/apoyo';

export { casos, expect, pasosReferencia, type PasoReferencia };
export const BASES = ['', 'cursos/dsp/'] as const;

export const ruta = (capitulo: string, variante?: string, modo = 'presentacion', base = '') =>
  `./${base}#/caso/${capitulo}?${variante ? `variante=${variante}&` : ''}modo=${modo}`;

/** Lo único que deja en el registro abortar a propósito la vista diferida. */
export const ERRORES_DEL_ABORTO = [
  /^solicitud fallida: http:\/\/127\.0\.0\.1:\d+\/(cursos\/dsp\/)?assets\/VistaCaso-[\w-]+\.js$/,
  /^consola error: Failed to load resource: net::ERR_FAILED @ .*\/assets\/VistaCaso-[\w-]+\.js$/,
  // React anota el error que recoge el límite; el nombre de la clase queda minificado.
  /^consola error: \w+: No se pudo cargar la vista del caso\n/,
];

/** Registra en `problemas` todo lo que una prueba no debe producir en un contexto de navegador. */
export async function vigilarContexto(context: BrowserContext, baseURL: string) {
  const problemas: string[] = [];
  const origen = new URL(baseURL).origin;
  context.on('request', (r) => {
    const url = r.url();
    if (!url.startsWith(origen) && !url.startsWith('data:') && !url.startsWith('about:')) problemas.push(`solicitud externa: ${url}`);
  });
  context.on('requestfailed', (r) => problemas.push(`solicitud fallida: ${r.url()}`));
  context.on('response', (r) => {
    if (r.status() >= 400) problemas.push(`HTTP ${r.status()}: ${r.url()}`);
  });
  context.on('console', (m) => {
    // Con el archivo de origen: «Failed to load resource» no lo dice en el texto.
    if (m.type() === 'error' || m.type() === 'warning') problemas.push(`consola ${m.type()}: ${m.text()} @ ${m.location().url}`);
  });
  context.on('weberror', (e) => problemas.push(`excepción: ${e.error().message}`));
  await context.addInitScript(() => {
    document.addEventListener('securitypolicyviolation', (e) => console.error(`CSP ${e.violatedDirective} ${e.blockedURI}`));
  });
  return problemas;
}

/** Toda prueba exige: sin errores de consola, sin solicitudes fuera del origen y sin infracciones de CSP. */
export const test = base.extend<{ vigilar: void; tolerar: { patrones: RegExp[] } }>({
  // Problemas que una prueba provoca a propósito (p. ej. abortar una descarga).
  tolerar: [{ patrones: [] }, { option: true }],
  vigilar: [
    async ({ context, baseURL, tolerar }, use) => {
      const problemas = await vigilarContexto(context, baseURL!);
      await use();
      const inesperados = problemas.filter((p) => !tolerar.patrones.some((t) => t.test(p)));
      expect(inesperados, 'errores, solicitudes externas o infracciones CSP').toEqual([]);
    },
    { auto: true },
  ],
});

export const boton = (page: Page, nombre: string) => page.getByRole('button', { name: nombre, exact: true });
export const combo = (page: Page, nombre: string) => page.getByRole('combobox', { name: nombre, exact: true });
export const modo = (page: Page, nombre: string) =>
  page.getByRole('radiogroup', { name: 'Modo' }).getByRole('radio', { name: nombre, exact: true });
/** El panel abierto, sea cual sea su etiqueta HTML; que sea modal se comprueba aparte. */
export const panel = (page: Page) =>
  page.locator('dialog, aside').filter({ has: page.getByRole('button', { name: 'Cerrar panel', exact: true }) });
export const paso = (page: Page) => page.getByRole('slider', { name: 'Paso' });
export const region = (page: Page, nombre: string) => page.getByRole('region', { name: nombre, exact: true });
export const lineaActiva = (page: Page) =>
  page.locator('[data-linea][aria-current="step"]').evaluateAll((els) => els.map((e) => e.getAttribute('data-linea')));
export const cursor = async (page: Page) => Number(await paso(page).inputValue());

/** La vista del caso es diferida: antes de usar el teclado hay que esperar a que exista. */
export async function abrir(page: Page, url: string) {
  await page.goto(url);
  await expect(paso(page)).toBeVisible();
}
