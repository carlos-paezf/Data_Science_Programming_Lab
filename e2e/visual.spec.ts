// Proyección, tamaños de texto, contraste, solapes, recortes, movimiento reducido y capturas.
import { mkdirSync, writeFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { abrir, boton, expect, paso, ruta, test, vigilarContexto, tamano, ejecutar, PANELES, panel, revelar, reposar, todos } from './apoyo';
import { auditar, terminarAnimaciones } from './auditoria';

const RESOLUCIONES = [
  [1280, 720], [1366, 768], [1920, 1080], [2560, 1440], [3840, 2160], [390, 844],
] as const;

// Las capturas van a test-results; docs/evidencia solo se escribe con DSP_EVIDENCIA=1.
const CAPTURAS = process.env.DSP_EVIDENCIA === '1' ? 'docs/evidencia' : 'test-results/capturas';

const sinDesplazamiento = (page: Page) =>
  page.evaluate(() => ({ alto: document.documentElement.scrollHeight - window.innerHeight, ancho: document.documentElement.scrollWidth - window.innerWidth }));

for (const caso of todos) {
  test(`Presentación 1280×720 sin desplazamiento y legible: ${caso.nombre}`, async ({ page }) => {
    await abrir(page, ruta(caso.capitulo, caso.variante));
    for (let p = 0; p <= caso.pasos; p += 1) {
      await paso(page).fill(String(p));
      const d = await sinDesplazamiento(page);
      expect.soft(Math.max(0, d.alto), `paso ${p}: píxeles de desplazamiento vertical`).toBe(0);
      expect.soft(await auditar(page), `paso ${p}`).toEqual([]);
    }
  });
}

/** Estados representativos: inicial, escritura, error de lectura y evaluación bloqueada. */
const ESTADOS = [
  { nombre: 'inicial', url: ruta('referencias', 'alias'), p: 0 },
  { nombre: 'escritura', url: ruta('referencias', 'copia'), p: 3 },
  { nombre: 'error', url: ruta('indices', 'fuera'), p: 3 },
  { nombre: 'evaluacion-pendiente', url: ruta('referencias', 'alias', 'evaluacion'), p: null },
] as const;

for (const [ancho, alto] of RESOLUCIONES) {
  test(`${ancho}×${alto}: legibilidad, contraste y capturas`, async ({ page }) => {
    await page.setViewportSize({ width: ancho, height: alto });
    mkdirSync(CAPTURAS, { recursive: true });
    const cdp = await page.context().newCDPSession(page);
    for (const estado of ESTADOS) {
      await page.goto('about:blank');
      await abrir(page, estado.url);
      if (estado.p !== null) await paso(page).fill(String(estado.p));
      await terminarAnimaciones(page);
      expect.soft(await auditar(page), estado.nombre).toEqual([]);
      await page.evaluate(() => window.scrollTo(0, 0));
      // Captura reducida a 1280 px de ancho como máximo, en JPEG.
      const { data } = await cdp.send('Page.captureScreenshot', {
        format: 'jpeg',
        quality: 70,
        clip: { x: 0, y: 0, width: ancho, height: alto, scale: Math.min(1, 1280 / ancho) },
      });
      writeFileSync(`${CAPTURAS}/${ancho}x${alto}-${estado.nombre}.jpg`, Buffer.from(data, 'base64'));
    }
  });
}

for (const valor of ['85', '100', '115', '140']) {
  for (const [ancho, alto] of [[1280, 720], [1920, 1080], [390, 844]] as const) {
    test(`texto ${valor} % en ${ancho}×${alto}: sin recortes ni solapes`, async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: alto });
      for (const [nombre, url, p] of [
        ['escritura en exploración', ruta('referencias', 'copia', 'exploracion'), 3],
        ['error', ruta('indices', 'vacia'), 3],
        ['conversión', ruta('tipos', 'invalido'), 2],
        ['evaluación', ruta('referencias', 'copia-fuera', 'evaluacion'), null],
      ] as const) {
        await page.goto('about:blank');
        await abrir(page, url);
        await tamano(page, valor);
        if (p !== null) await paso(page).fill(String(p));
        expect.soft(await auditar(page), nombre).toEqual([]);
      }
    });
  }
}

