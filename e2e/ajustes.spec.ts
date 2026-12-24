// Ajustes de docs/diseno-1.2.md §8: D1 (términos plegados), D2 (desplazamiento al resolver), D3 («línea N»,
// nunca «LN») y D6 (contadores plegados). D5 está en evaluacion.spec.ts.
import type { Page } from '@playwright/test';
import { abrir, abrirDetalles, boton, casos, comprobarRespuesta, ejecutar, expect, opciones, panel, paso, principal, region, reposar, revelar, ruta, test } from './apoyo';
import { textoOpcion } from './contenido';

// ---- D1 ----
const desplegar = (page: Page) => page.getByRole('button', { name: '¿Qué significa?', exact: true });
const terminos = (page: Page) => page.getByRole('button', { name: /^¿Qué significa «.+»\?$/ });

test.describe('D1 en una columna, con toque', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  for (const capitulo of ['tipos', 'indices', 'referencias']) {
    test(`un solo botón muestra y oculta los términos (${capitulo})`, async ({ page }) => {
      await abrir(page, ruta(capitulo, undefined, 'exploracion'));
      await expect(desplegar(page)).toHaveCount(1);
      await expect(desplegar(page)).toHaveAttribute('aria-expanded', 'false');
      await expect(terminos(page), 'plegados').toHaveCount(0);
      await desplegar(page).tap();
      await expect(desplegar(page)).toHaveAttribute('aria-expanded', 'true');
      expect(await terminos(page).count()).toBeGreaterThan(3);
      await terminos(page).first().tap();
      await expect(terminos(page).first()).toHaveAttribute('aria-expanded', 'true');
      await desplegar(page).tap();
      await expect(desplegar(page)).toHaveAttribute('aria-expanded', 'false');
      await expect(terminos(page)).toHaveCount(0);
      await expect(paso(page)).toHaveValue('0');
    });
  }
});

test('D1 en una columna, con teclado: plegados fuera del recorrido de Tab; Enter y Espacio alternan', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await abrir(page, ruta('referencias', 'alias', 'exploracion'));
  await desplegar(page).focus();
  await page.keyboard.press('Tab');
  expect(await page.evaluate(() => document.activeElement?.getAttribute('aria-label') ?? '')).not.toContain('¿Qué significa «');
  await desplegar(page).focus();
  await page.keyboard.press('Enter');
  await expect(desplegar(page)).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Tab');
  await expect(terminos(page).first()).toBeFocused();
  await desplegar(page).focus();
  await page.keyboard.press('Space');
  await expect(desplegar(page)).toHaveAttribute('aria-expanded', 'false');
  await expect(terminos(page)).toHaveCount(0);
  await expect(paso(page), 'Espacio en un botón no reproduce').toHaveValue('0');
});

test('D1 en dos columnas los términos siguen a la vista, sin plegar', async ({ page }) => {
  await abrir(page, ruta('referencias', 'alias', 'exploracion'));
  await expect(terminos(page).first()).toBeVisible();
  await expect(desplegar(page)).toHaveCount(0);
});

// ---- D2 ----
/** Lo que D2 obliga a ver: los párrafos «Elegiste» y «Respuesta» (o el veredicto, si no hay respuesta aparte). */
const obligatorio = (page: Page) =>
  region(page, 'Predicción').locator('p').filter({ hasText: /^(Elegiste:|Respuesta:|Correcta\.|No es correcta\.|Viste la explicación)/ });

const geometria = (page: Page) =>
  page.evaluate(() => {
    const barra = document.querySelector('.barra')!.getBoundingClientRect().top;
    const cajas = [...document.querySelectorAll('[aria-label="Predicción"] p')]
      .filter((p) => /^(Elegiste:|Respuesta:|Correcta\.|No es correcta\.|Viste la explicación)/.test(p.textContent!.trim()))
      .map((p) => p.getBoundingClientRect());
    const tope = document.documentElement.scrollHeight - innerHeight;
    return { y: scrollY, tope, barra, arriba: Math.min(...cajas.map((c) => c.top)), abajo: Math.max(...cajas.map((c) => c.bottom)) };
  });

