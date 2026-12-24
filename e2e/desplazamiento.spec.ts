// En proyección y en portátil no sobra ancho en las 11 variantes, con la predicción pendiente ni resuelta.
// El alto de la predicción pendiente ya no está obligado a caber entero (C11): lo que debe verse está en matriz.spec.ts.
import type { Page } from '@playwright/test';
import { abrir, casos, expect, revelar, ruta, test } from './apoyo';

// `scrollbar-gutter: stable` reserva a propósito el ancho de una barra: eso no es exceso.
const BARRA = 17;
const medir = (page: Page) =>
  page.evaluate(async () => {
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    document.getAnimations().forEach((a) => a.finish());
    const d = document.documentElement;
    return {
      ancho: Math.max(0, d.scrollWidth - d.clientWidth),
      huecoDerecho: window.innerWidth - Math.round(document.querySelector('.dspl')!.getBoundingClientRect().right),
    };
  });

for (const [ancho, alto] of [[1280, 720], [1366, 768]] as const) {
  for (const caso of casos) {
    test(`sin desborde ni franja ${ancho}×${alto} en autoevaluación: ${caso.nombre}`, async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: alto });
      await abrir(page, ruta(caso.capitulo, caso.variante, 'evaluacion'));
      const comprobar = async (fase: string) => {
        const m = await medir(page);
        expect.soft(m.ancho, fase).toBe(0);
        expect.soft(m.huecoDerecho, `${fase}: franja vacía a la derecha`).toBeLessThanOrEqual(BARRA);
      };
      await expect(page.locator('input[type="range"]'), 'abre en p*').toHaveValue(String(caso.pausa));
      await comprobar('pendiente');
      await revelar(page);
      await comprobar('respuesta');
    });
  }
}
