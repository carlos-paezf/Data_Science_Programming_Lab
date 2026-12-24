// Regresiones de las tres revisiones de la candidata 1 (diseno-1.2.md §9) y D4.
import type { CDPSession, Page } from '@playwright/test';
import { generarTraza } from '../src/domain';
import { abrir, abrirOpciones, boton, casos, expect, panel, paso, region, reposar, revelar, ruta, tamano, test } from './apoyo';
import { varianteDe } from './contenido';

const enBarra = (page: Page) => page.locator('.barra .principal');
const centro = async (page: Page) => {
  const c = (await enBarra(page).boundingBox())!;
  return { x: c.x + c.width / 2, y: c.y + c.height / 2 };
};
/** La cadena de índices: de la versión 01 (-1) se pasa a la 03 (índice 3). */
const SIGUE = /Probar con el índice 3/;
const version = (page: Page) => new URL(page.url()).hash.match(/v=(\d+)/)?.[1];
const quieto = async (page: Page, momento: string) => {
  await page.waitForTimeout(350);
  expect(version(page), momento).toBe('01');
};
const flechas = async (page: Page, n: number) => {
  for (let i = 0; i < n; i += 1) await page.keyboard.press('ArrowRight');
  await reposar(page);
};
/** Estudiar, con la predicción resuelta sin responder, en la línea `hasta`. */
async function resueltaEn(page: Page, hasta: number) {
  await abrir(page, ruta('indices', 'ultimo', 'exploracion'));
  await flechas(page, 2);
  await revelar(page);
  await flechas(page, hasta - 2);
}

// ---- E1 ----
test('E1: tras el último tic, un clic inmediato no cambia de ejercicio; con 700 ms en pantalla, sí', { tag: '@critico' }, async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 1200 });
  await abrir(page, ruta('indices', 'ultimo'));
  await paso(page).fill('3');
  await boton(page, 'Reproducir').click();
  const punto = await page.waitForFunction(
    () => {
      const b = document.querySelector('.barra .principal');
      if (!b?.textContent?.startsWith('Probar con')) return null;
      const r = b.getBoundingClientRect();
      return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
    },
    null,
    { polling: 'raf' },
  );
  const { x, y } = (await punto.jsonValue())!;
  await page.mouse.click(x, y);
  await quieto(page, 'clic justo después del último tic');
  await page.waitForTimeout(500);
  await page.mouse.click(x, y);
  await expect.poll(() => version(page)).toBe('03');
});

test.describe('E1 con el dedo', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const tocar = async (cdp: CDPSession, p: { x: number; y: number }, mientras: () => Promise<unknown>) => {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [p] });
    await mientras();
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  };
  const ideaALaVista = async (page: Page) => {
    await page.locator('.caso [data-idea]').evaluate((e) => e.scrollIntoView({ block: 'center' }));
    await expect(enBarra(page)).toHaveText(SIGUE);
  };
  async function cierreSinIdea(page: Page) {
    await resueltaEn(page, 3);
    // Sin que la idea haya llegado a verse: se ejecuta la última línea desde arriba.
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.keyboard.press('ArrowRight');
    await reposar(page);
    await expect(enBarra(page)).toHaveText('Ver la idea clave');
  }

  for (const [como, espera] of [['enseguida', 0], ['con el dedo apoyado 800 ms después', 800]] as const) {
    test(`la idea entra en pantalla con el dedo apoyado y se suelta ${como}: no cambia de ejercicio`, async ({ page, context }) => {
      await cierreSinIdea(page);
      const cdp = await context.newCDPSession(page);
      await tocar(cdp, await centro(page), async () => {
        await ideaALaVista(page);
        // Aunque pasen más de 700 ms: la acción no se ofrecía al empezar el gesto.
        await page.waitForTimeout(espera);
      });
      await quieto(page, 'soltar sobre una acción que no se ofrecía al apoyar');
    });
  }

  test('la siguiente acción, ya 700 ms en pantalla, cambia de ejercicio con un toque', async ({ page }) => {
    await cierreSinIdea(page);
    await ideaALaVista(page);
    await page.waitForTimeout(800);
    await enBarra(page).tap();
    await expect.poll(() => version(page)).toBe('03');
  });

  test('«Ir a las opciones» que cambia a «Comprobar» con el dedo apoyado no actúa', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await abrir(page, ruta('indices', 'ultimo', 'exploracion'));
    await flechas(page, 2);
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(enBarra(page)).toHaveText('Ir a las opciones');
    const cdp = await page.context().newCDPSession(page);
    await tocar(cdp, await centro(page), async () => {
      await page.locator('.panel-fase .opcion').nth(1).evaluate((e) => e.scrollIntoView({ block: 'center' }));
      await expect(enBarra(page)).toHaveText('Comprobar mi respuesta');
    });
    await page.waitForTimeout(300);
    await expect(page.getByText(/Elige una (opción|respuesta)/)).toHaveCount(0);
    expect(await page.evaluate(() => document.activeElement?.matches('input') ?? false), 'no se movió el foco a las opciones').toBe(false);
  });
});