for (const [ancho, alto] of [[1280, 2000], [1280, 720], [390, 844], [320, 640]] as const) {
  for (const gesto of ['acierto', 'error', 'explicación'] as const) {
    test(`D2 ${ancho}×${alto}, ${gesto}: se ve la respuesta con el desplazamiento mínimo`, async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: alto });
      for (const [capitulo, v, p] of [['tipos', 'texto', 1], ['indices', 'fuera', 2], ['referencias', 'alias', 2]] as const) {
        await page.goto('about:blank');
        await abrir(page, ruta(capitulo, v, 'exploracion'));
        await page.evaluate(() => sessionStorage.clear());
        await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
        for (let i = 0; i < p; i += 1) await page.keyboard.press('ArrowRight');
        await expect(opciones(page)).toBeVisible();
        if (gesto !== 'explicación') await opciones(page).getByRole('radio', { name: textoOpcion(capitulo, v, gesto === 'acierto'), exact: true }).check();
        // El botón que resuelve se trae a la vista antes de medir: el desplazamiento de partida es el de quien va a pulsarlo.
        const control = gesto === 'explicación' ? boton(page, 'Ver explicación') : comprobarRespuesta(page);
        await control.scrollIntoViewIfNeeded();
        await reposar(page);
        const y0 = await page.evaluate(() => scrollY);
        await control.click();
        await expect(obligatorio(page).first()).toBeVisible();
        await reposar(page);
        const g = await geometria(page);
        expect.soft(g.arriba, `${capitulo}: lo primero, dentro de la ventana`).toBeGreaterThanOrEqual(-0.5);
        expect.soft(g.abajo, `${capitulo}: lo último, sobre la barra (${g.barra})`).toBeLessThanOrEqual(g.barra + 0.5);
        // Si la página se acorta al resolver, el navegador sube solo hasta su nuevo final: eso no es desplazar.
        const recortada = g.y < y0 && g.y >= g.tope - 1;
        if (Math.abs(g.y - y0) > 1 && !recortada) {
          // Dónde habría quedado todo sin moverse: si ya se veía, la página no debía desplazarse.
          const yaSeVeia = g.arriba + g.y - y0 >= 0 && g.abajo + g.y - y0 <= g.barra;
          expect.soft(yaSeVeia, `${capitulo}: se movió ${g.y - y0} px y ya se veía`).toBe(false);
          if (g.y > y0) expect.soft(g.barra - g.abajo, `${capitulo}: se desplazó de más`).toBeLessThanOrEqual(32);
        }
      }
    });
  }
}

// ---- D3 ----
const LN = /\bL ?\d+\b/;

/** Todo lo que se ve o se oye: texto visible, nombres, descripciones y valores del árbol accesible. */
async function percibido(page: Page) {
  const cdp = await page.context().newCDPSession(page);
  const { nodes } = await cdp.send('Accessibility.getFullAXTree');
  await cdp.detach();
  const ax = nodes
    .filter((n) => !n.ignored)
    .flatMap((n) => [n.name?.value, n.description?.value, n.value?.value, ...(n.properties ?? []).filter((p) => p.name === 'valuetext').map((p) => p.value.value)])
    .filter((v): v is string => typeof v === 'string');
  return [...(await page.locator('body').innerText()).split('\n'), ...ax];
}

for (const caso of casos) {
  test(`D3 «línea N», nunca «LN», en todo lo visible y anunciado: ${caso.nombre}`, async ({ page }) => {
    const hallados = new Set<string>();
    const mirar = async (momento: string) => {
      for (const t of await percibido(page)) if (LN.test(t)) hallados.add(`${momento}: ${t.trim().slice(0, 100)}`);
    };
    const paneles = async (nombres: string[]) => {
      for (const nombre of nombres) {
        await boton(page, nombre).click();
        await mirar(nombre);
        await page.keyboard.press('Escape');
        await expect(panel(page)).toHaveCount(0);
      }
    };
    await abrir(page, ruta(caso.capitulo, caso.variante, 'exploracion'));
    await mirar('paso 0');
    for (let p = 1; p <= caso.pausa; p += 1) {
      await ejecutar(page).click();
      await mirar(`paso ${p}`);
    }
    await abrirDetalles(page);
    await mirar('pregunta');
    await paneles(['Ayuda', 'Opciones']);
    await revelar(page);
    await mirar('respuesta');
    await region(page, 'Predicción').locator('summary').click();
    await mirar('ver más');
    const fin = caso.excepcion?.linea ?? caso.pasos;
    for (let p = caso.pausa + 1; p <= fin; p += 1) {
      await ejecutar(page).click();
      await expect(paso(page)).toHaveValue(String(p));
      await reposar(page);
      await mirar(`paso ${p}`);
    }
    await paneles(['Ayuda', 'Opciones']);
    const comparar = page.getByRole('button', { name: /^Comparar con/ });
    if (await comparar.count()) {
      await comparar.click();
      await mirar('comparación');
      const dialogo = panel(page);
      while (await dialogo.getByRole('button', { name: /^Ejecutar línea/ }).count()) {
        await dialogo.getByRole('button', { name: /^Ejecutar línea/ }).click();
        await mirar('comparación avanzada');
      }
      await mirar('comparación al final');
      await page.keyboard.press('Escape');
    }
    await page.goto('about:blank');
    await abrir(page, ruta(caso.capitulo, caso.variante, 'presentacion'));
    for (let p = 1; p <= fin; p += 1) {
      await page.keyboard.press('ArrowRight');
      await reposar(page);
      await mirar(`presentación ${p}`);
    }
    await paneles(['Ayuda docente']);
    await expect(principal(page)).toBeVisible();
    expect([...hallados]).toEqual([]);
  });
}

// ---- D6 ----
test('D6 los contadores están en «Ver detalles», plegado', async ({ page }) => {
  await abrir(page, ruta('referencias', 'alias', 'exploracion'));
  await ejecutar(page).click();
  await ejecutar(page).click();
  await revelar(page);
  const contadores = page.locator('[data-metrica]');
  await expect(contadores).toHaveCount(3);
  for (let i = 0; i < 3; i += 1) await expect(contadores.nth(i)).toBeHidden();
  await abrirDetalles(page);
  for (let i = 0; i < 3; i += 1) await expect(contadores.nth(i)).toBeVisible();
});