// Orden único (§5): pregunta (en Presentación, el objetivo), código, memoria, panel, detalles y barra.
test('390 px: orden objetivo, código, diagrama, panel, detalles; en la barra quedan fijos los controles de avance y reproducción', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await abrir(page, ruta('referencias', 'alias'));
  await paso(page).fill('3');
  const arriba = async (n: string) => (await page.getByRole('region', { name: n, exact: true }).boundingBox())!.y;
  const ys = [await arriba('Objetivo'), await arriba('Código'), await arriba('Diagrama'), await arriba('Explicación'), (await page.locator('summary').filter({ hasText: /^Ver detalles/ }).boundingBox())!.y];
  expect(ys).toEqual([...ys].sort((a, b) => a - b));
  // Fijo es lo que sigue en el mismo punto de la ventana al desplazar; el resto va en el flujo.
  const posiciones = async (y: number) => {
    await page.evaluate((v) => window.scrollTo(0, v), y);
    return page.locator('button:visible, input[type="range"]:visible').evaluateAll((els) =>
      els.map((e) => ({ nombre: e.textContent!.trim() || e.getAttribute('aria-label'), y: e.getBoundingClientRect().top })),
    );
  };
  const antes = await posiciones(0);
  const despues = await posiciones(60);
  expect(await page.evaluate(() => scrollY), 'la página tiene algo que desplazar').toBe(60);
  const fijos = antes.filter((c, i) => c.y >= 0 && c.y < 844 && Math.abs(despues[i]!.y - c.y) < 1).map((c) => c.nombre);
  // El contador, el cuarto, no es un control. «Reproducir» está en la barra para poder pausar mientras la página se mueve.
  expect(fijos).toEqual(['Retroceder', 'Reproducir', 'Ejecutar línea 4']);
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  const tope = (await boton(page, 'Retroceder').boundingBox())!.y;
  const ultimo = (await page.locator('summary').filter({ hasText: /^Ver detalles/ }).boundingBox())!;
  expect(ultimo.y + ultimo.height, 'lo último no queda bajo la barra').toBeLessThanOrEqual(tope + 1);
  expect(tope, 'la barra deja al menos la mitad de la pantalla').toBeGreaterThan(844 / 2);
});

test('foco visible con contraste 3:1', async ({ page }) => {
  await abrir(page, ruta('tipos', 'texto'));
  await page.keyboard.press('Tab');
  const [contorno, fondo] = await page.evaluate(() => [getComputedStyle(document.activeElement!).outlineColor, getComputedStyle(document.body).backgroundColor]);
  const luz = (css: string) => {
    const [r, g, b] = css.match(/\d+/g)!.slice(0, 3).map((v) => (+v / 255 <= 0.03928 ? +v / 255 / 12.92 : ((+v / 255 + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
  };
  expect((luz(contorno!) + 0.05) / (luz(fondo!) + 0.05)).toBeGreaterThanOrEqual(3);
});

test('movimiento reducido: sin animaciones y con la misma información', async ({ browser, baseURL }) => {
  const leer = async (reducedMotion: 'reduce' | 'no-preference') => {
    const contexto = await browser.newContext({ baseURL, reducedMotion, viewport: { width: 1280, height: 720 } });
    const problemas = await vigilarContexto(contexto, baseURL!);
    const page = await contexto.newPage();
    // Se cuentan los inicios de animación: no depende de cuánto tarde el equipo en mirar.
    await page.addInitScript(() => {
      (window as unknown as { inicios: number }).inicios = 0;
      document.addEventListener('animationstart', () => (window as unknown as { inicios: number }).inicios++, true);
    });
    await abrir(page, ruta('referencias', 'alias'));
    await paso(page).fill('1');
    await ejecutar(page).click();
    await ejecutar(page).click();
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    const animaciones = await page.evaluate(() => (window as unknown as { inicios: number }).inicios);
    await terminarAnimaciones(page);
    const texto = await page.locator('main').innerText();
    await contexto.close();
    expect(problemas, `${reducedMotion}: errores, solicitudes externas o infracciones CSP`).toEqual([]);
    return { animaciones, texto };
  };
  const reducido = await leer('reduce');
  const normal = await leer('no-preference');
  expect(reducido.animaciones).toBe(0);
  expect(normal.animaciones, 'la comprobación distingue: sin la preferencia sí hay animación').toBeGreaterThan(0);
  expect(reducido.texto).toBe(normal.texto);
});

test('rendimiento en navegador: respuesta a un salto', async ({ page }) => {
  // Presentación: sin compuerta, el salto 1↔4 se aplica.
  await abrir(page, ruta('referencias', 'copia'));
  const muestras = await page.evaluate(async () => {
    const control = document.querySelector<HTMLInputElement>('input[aria-label="Paso"]')!;
    const fijar = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
    const ms: number[] = [];
    for (let i = 0; i < 60; i += 1) {
      const destino = i % 2 ? '1' : '4';
      const inicio = performance.now();
      fijar.call(control, destino);
      control.dispatchEvent(new Event('input', { bubbles: true }));
      await new Promise((r) => requestAnimationFrame(() => setTimeout(r)));
      ms.push(performance.now() - inicio);
      if (document.querySelector('[data-linea][aria-current="step"]')?.getAttribute('data-linea') !== `L${destino}`) throw new Error('el salto no se aplicó');
    }
    return ms.sort((a, b) => a - b);
  });
  const mediana = muestras[30]!;
  const p95 = muestras[57]!;
  process.stdout.write(`[rendimiento navegador] salto hasta el siguiente fotograma: mediana ${mediana.toFixed(1)} ms, p95 ${p95.toFixed(1)} ms\n`);
  expect(p95).toBeLessThan(200);
});

/** Autoevaluación respondida y diálogos abiertos, a dos anchos y dos tamaños de texto. */
for (const [ancho, alto] of [[1280, 720], [390, 844]] as const) {
  for (const valor of ['100', '140']) {
    test(`respuesta y diálogos abiertos ${ancho}×${alto} al ${valor} %`, async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: alto });
      await abrir(page, ruta('referencias', 'copia', 'evaluacion'));
      await tamano(page, valor);
      await revelar(page);
      await terminarAnimaciones(page);
      expect.soft(await auditar(page), 'respuesta').toEqual([]);
      await page.goto('about:blank');
      await abrir(page, ruta('referencias', 'copia'));
      await tamano(page, valor);
      await paso(page).fill('3');
      for (const nombre of PANELES) {
        await boton(page, nombre).click();
        await terminarAnimaciones(page);
        const fallos = await page.locator('dialog:modal').evaluate((dialogo) => {
          const r = dialogo.getBoundingClientRect();
          return [
            r.left < -1 || r.right > innerWidth + 1 ? 'diálogo fuera de la ventana' : '',
            dialogo.scrollWidth > dialogo.clientWidth + 1 ? 'diálogo con desplazamiento horizontal' : '',
            ...[...dialogo.querySelectorAll('*')]
              .filter((e) => e.checkVisibility() && !e.closest('.sr-only') && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim()))
              .filter((e) => parseFloat(getComputedStyle(e).fontSize) < 12)
              .map((e) => `fuente menor de 12px: ${e.textContent}`),
          ].filter(Boolean);
        });
        expect.soft(fallos, nombre).toEqual([]);
        await page.keyboard.press('Escape');
        await expect(panel(page)).toHaveCount(0);
      }
    });
  }
}

