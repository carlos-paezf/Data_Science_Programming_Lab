// En proyección no sobra nada: ni alto ni ancho, en las 11 variantes y en las tres fases de la evaluación.
import type { Page } from '@playwright/test';
import { abrir, boton, casos, expect, ruta, test } from './apoyo';

// Exceso: cuánto sobresale el contenido. `scrollbar-gutter: stable` reserva a propósito el ancho de una
// barra en Exploración y Evaluación (scrollWidth queda por debajo de clientWidth): eso no es exceso.
// El hueco se acota a ese ancho para detectar cualquier otra franja vacía.
const BARRA = 17;
const medir = (page: Page) =>
  page.evaluate(async () => {
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    document.getAnimations().forEach((a) => a.finish());
    const d = document.documentElement;
    return {
      alto: Math.max(0, d.scrollHeight - d.clientHeight),
      ancho: Math.max(0, d.scrollWidth - d.clientWidth),
      huecoDerecho: window.innerWidth - Math.round(document.querySelector('.dspl')!.getBoundingClientRect().right),
    };
  });

for (const [ancho, alto] of [[1280, 720], [1366, 768]] as const) {
  for (const caso of casos) {
    test(`sin desplazamiento ${ancho}×${alto} en evaluación: ${caso.nombre}`, async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: alto });
      await abrir(page, ruta(caso.capitulo, caso.variante, 'evaluacion'));
      const comprobar = async (fase: string) => {
        const m = await medir(page);
        expect.soft({ alto: m.alto, ancho: m.ancho }, fase).toEqual({ alto: 0, ancho: 0 });
        expect.soft(m.huecoDerecho, `${fase}: franja vacía a la derecha`).toBeLessThanOrEqual(BARRA);
      };
      await comprobar('bloqueada');
      await boton(page, 'Revelar respuesta').click();
      await expect(boton(page, 'Confirmar revelación')).toBeVisible();
      await comprobar('confirmación');
      await boton(page, 'Confirmar revelación').click();
      await expect(boton(page, 'Nueva predicción')).toBeVisible();
      await comprobar('revelada');
    });
  }
}
