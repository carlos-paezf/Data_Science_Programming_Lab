// Una regresión por hallazgo de la ronda 3 (docs/hallazgos.md), con su variante vecina.
import type { Page } from '@playwright/test';
import { capitulos } from '../src/content';
import { abrir, boton, copiarEnlace, expect, panel, paso, ruta, test, tamano, PANELES } from './apoyo';

/** Columnas (celdas o etiqueta `i`) sobre las que cae la punta de la flecha de `paradas`. */
const puntaSobre = (page: Page) =>
  page.evaluate(() => {
    const flecha = document.querySelector<SVGPathElement>('path[data-flecha="paradas"]')!;
    const x = flecha.getPointAtLength(flecha.getTotalLength()).matrixTransform(flecha.getScreenCTM()!).x;
    return [...document.querySelectorAll('[data-lista] [data-celda], [data-nombre="i"]')]
      .filter((e) => {
        const r = e.getBoundingClientRect();
        return x > r.left && x < r.right;
      })
      .map((e) => e.getAttribute('data-nombre') ?? `celda ${e.getAttribute('data-celda')}`);
  });

// R1c-1 / R2c-1: la punta señala la lista, no una celda ni el nombre del índice.
for (const variante of ['ultimo', 'primero', 'fuera', 'vacia']) {
  for (const [ancho, alto] of [[1280, 720], [1366, 768], [1100, 720], [390, 844]] as const) {
    test(`R1c-1 la flecha de paradas no apunta a una celda ni a i: ${variante} a ${ancho}px, 85–140 %`, async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: alto });
      for (const modoCaso of ['evaluacion', 'presentacion']) {
        await page.goto('about:blank');
        await abrir(page, ruta('indices', variante, modoCaso));
        await paso(page).fill('2');
        await expect(paso(page)).toHaveValue('2');
        for (const valor of ['85', '100', '115', '140']) {
          await tamano(page, valor);
          await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
          await page.evaluate(() => document.getAnimations().forEach((a) => a.finish()));
          await expect(page.locator('path[data-flecha="paradas"]')).toHaveCount(1);
          expect.soft(await puntaSobre(page), `${modoCaso}, ${valor} %`).toEqual([]);
        }
      }
    });
  }
}

const sinPortapapelesNiPantalla = (page: Page) =>
  page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.reject(new Error('no')) } });
    Element.prototype.requestFullscreen = () => Promise.reject(new Error('no'));
  });

// R2c-2: el aviso de pantalla completa se ve aunque el campo manual esté abierto en el mismo diálogo.
for (const [ancho, alto] of [[1280, 720], [390, 844]] as const) {
  for (const modoCaso of ['presentacion', 'evaluacion'] as const) {
    test(`R2c-2 aviso visible con el campo manual abierto (${ancho}px, ${modoCaso})`, async ({ page }) => {
      await sinPortapapelesNiPantalla(page);
      await page.setViewportSize({ width: ancho, height: alto });
      await abrir(page, ruta('tipos', 'texto', modoCaso));
      await copiarEnlace(page);
      await expect(panel(page).getByRole('textbox')).toBeVisible();
      await boton(page, 'Pantalla completa').click();
      const aviso = panel(page).getByText(/La pantalla completa no está disponible/).filter({ visible: true }).first();
      await aviso.scrollIntoViewIfNeeded();
      await expect(aviso).toBeInViewport();
      await expect(aviso).toContainText('F11');
    });
  }
}

const focoUtil = (page: Page) =>
  page.evaluate(() => {
    const e = document.activeElement as HTMLElement;
    return { cuerpo: e === document.body, deshabilitado: e.matches(':disabled'), oculto: !e.checkVisibility() };
  });
const UTIL = { cuerpo: false, deshabilitado: false, oculto: false };

/** Deja en el historial: índice, `tipos` y `referencias`. */
async function dosCapitulos(page: Page) {
  await page.goto('./');
  await page.getByRole('link', { name: capitulos[0]!.titulo }).click();
  await expect(paso(page)).toBeVisible();
  await page.evaluate(() => (location.hash = '#/caso/referencias'));
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(capitulos[2]!.titulo);
}

