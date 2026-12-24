// Matriz de ventanas de DSP-1.2, con la barra de desplazamiento visible: 100 y 140 %, fuente del sistema y ancha,
// zoom simulado, orientación y lo que debe verse sin desplazarse.
import type { Locator, Page } from '@playwright/test';
import { abrir, boton, casos, ejecutar, elegir, expect, opciones, paso, pregunta, principal, region, reposar, revelar, ruta, tamano, test } from './apoyo';
import { auditar } from './auditoria';
import { textoOpcion } from './contenido';

test.use({ launchOptions: { ignoreDefaultArgs: ['--hide-scrollbars'] } });

const VENTANAS = [[320, 640], [390, 844], [699, 900], [700, 900], [768, 1024], [820, 1180], [1024, 768], [1099, 800], [1100, 800], [1280, 720], [1366, 768], [1363, 936], [844, 390]] as const;
const ANCHA = 'body, body button, body select, body input { font-family: Verdana, "DejaVu Sans", sans-serif !important }';
const flechas = async (page: Page, n: number) => {
  for (let i = 0; i < n; i += 1) await page.keyboard.press('ArrowRight');
  await reposar(page);
};

async function revisar(page: Page, momento: string) {
  await reposar(page);
  expect.soft(await auditar(page), momento).toEqual([]);
  expect.soft(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `${momento}: desborde horizontal`).toBeLessThanOrEqual(0);
}

/** Los estados de referencias (dos listas) y de la excepción de índices. */
async function estados(page: Page, t: string, ancha: boolean) {
  for (const [c, v, p] of [['referencias', 'copia', 2], ['indices', 'vacia', 2]] as const) {
    await page.goto('about:blank');
    await abrir(page, ruta(c, v, 'exploracion'));
    if (ancha) await page.addStyleTag({ content: ANCHA });
    await tamano(page, t);
    await revisar(page, `${c}: inicio`);
    await flechas(page, p);
    await revisar(page, `${c}: pregunta`);
    await elegir(page, textoOpcion(c, v, false));
    await principal(page).click();
    await revisar(page, `${c}: respuesta`);
    await ejecutar(page).click();
    if (c === 'referencias') await ejecutar(page).click();
    await revisar(page, `${c}: cierre`);
    await page.evaluate(() => sessionStorage.clear());
  }
}

for (const ancha of [false, true]) {
  test.describe(ancha ? 'fuente ancha' : 'fuente del sistema', () => {
    // La fuente ancha se inyecta desde la prueba; la CSP del producto se comprueba en el resto.
    test.use({ bypassCSP: ancha });
    for (const [ancho, alto] of VENTANAS) {
      for (const t of ['100', '140']) {
        test(`${ancho}×${alto} al ${t} %: sin solapes, recortes ni desborde`, async ({ page }) => {
          test.slow();
          await page.setViewportSize({ width: ancho, height: alto });
          await estados(page, t, ancha);
        });
      }
    }
  });
}

/** Dentro de la ventana, por encima de la barra y sin nada delante. */
async function aLaVista(l: Locator, nombre: string) {
  await expect.soft(l.first(), nombre).toBeVisible();
  const ok = await l.first().evaluate((e) => {
    const r = e.getBoundingClientRect();
    const puntos = [[r.left + r.width / 2, r.top + 2], [r.left + r.width / 2, r.bottom - 2]] as const;
    return {
      dentro: r.top >= -1 && r.bottom <= innerHeight + 1 && r.left >= -1 && r.right <= innerWidth + 1,
      libre: puntos.every(([x, y]) => {
        const t = document.elementFromPoint(x, y);
        return Boolean(t && (e === t || e.contains(t) || t.contains(e)));
      }),
    };
  });
  expect.soft(ok, nombre).toEqual({ dentro: true, libre: true });
}

// C11: sin desplazar, pregunta, línea y las cuatro opciones enteras sobre la barra, en las 11 variantes.
for (const [ancho, alto] of [[1280, 720], [1024, 768]] as const) {
  for (const caso of casos) {
    test(`${ancho}×${alto}: pregunta, línea y cuatro opciones a la vista (${caso.nombre})`, { tag: '@critico' }, async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: alto });
      await abrir(page, ruta(caso.capitulo, caso.variante, 'exploracion'));
      await flechas(page, caso.pausa);
      expect(await page.evaluate(() => scrollY), 'sin desplazar').toBe(0);
      await aLaVista(pregunta(page), 'pregunta');
      await aLaVista(page.locator(`[data-linea="L${caso.pausa}"]`), 'línea');
      const etiquetas = opciones(page).locator('label');
      await expect(etiquetas).toHaveCount(4);
      for (let i = 0; i < 4; i += 1) await aLaVista(etiquetas.nth(i), `opción ${i + 1}`);
    });
  }
}

// En una columna: pregunta, línea, diagrama y acción a 390×844; pregunta, línea y acción a 320×640.
for (const [ancho, alto] of [[390, 844], [320, 640]] as const) {
  for (const caso of casos) {
    test(`${ancho}×${alto}: lo esencial de cada momento sin desplazar (${caso.nombre})`, { tag: '@critico' }, async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: alto });
      await abrir(page, ruta(caso.capitulo, caso.variante, 'exploracion'));
      for (const p of [0, caso.pausa]) {
        await flechas(page, p);
        await aLaVista(pregunta(page), `L${p}: pregunta`);
        await aLaVista(page.locator(`[data-linea="L${p || 1}"]`), `L${p}: línea`);
        await aLaVista(principal(page), `L${p}: acción`);
        if (ancho === 390) await aLaVista(region(page, 'Diagrama').locator('.lienzo'), `L${p}: diagrama`);
      }
    });
  }
}

