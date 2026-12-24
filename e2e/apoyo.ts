import { test as base, expect, type BrowserContext, type Page } from '@playwright/test';
import { casos, pasosReferencia, type PasoReferencia } from '../tests/apoyo';

export { casos, expect, pasosReferencia, type PasoReferencia };
export const BASES = ['', 'cursos/dsp/'] as const;

/** Versiones de docs/diseno-1.1.md §2: el número no predice el fallo. */
export const VERSIONES: Record<string, string> = {
  'tipos/texto': '01', 'tipos/invalido': '02', 'tipos/entero': '03',
  'indices/ultimo': '01', 'indices/vacia': '02', 'indices/fuera': '03', 'indices/primero': '04',
  'referencias/alias-fuera': '01', 'referencias/copia': '02', 'referencias/alias': '03', 'referencias/copia-fuera': '04',
};

/** Enlace con versión. `exploracion` es Estudiar (con compuerta); el valor por defecto de las pruebas es Presentación, que mueve libre.
 *  Enlace actual (S12): `modo` y `v`. Los antiguos con `variante` se prueban escritos a mano en enlaces.spec.ts. */
export const ruta = (capitulo: string, variante?: string, modo = 'presentacion', base = '') =>
  `./${base}#/caso/${capitulo}?modo=${modo}${variante ? `&v=${VERSIONES[`${capitulo}/${variante}`]}` : ''}`;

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
/** El panel abierto: todos los de DSP-1.1 son diálogos modales. */
export const panel = (page: Page) => page.locator('dialog:modal');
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

// ---- DSP-1.2: nombres accesibles de docs/diseno-1.2.md §5 ----
export const PANELES = ['Ayuda', 'Ayuda docente', 'Opciones'] as const;
/** La acción principal: la única con clase `principal` fuera de los diálogos, con cualquiera de sus rótulos. */
export const principal = (page: Page) => page.locator('.principal:not(dialog *):visible');
/** La principal cuando es «Ejecutar línea N». Sirve también dentro de la comparación. */
export const ejecutar = (page: Page) => page.getByRole('button', { name: /^Ejecutar línea \d+$/ });
/** La única pregunta vigente. */
export const pregunta = (page: Page) => page.locator('.pregunta-vigente');
export const opciones = (page: Page) => page.getByRole('radiogroup', { name: 'Tu predicción' });
export const comprobarRespuesta = (page: Page) => boton(page, 'Comprobar mi respuesta');
export const elegir = (page: Page, texto: string) => opciones(page).getByRole('radio', { name: texto, exact: true }).check();
/** Abre la explicación sin responder. Antes llamado «revelar». */
export async function revelar(page: Page) {
  await boton(page, 'Ver explicación').click();
  await expect(boton(page, 'Volver a intentar')).toBeVisible();
}

export async function tamano(page: Page, valor: string) {
  await enOpciones(page, () => combo(page, 'Tamaño de texto').selectOption(valor));
}
export async function cerrar(page: Page) {
  await page.keyboard.press('Escape');
  await expect(panel(page)).toHaveCount(0);
}
export async function abrirOpciones(page: Page) {
  // La vista del caso es diferida.
  await page.locator('input[type="range"]').waitFor({ state: 'attached' });
  await boton(page, 'Opciones').click();
  await expect(panel(page)).toHaveCount(1);
}
/** Abre «Opciones», ejecuta la acción y lo cierra. */
export async function enOpciones(page: Page, accion: () => Promise<unknown>) {
  await abrirOpciones(page);
  await accion();
  await cerrar(page);
}
export const velocidad = (page: Page, v: '0.5' | '1' | '2') => enOpciones(page, () => combo(page, 'Velocidad').selectOption(v));
export const sinPausa = (page: Page) =>
  enOpciones(page, () => page.getByRole('checkbox', { name: 'Pausar en la predicción' }).uncheck());
/** Deja «Opciones» abierto: el aviso y el campo manual salen dentro del diálogo. */
export async function copiarEnlace(page: Page) {
  await abrirOpciones(page);
  await boton(page, 'Copiar enlace').click();
}
export async function ponerModo(page: Page, nombre: 'Estudiar' | 'Presentación') {
  await abrirOpciones(page);
  await modo(page, nombre).check();
  if (await panel(page).count()) await cerrar(page);
}
/** Entra en autoevaluación desde «Opciones». */
export async function iniciar(page: Page) {
  await abrirOpciones(page);
  await boton(page, 'Autoevaluarme').click();
  if (await panel(page).count()) await cerrar(page);
  await expect(boton(page, 'Volver a estudiar')).toBeVisible();
}
/** Abre los `<details>` del caso cuyo resumen coincide. */
export async function abrirDetalles(page: Page, resumen: RegExp = /^Ver detalles/) {
  const d = page.locator('main details').filter({ has: page.locator('summary', { hasText: resumen }) });
  if ((await d.getAttribute('open')) === null) await d.locator('summary').first().click();
}
export const reposar = (page: Page) =>
  page.evaluate(async () => {
    const dos = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    await dos();
    document.getAnimations().forEach((a) => a.finish());
    await dos();
  });

/** Una frase con «sin comillas» y «entero» no puede servir de regla para `1e3` o `True`: o exige dígitos o nombra el entero del programa. */
export function comprobarSinComillas(texto: string, i: number) {
  for (const frase of texto.split(/\n|(?<=\.)\s+/).filter((f) => /sin comillas/i.test(f) && /entero/i.test(f))) {
    if (!/d[ií]gitos/i.test(frase)) expect(frase).toMatch(new RegExp(`^Sin comillas, ${i} es un número entero\\b`));
  }
}