async function comprobarTrasAtras(page: Page, titulo: string | null) {
  await page.goBack();
  if (titulo) await expect(page.getByRole('heading', { level: 1 })).toHaveText(titulo);
  else await expect(page.getByRole('link', { name: capitulos[0]!.titulo })).toBeVisible();
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  await expect(page.locator('dialog[open]')).toHaveCount(0);
  expect(await focoUtil(page)).toEqual(UTIL);
  await page.keyboard.press('Tab');
  expect(await focoUtil(page), 'el recorrido con Tab continúa').toEqual(UTIL);
}

// R2c-3 / R3c-1: Atrás con un diálogo (o el campo manual) abierto deja un foco útil.
for (const nombre of PANELES) {
  test(`R2c-3 Atrás a otro capítulo con «${nombre}» abierto`, async ({ page }) => {
    await dosCapitulos(page);
    // «Ayuda docente» solo existe en Presentación. La entrada anterior es otra dirección (Estudiar), para que
    // Atrás cambie de verdad.
    await page.evaluate(() => (location.hash = '#/caso/referencias?modo=exploracion'));
    await expect(page).toHaveURL(/modo=exploracion/);
    await page.evaluate(() => (location.hash = '#/caso/referencias?modo=presentacion'));
    await page.evaluate(() => history.back());
    await page.evaluate(() => history.forward());
    await boton(page, nombre).click();
    await expect(panel(page)).toBeVisible();
    await page.goBack();
    await expect(page.locator('dialog[open]')).toHaveCount(0);
    expect(await focoUtil(page)).toEqual(UTIL);
  });
}

test('R2c-3 Atrás al índice con un diálogo abierto', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('link', { name: capitulos[0]!.titulo }).click();
  await boton(page, 'Ayuda').click();
  await expect(panel(page)).toBeVisible();
  await comprobarTrasAtras(page, null);
});

test('R3c-1 Atrás a otro capítulo con el campo manual abierto', async ({ page }) => {
  await sinPortapapelesNiPantalla(page);
  await dosCapitulos(page);
  await copiarEnlace(page);
  await expect(page.getByRole('textbox')).toBeVisible();
  await comprobarTrasAtras(page, capitulos[0]!.titulo);
  await expect(page.getByRole('textbox')).toHaveCount(0);
});

// R3c-1, todas las vías: la aplicación y la vista escuchan la misma dirección, y React puede pintar entre una y
// otra. Desde cualquier diálogo, hacia cualquier vista, el foco acaba en el título de la vista de destino.
/** Cambia la dirección sin añadir una entrada: Atrás sigue yendo al destino. */
const sinEntrada = (page: Page, url: string) => page.evaluate((u) => location.replace(u), url);
const DIALOGOS: ReadonlyArray<readonly [string, (page: Page) => Promise<void>]> = [
  ...PANELES.map((n) => [n, async (page: Page) => {
    if (n === 'Ayuda docente') await sinEntrada(page, ruta('referencias', 'alias', 'presentacion'));
    await boton(page, n).click();
  }] as const),
  ['el campo manual', copiarEnlace],
  ['la comparación', async (page) => {
    await sinEntrada(page, ruta('referencias', 'alias'));
    await paso(page).fill('3');
    await boton(page, 'Comparar con copy()').click();
  }],
];
const DESTINOS = [['tipos', '#/caso/tipos'], ['demoras', '#/caso/demoras'], ['promedio', '#/caso/promedio'], ['el índice', '#/']] as const;

for (const [dialogo, abrirlo] of DIALOGOS) {
  for (const [destino, fragmento] of DESTINOS) {
    for (const via of ['Atrás', 'dirección escrita'] as const) {
      test(`R3c-1 con ${dialogo} abierto, ${via} a ${destino}: el foco va al título`, async ({ page }) => {
        await sinPortapapelesNiPantalla(page);
        await page.goto('./#/');
        if (fragmento !== '#/') await page.evaluate((h) => (location.hash = h), fragmento);
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        const titulo = await page.getByRole('heading', { level: 1 }).textContent();
        await page.evaluate(() => (location.hash = '#/caso/referencias'));
        await expect(paso(page)).toBeVisible();
        await abrirlo(page);
        await expect(panel(page)).toBeVisible();
        if (via === 'Atrás') await page.goBack();
        else await page.evaluate((h) => (location.hash = h), fragmento);
        await expect(page.getByRole('heading', { level: 1 })).toHaveText(titulo!);
        await expect(page.locator('dialog[open]')).toHaveCount(0);
        await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
      });
    }
  }
}