/** Capturas de escenas concretas para revisión visual (PNG, tamaño real). */
const ESCENAS = [
  ['alias-p2', ruta('referencias', 'alias'), 2],
  ['alias-p3', ruta('referencias', 'alias'), 3],
  ['copia-p2', ruta('referencias', 'copia'), 2],
  ['copia-p3', ruta('referencias', 'copia'), 3],
  ['copia-fuera-p3', ruta('referencias', 'copia-fuera'), 3],
  ['tipos-texto-p2', ruta('tipos', 'texto'), 2],
  ['tipos-entero-p2', ruta('tipos', 'entero'), 2],
  ['indices-vacia-p3', ruta('indices', 'vacia'), 3],
] as const;

test('capturas de escenas', async ({ page }) => {
  mkdirSync(CAPTURAS, { recursive: true });
  const capturar = async (nombre: string) => {
    await terminarAnimaciones(page);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: `${CAPTURAS}/${nombre}.png` });
  };
  const ir = async (url: string) => {
    await page.goto('about:blank');
    await abrir(page, url);
  };
  for (const [nombre, url, p] of ESCENAS) {
    await ir(url);
    await paso(page).fill(String(p));
    await capturar(`${nombre}-1280`);
  }
  const enPausa = async () => {
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
  };
  await ir(ruta('indices', 'ultimo', 'evaluacion'));
  await enPausa();
  await revelar(page);
  await capturar('indices-ultimo-respuesta-1280');
  await ir(ruta('indices', 'vacia'));
  await boton(page, 'Ayuda').click();
  await capturar('ayuda-1280');
  await page.setViewportSize({ width: 390, height: 844 });
  await ir(ruta('referencias', 'copia'));
  await paso(page).fill('3');
  await capturar('copia-p3-390');
  await ir(ruta('referencias', 'alias', 'exploracion'));
  await enPausa();
  await capturar('alias-pregunta-390');
  // Pregunta pendiente con la flecha de `paradas`: a 1280 px con texto al 115 %.
  await page.setViewportSize({ width: 1280, height: 720 });
  await ir(ruta('indices', 'ultimo', 'evaluacion'));
  await tamano(page, '115');
  await enPausa();
  await capturar('indices-ultimo-pendiente-1280-115');
});

// Evidencia de la publicación: las mismas escenas clave en la raíz y bajo la subruta.
for (const base of ['', 'cursos/dsp/']) {
  const nombreBase = base ? 'subruta' : 'raiz';
  test(`capturas de la ${nombreBase}`, { tag: '@critico' }, async ({ page }) => {
    mkdirSync(CAPTURAS, { recursive: true });
    for (const [ancho, alto] of [[1280, 720], [390, 844]] as const) {
      await page.setViewportSize({ width: ancho, height: alto });
      await page.goto(`./${base}`);
      await page.screenshot({ path: `${CAPTURAS}/${nombreBase}-indice-${ancho}.png` });
      await abrir(page, ruta('referencias', 'alias', 'exploracion', base));
      await page.keyboard.press('ArrowRight');
      await page.keyboard.press('ArrowRight');
      await reposar(page);
      await page.screenshot({ path: `${CAPTURAS}/${nombreBase}-pregunta-${ancho}.png` });
      await page.evaluate(() => sessionStorage.clear());
    }
  });
}
