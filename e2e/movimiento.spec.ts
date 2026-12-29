// Bloque C: movimiento por fases, estado final al interrumpir, movimiento reducido y ritmo automático (S9).
import type { Page } from '@playwright/test';
import { capitulos } from '../src/content';
import { generarTraza } from '../src/domain';
import { explicacionDe, textoDe } from '../src/domain/explicacion';
import { abrir, boton, combo, cursor, ejecutar, expect, paso, region, ruta, test, velocidad, vigilarContexto } from './apoyo';

/** Animaciones sin terminar dentro del contenido (los diálogos tienen la suya propia). */
const pendientes = (page: Page) =>
  page.evaluate(() =>
    document.getAnimations().filter((a) => {
      const e = (a.effect as KeyframeEffect | null)?.target;
      return Boolean(e?.closest('main')) && !e!.closest('dialog') && a.playState !== 'finished' && a.playState !== 'idle';
    }).length,
  );
const dibujo = (page: Page) =>
  region(page, 'Diagrama').locator('[data-nombre], [data-celda], [data-caja], path[data-flecha]').evaluateAll((els) =>
    els.map((e) => {
      const r = e.getBoundingClientRect();
      const s = getComputedStyle(e);
      return `${e.textContent} ${[r.x + scrollX, r.y + scrollY, r.width, r.height].map(Math.round).join(' ')} ${s.opacity} ${s.transform} ${s.visibility}`;
    }),
  );
const dosFotogramas = (page: Page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));

for (const [capitulo, variante, p] of [['tipos', 'entero', 2], ['indices', 'ultimo', 3], ['referencias', 'copia', 3]] as const) {
  for (const [gesto, hacer] of [
    ['retroceder', (page: Page) => boton(page, 'Retroceder').click()],
    ['saltar', (page: Page) => paso(page).fill('1')],
    ['reiniciar', (page: Page) => boton(page, 'Reiniciar').click()],
    ['cambiar de caso', (page: Page) => combo(page, 'Variante').selectOption({ index: variante === 'entero' ? 0 : 3 })],
    ['abrir la ayuda', (page: Page) => boton(page, 'Ayuda').click()],
  ] as const) {
    test(`${capitulo}: ${gesto} a mitad de secuencia deja el estado final`, async ({ page }) => {
      await abrir(page, ruta(capitulo, variante));
      await paso(page).fill(String(p - 1));
      await ejecutar(page).click();
      await dosFotogramas(page);
      expect(await pendientes(page), 'al ejecutar sí hay movimiento').toBeGreaterThan(0);
      await hacer(page);
      await dosFotogramas(page);
      await expect.poll(() => pendientes(page), { timeout: 200 }).toBe(0);
      if (gesto !== 'cambiar de caso') {
        const tras = await dibujo(page);
        const q = await paso(page).evaluate((e: HTMLInputElement) => e.value);
        await page.goto('about:blank');
        await abrir(page, ruta(capitulo, variante));
        await paso(page).fill(q);
        await dosFotogramas(page);
        expect(tras, 'igual que llegar directamente').toEqual(await dibujo(page));
      }
    });
  }

  test(`${capitulo}: saltar no anima y pulsar rápido sustituye la secuencia`, async ({ page }) => {
    await abrir(page, ruta(capitulo, variante));
    await paso(page).fill(String(p));
    await dosFotogramas(page);
    expect(await pendientes(page)).toBe(0);
    await boton(page, 'Reiniciar').click();
    for (let i = 0; i < p; i += 1) await ejecutar(page).click();
    await expect(paso(page)).toHaveValue(String(p));
    await page.evaluate(() => document.getAnimations().forEach((a) => a.finish()));
    const rapido = await dibujo(page);
    await paso(page).fill('0');
    await paso(page).fill(String(p));
    expect(rapido).toEqual(await dibujo(page));
  });

  test(`${capitulo}: movimiento reducido sin animaciones y con los mismos textos`, async ({ browser, baseURL }) => {
    const leer = async (reducedMotion: 'reduce' | 'no-preference') => {
      const context = await browser.newContext({ baseURL, reducedMotion, viewport: { width: 1280, height: 720 } });
      const problemas = await vigilarContexto(context, baseURL!);
      const page = await context.newPage();
      await page.addInitScript(() => {
        (window as unknown as { inicios: number }).inicios = 0;
        for (const t of ['animationstart', 'transitionstart']) {
          document.addEventListener(t, (e) => { if ((e.target as Element).closest('main')) (window as unknown as { inicios: number }).inicios++; }, true);
        }
      });
      await abrir(page, ruta(capitulo, variante));
      await paso(page).fill(String(p - 1));
      await ejecutar(page).click();
      await dosFotogramas(page);
      const inicios = await page.evaluate(() => (window as unknown as { inicios: number }).inicios);
      await page.evaluate(() => document.getAnimations().forEach((a) => a.finish()));
      const texto = await page.locator('main').innerText();
      await context.close();
      expect(problemas).toEqual([]);
      return { inicios, texto };
    };
    const reducido = await leer('reduce');
    const normal = await leer('no-preference');
    expect(reducido.inicios).toBe(0);
    expect(normal.inicios).toBeGreaterThan(0);
    expect(reducido.texto).toBe(normal.texto);
  });
}

// Ritmo del contrato: primer paso a los 300 ms; después transición 1200/v y lectura max(1600, (1200 + 45·L)/v).
// L es el largo de toda la explicación que se ve (DSP-2.1 P16), no solo de su primera frase.
for (const v of ['0.5', '1', '2'] as const) {
  for (const [capitulo, variante] of [['referencias', 'alias'], ['tipos', 'entero']] as const) {
    test(`ritmo automático a ${v}× (${capitulo}/${variante})`, async ({ page }) => {
      const frases = generarTraza(capitulos.find((c) => c.id === capitulo)!.id, variante).pasos.map((x) => x.operacion.narracion.frase);
      await page.clock.install({ time: 0 });
      await abrir(page, ruta(capitulo, variante));
      await velocidad(page, v);
      await page.clock.pauseAt(60_000);
      await boton(page, 'Reproducir').click();
      await page.clock.runFor(250);
      expect(await cursor(page)).toBe(0);
      await page.clock.runFor(100);
      await expect(paso(page)).toHaveValue('1');
      await expect(region(page, 'Explicación')).toContainText(frases[0]!);
      const largos = frases.map((_, i) => textoDe(explicacionDe(capitulo, variante, i + 1)!).length);
      for (let p = 2; p <= frases.length; p += 1) {
        const k = Number(v);
        const espera = 1200 / k + Math.max(1600, (1200 + 45 * largos[p - 2]!) / k);
        await page.clock.runFor(espera - 120);
        expect(await cursor(page), `línea ${p} no antes de ${Math.round(espera)} ms`).toBe(p - 1);
        await page.clock.runFor(240);
        await expect(paso(page)).toHaveValue(String(p));
      }
    });
  }
}
