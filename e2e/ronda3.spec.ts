// Una regresión por hallazgo de la ronda 3 (docs/hallazgos.md), con su variante vecina.
import type { Page } from '@playwright/test';
import { capitulos } from '../src/content';
import { abrir, boton, combo, expect, panel, paso, ruta, test, tamano, desplegar, PANELES } from './apoyo';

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

// R2c-2: el aviso de pantalla completa se ve aunque la alternativa del enlace esté abierta.
for (const [ancho, alto] of [[1280, 720], [390, 844]] as const) {
  for (const [modoCaso, gesto] of [['presentacion', 'botón'], ['evaluacion', 'botón'], ['presentacion', 'tecla F']] as const) {
    test(`R2c-2 aviso visible con el enlace manual abierto (${ancho}px, ${modoCaso}, ${gesto})`, async ({ page }) => {
      await sinPortapapelesNiPantalla(page);
      await page.setViewportSize({ width: ancho, height: alto });
      await abrir(page, ruta('tipos', 'texto', modoCaso));
      await desplegar(page);
      await boton(page, 'Copiar enlace').click();
      await expect(page.getByRole('textbox')).toBeVisible();
      if (gesto === 'botón') {
        await desplegar(page);
        await boton(page, 'Opciones').click();
        await boton(page, 'Pantalla completa').click();
        // Precisión del contrato: el aviso se muestra dentro de «Opciones».
        await expect(panel(page)).toContainText('La pantalla completa no está disponible');
      }
      else {
        await page.evaluate(() => (document.activeElement as HTMLElement).blur());
        await page.keyboard.press('f');
      }
      const avisos = page.getByText(/La pantalla completa no está disponible/);
      await expect(avisos.first()).toBeAttached();
      // El texto solo accesible mide 1×1: se exige una copia a la vista.
      const visibles = await avisos.evaluateAll((els) =>
        els.filter((e) => {
          const r = e.getBoundingClientRect();
          const enPantalla = r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
          return e.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && r.width > 1 && r.height > 1 && enPantalla;
        }).length,
      );
      expect(visibles, 'avisos a la vista').toBeGreaterThan(0);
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
  await combo(page, 'Capítulo').selectOption('referencias');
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

// R2c-3 / R3c-1: Atrás con un panel o la alternativa del enlace abiertos deja un foco útil.
for (const nombre of PANELES) {
  test(`R2c-3 Atrás a otro capítulo con «${nombre}» abierto`, async ({ page }) => {
    await dosCapitulos(page);
    await boton(page, nombre).click();
    await expect(panel(page)).toBeVisible();
    await comprobarTrasAtras(page, capitulos[0]!.titulo);
  });
}

test('R2c-3 Atrás al índice con un panel abierto', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('link', { name: capitulos[0]!.titulo }).click();
  await boton(page, 'Guía de repaso').click();
  await expect(panel(page)).toBeVisible();
  await comprobarTrasAtras(page, null);
});

test('R3c-1 Atrás a otro capítulo con el enlace manual abierto', async ({ page }) => {
  await sinPortapapelesNiPantalla(page);
  await dosCapitulos(page);
  await boton(page, 'Copiar enlace').click();
  await expect(page.getByRole('textbox')).toBeFocused();
  await comprobarTrasAtras(page, capitulos[0]!.titulo);
  await expect(page.getByRole('textbox')).toHaveCount(0);
});