for (const [ancho, alto] of [[390, 844], [1280, 1200]] as const) {
  test.describe(`E1 toques seguidos ${ancho}×${alto}`, () => {
    test.use({ viewport: { width: ancho, height: alto }, hasTouch: true, isMobile: ancho < 700 });
    test('a 0, 300 y 600 ms de la última línea no cambia de ejercicio; más tarde, sí', { tag: '@critico' }, async ({ page }) => {
      await resueltaEn(page, 3);
      await page.waitForTimeout(800);
      await expect(enBarra(page)).toHaveText('Ejecutar línea 4');
      const p = await centro(page);
      // Los plazos se cuentan desde que la última línea cambia el rótulo, que es cuando se ofrece la acción siguiente.
      // Los toques los lanza la propia página: desde fuera, con la máquina cargada, el de 600 ms llega pasados los 700.
      await page.evaluate(({ x, y }) => {
        const barra = document.querySelector('.caso .barra')!;
        const tocar = () => {
          const destino = document.elementFromPoint(x, y)!;
          const datos = { bubbles: true, cancelable: true, composed: true, clientX: x, clientY: y, detail: 1 };
          destino.dispatchEvent(new PointerEvent('pointerdown', { ...datos, pointerType: 'touch' }));
          destino.dispatchEvent(new MouseEvent('mousedown', datos));
          destino.dispatchEvent(new PointerEvent('pointerup', { ...datos, pointerType: 'touch' }));
          destino.dispatchEvent(new MouseEvent('mouseup', datos));
          destino.dispatchEvent(new PointerEvent('click', { ...datos, pointerType: 'touch' }));
        };
        const vigia = new MutationObserver(() => {
          if (barra.querySelector('.principal')?.textContent?.startsWith('Ejecutar')) return;
          vigia.disconnect();
          for (const ms of [0, 300, 600]) setTimeout(tocar, ms);
          setTimeout(() => ((window as unknown as { hecho: boolean }).hecho = true), 620);
        });
        vigia.observe(barra, { subtree: true, childList: true, characterData: true });
      }, p);
      await page.touchscreen.tap(p.x, p.y);
      await page.waitForFunction(() => (window as unknown as { hecho?: boolean }).hecho);
      await expect(paso(page)).toHaveValue('4');
      await quieto(page, 'tres toques tras la última línea');
      // Sin tocar nada más, la persona llega a la idea y, 700 ms después, avanza.
      if ((await enBarra(page).innerText()) === 'Ver la idea clave') {
        await enBarra(page).tap();
        await expect(enBarra(page)).toHaveText(SIGUE);
      }
      await page.waitForTimeout(800);
      await enBarra(page).tap();
      await expect.poll(() => version(page)).toBe('03');
    });
  });
}

