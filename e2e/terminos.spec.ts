// R14.5 en los tres casos de DSP-1: todas las definiciones, también las añadidas (lista escrita a mano), se alcanzan
// antes de la pausa con teclado y con toque, y se pueden volver a plegar.
import type { Locator, Page } from '@playwright/test';
import { capitulos } from '../src/content';
import { abrir, expect, paso, reposar, ruta, tamano, test } from './apoyo';
import { terminosDe, VARIANTES } from './contrato';

const ANADIDOS: Record<string, string[]> = {
  tipos: ['tipo', 'cadena', '=', 'ejecutar', 'memoria', 'comillas', 'conversión explícita', 'expresión'],
  indices: ['variable', 'tipo', 'entero (int)', 'cadena (str)', 'list', 'None', '=', 'ejecutar', 'memoria', 'comillas', '-', '+'],
  referencias: ['tipo', 'list', 'copia superficial', '=', 'ejecutar', 'memoria', 'referencia', 'longitud'],
};
const casos = VARIANTES.filter((v) => v.capitulo in ANADIDOS);

const definicionDe = (capitulo: string, termino: string) =>
  capitulos.find((c) => c.id === capitulo)!.terminos.find((t) => t.termino === termino)!.definicion;

/** Cada término del capítulo muestra su definición. `activar` es una pulsación: un toque o Intro. */
async function alcanzar(page: Page, v: (typeof casos)[number], activar: (objetivo: Locator) => Promise<void>) {
  const zona = page.locator('.caso > main .terminos');
  const desplegar = zona.locator('.terminos-desplegar');
  const mas = zona.getByRole('button', { name: 'Más términos', exact: true });
  const menos = zona.getByRole('button', { name: 'Menos términos', exact: true });
  const chip = (t: string) => zona.getByRole('button', { name: `¿Qué significa «${t}»?`, exact: true });
  const esperados = terminosDe(v.capitulo, v.variante);
  expect(esperados).toEqual(expect.arrayContaining(ANADIDOS[v.capitulo]!));

  const enUnaColumna = await desplegar.isVisible();
  if (enUnaColumna) {
    await expect(desplegar).toHaveAttribute('aria-expanded', 'false');
    await activar(desplegar);
  }
  for (const termino of esperados) {
    if (!(await chip(termino).isVisible())) {
      // En una columna bastan dos pulsaciones: desplegar y el término.
      expect(enUnaColumna, `${termino}: en una columna no hace falta «Más términos»`).toBe(false);
      await activar(mas);
    }
    await activar(chip(termino));
    await expect(chip(termino), termino).toHaveAttribute('aria-expanded', 'true');
    await expect(zona.locator('.definicion'), termino).toHaveText(`${termino}: ${definicionDe(v.capitulo, termino)}`);
  }
  // Todos siguen a la vista y hay un control, con su rótulo, para volver a plegar.
  for (const termino of esperados) await expect(chip(termino), termino).toBeVisible();
  if (enUnaColumna) {
    await expect(mas).toHaveCount(0);
    await expect(menos).toHaveCount(0);
    await expect(desplegar).toHaveText('¿Qué significa?');
    await expect(desplegar).toHaveAttribute('aria-expanded', 'true');
    await activar(desplegar);
    await expect(desplegar).toHaveAttribute('aria-expanded', 'false');
    for (const termino of esperados) await expect(chip(termino), termino).toBeHidden();
  } else if (await menos.count()) {
    await activar(menos);
    await expect(mas).toHaveAttribute('aria-expanded', 'false');
  } else await expect(mas, 'caben todos: no hay nada que plegar').toHaveCount(0);
}

/** Solo con la tecla de tabulación y Intro, como quien no usa puntero. */
const conTeclado = (page: Page) => async (objetivo: Locator) => {
  for (let i = 0; i < 120 && !(await objetivo.evaluate((e) => e === document.activeElement)); i += 1) await page.keyboard.press('Tab');
  await expect(objetivo).toBeFocused();
  await page.keyboard.press('Enter');
};

for (const t of ['100', '140']) {
  test.describe(`texto al ${t} %`, () => {
    for (const v of casos) {
      test(`teclado, 1280×720: definiciones antes de la pausa, ${v.nombre}`, async ({ page }) => {
        await page.setViewportSize({ width: 1280, height: 720 });
        for (const p of [0, v.pausa]) {
          await page.goto('about:blank');
          await abrir(page, ruta(v.capitulo, v.variante, 'exploracion'));
          if (t !== '100') await tamano(page, t);
          await paso(page).fill(String(p));
          await reposar(page);
          await alcanzar(page, v, conTeclado(page));
        }
      });
    }
    for (const [ancho, alto] of [[320, 640], [390, 844]] as const) {
      test.describe(`toque ${ancho}×${alto}`, () => {
        test.use({ viewport: { width: ancho, height: alto }, hasTouch: true, isMobile: true });
        for (const v of casos) {
          test(`definiciones antes de la pausa, ${v.nombre}`, async ({ page }) => {
            for (const p of [0, v.pausa]) {
              await page.goto('about:blank');
              await abrir(page, ruta(v.capitulo, v.variante, 'exploracion'));
              if (t !== '100') await tamano(page, t);
              await paso(page).fill(String(p));
              await reposar(page);
              await alcanzar(page, v, (objetivo) => objetivo.tap());
              expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
            }
          });
        }
      });
    }
  });
}