test.describe('320×640 con fuente ancha', () => {
  test.use({ bypassCSP: true });
  for (const caso of casos) {
    test(`al empezar, pregunta, primera línea y acción sin desplazar (${caso.nombre})`, { tag: '@critico' }, async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      await abrir(page, ruta(caso.capitulo, caso.variante, 'exploracion'));
      await page.addStyleTag({ content: ANCHA });
      await reposar(page);
      expect(await page.evaluate(() => scrollY), 'sin desplazar').toBe(0);
      await aLaVista(pregunta(page), 'pregunta');
      await aLaVista(page.locator('[data-linea="L1"]'), 'línea 1');
      await aLaVista(principal(page), 'acción');
    });
  }
});

test('390×844: en una columna el código muestra dos líneas y deja ver el resto a demanda', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await abrir(page, ruta('referencias', 'alias'));
  const visibles = page.locator('[data-linea]:visible');
  await expect(visibles).toHaveCount(2);
  await boton(page, 'Ver las 4 líneas').click();
  await expect(visibles).toHaveCount(4);
  await boton(page, 'Ver menos líneas').click();
  await flechas(page, 4);
  await expect(visibles).toHaveCount(2);
  await expect(page.locator('[data-linea="L3"]:visible, [data-linea="L4"]:visible')).toHaveCount(2);
});

test('dos columnas: el diagrama no se mueve entre pasos; el alto de la pregunta está reservado', async ({ page }) => {
  for (const [ancho, alto] of [[1024, 768], [1280, 720]] as const) {
    await page.setViewportSize({ width: ancho, height: alto });
    for (const [c, v, p] of [['tipos', 'entero', 1], ['indices', 'ultimo', 2], ['referencias', 'copia', 2]] as const) {
      await page.goto('about:blank');
      await abrir(page, ruta(c, v, 'exploracion'));
      const sitio = () => region(page, 'Diagrama').evaluate((e) => Math.round(e.getBoundingClientRect().top + scrollY));
      const vistos = [await sitio()];
      for (let i = 0; i < p; i += 1) {
        await flechas(page, 1);
        vistos.push(await sitio());
      }
      await revelar(page);
      vistos.push(await sitio());
      while (await ejecutar(page).count()) {
        await ejecutar(page).click();
        await reposar(page);
        vistos.push(await sitio());
      }
      expect.soft(Math.max(...vistos) - Math.min(...vistos), `${c} ${ancho}: ${vistos.join(',')}`).toBeLessThanOrEqual(1);
      await page.evaluate(() => sessionStorage.clear());
    }
  }
});

test('móvil al 140 %: los valores del diagrama crecen al menos 1,2 veces', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const [c, v] of [['tipos', 'texto'], ['indices', 'ultimo'], ['referencias', 'copia']] as const) {
    await page.goto('about:blank');
    await abrir(page, ruta(c, v));
    await flechas(page, 2);
    const letra = () => page.locator('.lienzo .valor, .lienzo .escalar > code').first().evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
    await tamano(page, '100');
    const antes = await letra();
    await tamano(page, '140');
    expect.soft((await letra()) / antes, c).toBeGreaterThanOrEqual(1.2);
    await tamano(page, '100');
  }
});

// Zoom del navegador SIMULADO: al 200 % el diseño ve una ventana CSS de la mitad y dos píxeles por píxel CSS.
// No es el zoom de la interfaz del navegador ni `Emulation.setPageScaleFactor` (que solo amplía sin reajustar).
for (const [ancho, alto] of [[640, 360], [683, 384], [512, 384]] as const) {
  test.describe(`zoom 200 % simulado sobre ${ancho * 2}×${alto * 2}`, () => {
    test.use({ viewport: { width: ancho, height: alto }, deviceScaleFactor: 2 });
    test('recorrido completo sin solapes ni desborde, y la acción operativa', async ({ page }) => {
      test.slow();
      await estados(page, '100', false);
      await expect(principal(page)).toBeInViewport({ ratio: 1 });
    });
  });
}

for (const [c, v, p] of [['referencias', 'alias', 2], ['indices', 'ultimo', 2]] as const) {
  test(`cambio de orientación con el caso abierto (${c})`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await abrir(page, ruta(c, v, 'exploracion'));
    await flechas(page, p);
    await elegir(page, textoOpcion(c, v));
    for (const [w, h] of [[844, 390], [390, 844], [1024, 768], [768, 1024]] as const) {
      await page.setViewportSize({ width: w, height: h });
      await revisar(page, `${w}×${h}`);
      await expect(paso(page)).toHaveValue(String(p));
      await expect(opciones(page).getByRole('radio', { name: textoOpcion(c, v), exact: true })).toBeChecked();
      await expect(principal(page)).toBeInViewport({ ratio: 1 });
    }
  });
}

test('orientación con la comparación abierta: sigue abierta y el foco vuelve a su botón', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await abrir(page, ruta('referencias', 'copia'));
  await flechas(page, 3);
  await boton(page, 'Comparar con asignación').click();
  await page.setViewportSize({ width: 844, height: 390 });
  await expect(page.locator('dialog:modal')).toHaveCount(1);
  await revisar(page, 'comparación apaisada');
  await page.keyboard.press('Escape');
  await expect(boton(page, 'Comparar con asignación')).toBeFocused();
});