for (const dedo of [false, true]) {
  test.describe(`tres pulsaciones en «Comprobar» con ${dedo ? 'el dedo' : 'el ratón'}`, () => {
    test.use({ hasTouch: dedo });
    test('a 0, 300 y 600 ms no ejecutan la línea siguiente; tras una pausa, sí', { tag: '@critico' }, async ({ page }) => {
      await abrir(page, ruta('indices', 'ultimo', 'exploracion'));
      await flechas(page, 2);
      await page.getByRole('radiogroup', { name: 'Tu predicción' }).getByRole('radio').first().check();
      await expect(enBarra(page)).toHaveText('Comprobar mi respuesta');
      await page.waitForTimeout(800);
      const p = await centro(page);
      // Desde la página, para que los plazos no dependan de la carga del equipo.
      await page.evaluate(async ({ x, y, dedo: tactil }) => {
        for (let n = 1; n <= 3; n += 1) {
          const destino = document.elementFromPoint(x, y)!;
          const datos = { bubbles: true, cancelable: true, composed: true, clientX: x, clientY: y, detail: tactil ? 1 : n };
          const pointerType = tactil ? 'touch' : 'mouse';
          destino.dispatchEvent(new PointerEvent('pointerdown', { ...datos, pointerType }));
          destino.dispatchEvent(new MouseEvent('mousedown', datos));
          destino.dispatchEvent(new PointerEvent('click', { ...datos, pointerType }));
          await new Promise((r) => setTimeout(r, 300));
        }
      }, { ...p, dedo });
      await expect(region(page, 'Predicción')).toContainText('Elegiste:');
      await expect(paso(page)).toHaveValue('2');
      await page.waitForTimeout(600);
      if (dedo) await enBarra(page).tap();
      else await enBarra(page).click();
      await expect(paso(page)).toHaveValue('3');
    });
  });
}

test('E1: cinco clics de ratón cada 300 ms no cruzan la pausa ni bloquean el siguiente gesto', { tag: '@critico' }, async ({ page }) => {
  await abrir(page, ruta('indices', 'ultimo', 'exploracion'));
  const p = await centro(page);
  await page.mouse.move(p.x, p.y);
  // Como un navegador real: los clics seguidos aumentan `detail`.
  for (let n = 1; n <= 5; n += 1) {
    await page.mouse.down({ clickCount: n });
    await page.mouse.up({ clickCount: n });
    await page.waitForTimeout(300);
  }
  await expect(paso(page)).toHaveValue('2');
  await expect(boton(page, 'Ver explicación'), 'la predicción sigue pendiente').toBeVisible();
  await page.getByRole('radiogroup', { name: 'Tu predicción' }).getByRole('radio').first().click();
  await page.waitForTimeout(800);
  await boton(page, 'Comprobar mi respuesta').click();
  await expect(region(page, 'Predicción')).toContainText('Elegiste:');
});

// ---- E2 ----
const CAMBIADOS = '.caso > main .escenario :is(.celda.cambio, .celda.fantasma, .nombre.nuevo, .salida.cambio, .excepcion)';
/** Índices de los datos cambiados que ahora se ven enteros sobre la barra (o la llenan, si no caben). */
const vistos = (page: Page) =>
  page.locator(CAMBIADOS).evaluateAll((els) => {
    const techo = document.querySelector('.caso .barra')!.getBoundingClientRect().top;
    return els.flatMap((e, i) => {
      const r = e.getBoundingClientRect();
      return Math.min(r.bottom, techo) - Math.max(r.top, 0) >= Math.min(r.height, techo) - 2 ? [i] : [];
    });
  });
const foto = (page: Page) =>
  page.locator(CAMBIADOS).evaluateAll((els) => JSON.stringify([scrollY, ...els.map((e) => { const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top)]; })]));

for (const [ancho, alto] of [[320, 640], [844, 390], [390, 844]] as const) {
  for (const [capitulo, variante] of [['indices', 'fuera'], ['indices', 'vacia'], ['referencias', 'alias-fuera']] as const) {
    test(`E2: ${capitulo}/${variante} a ${ancho}×${alto} al 140 %: «Ver qué cambió» siempre mueve y acaba desapareciendo`, async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: alto });
      await abrir(page, ruta(capitulo, variante));
      await tamano(page, '140');
      await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
      const lineas = casos.find((c) => c.capitulo === capitulo && c.variante === variante)!.pasos;
      const ver = boton(page, 'Ver qué cambió');
      for (let p = 1; p <= lineas; p += 1) {
        await page.evaluate(() => window.scrollTo(0, 0));
        await flechas(page, 1);
        // En la pregunta el botón no se ofrece: la línea ya ejecutada se sigue en el enunciado.
        if (await page.locator('.panel-fase[data-fase="pregunta"]').count()) continue;
        const total = await page.locator(CAMBIADOS).count();
        const alcanzados = new Set(await vistos(page));
        for (let n = 0; n < total + 2 && (await ver.count()); n += 1) {
          const antes = await foto(page);
          await ver.click();
          await reposar(page);
          expect.soft(await foto(page), `línea ${p}, pulsación ${n + 1}: algo se mueve`).not.toBe(antes);
          for (const i of await vistos(page)) alcanzados.add(i);
        }
        await expect.soft(ver, `línea ${p}: el botón desaparece`).toHaveCount(0);
        if (!(await ver.count())) expect.soft(alcanzados.size, `línea ${p}: se vieron los ${total} datos`).toBe(total);
      }
    });
  }
}

// ---- E3 y E4 ----
const NUMEROS: Record<number, string> = { 3: 'tres', 4: 'cuatro' };
for (const caso of casos) {
  test(`E3 y E4: ${caso.nombre}: cuántas opciones hay y qué hizo la línea ya ejecutada`, async ({ page }) => {
    const v = varianteDe(caso.capitulo, caso.variante);
    const n = v.prediccion.opciones.length;
    const hizo = generarTraza(caso.capitulo, caso.variante).pasos[caso.pausa - 1]!.operacion.narracion.frase;
    await abrir(page, ruta(caso.capitulo, caso.variante, 'exploracion'));
    await flechas(page, caso.pausa);
    const prediccion = region(page, 'Predicción');
    await expect.soft(prediccion, 'E3').toContainText(new RegExp(`(^|\\D)(${n}|${NUMEROS[n]}) opciones`, 'i'));
    await expect.soft(page.locator('body'), 'E4: nada antes de responder').not.toContainText(hizo);
    await revelar(page);
    await expect.soft(prediccion, 'E4: resuelta, explica la línea ejecutada').toContainText(hizo);
  });
}

// ---- Foco y D4 ----
for (const gesto of ['teclado', 'ratón'] as const) {
  test(`pedir la última pista con ${gesto} no deja el foco en el cuerpo`, async ({ page }) => {
    await abrir(page, ruta('indices', 'ultimo', 'exploracion'));
    await flechas(page, 2);
    const total = varianteDe('indices', 'ultimo').prediccion.pistas.length;
    const pedir = boton(page, 'Pedir una pista');
    for (let i = 0; i < total; i += 1) {
      if (gesto === 'ratón') await pedir.click();
      else {
        await pedir.focus();
        await page.keyboard.press('Enter');
      }
      await expect(region(page, 'Predicción')).toContainText(`Pista ${i + 1} de ${total}`);
    }
    await expect(pedir).toHaveCount(0);
    expect(await page.evaluate(() => Boolean(document.activeElement?.closest('.panel-fase'))), 'el foco sigue en la predicción').toBe(true);
  });
}

test('D4: en Opciones cada vista dice para qué sirve', async ({ page }) => {
  await abrir(page, ruta('indices', 'ultimo', 'exploracion'));
  await abrirOpciones(page);
  const texto = await panel(page).innerText();
  for (const vista of ['Estudiar', 'Presentación', 'Autoevaluarme']) {
    expect.soft(texto, vista).toMatch(new RegExp(`${vista}: [^\\n]{20,}\\.`));
  }
});

// Candidata 2: sin hueco entre filas, el selector pisaba las colas de «y» y «p» del título.
for (const [ancho, alto] of [[320, 640], [390, 844]] as const)
  test(`cabecera a ${ancho}×${alto}: ni el título ni «Ver las líneas» tocan lo que tienen debajo`, async ({ page }) => {
    await page.setViewportSize({ width: ancho, height: alto });
    for (const capitulo of ['tipos', 'indices', 'referencias']) {
      await page.goto(`./#/caso/${capitulo}`);
      const caja = async (selector: string) => (await page.locator(selector).first().boundingBox())!;
      const [titulo, selector, lineas, primera] = [await caja('h1'), await caja('.selector-variante select'), await caja('.ver-lineas'), await caja('[data-linea="L1"]')];
      expect.soft(selector.y - (titulo.y + titulo.height), `${capitulo}: bajo el título`).toBeGreaterThanOrEqual(3);
      expect.soft(primera.y - (lineas.y + lineas.height), `${capitulo}: bajo «Ver las líneas»`).toBeGreaterThanOrEqual(2);
    }
  });
