// DSP-2.1 al reproducir y al cerrar, en una matriz pequeña. Solo comportamiento observable.
import type { Page } from '@playwright/test';
import { abrir, boton, cursor, expect, paso, principal, region, ruta, tamano, test, velocidad } from './apoyo';

const CRITICO = { tag: '@critico' };
const reproductor = (page: Page) => page.getByRole('button', { name: /^(Reproducir|Pausar|Repetir)$/ });
const arriba = (page: Page) => page.evaluate(() => Math.round(window.scrollY));

async function abrirConReloj(page: Page, url: string, opciones: { texto?: string } = {}) {
  await page.clock.install({ time: 0 });
  await abrir(page, url);
  await page.clock.pauseAt(60_000);
  await velocidad(page, '2');
  if (opciones.texto) await tamano(page, opciones.texto);
}

async function siguiente(page: Page) {
  const antes = await cursor(page);
  for (let t = 0; t < 200 && (await cursor(page)) === antes; t += 1) await page.clock.runFor(100);
  await expect(paso(page)).toHaveValue(String(antes + 1));
}

const ultimo = async (page: Page) => Number(await paso(page).getAttribute('max'));

// ---- M1: «Pausar» no se pierde al reproducir en una columna ----

/** El botón, entero y sin nada encima, y la barra que lo lleva. */
const enLaBarra = (page: Page) =>
  reproductor(page).evaluate((b) => {
    const r = b.getBoundingClientRect();
    const barra = document.querySelector('.caso .barra')!.getBoundingClientRect();
    const encima = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return {
      aLaVista: r.top >= 0 && r.bottom <= window.innerHeight && b.contains(encima),
      dentro: b.closest('.barra') !== null,
      tactil: r.width >= 44 && r.height >= 44,
      barra: `${Math.round(barra.top)}+${Math.round(barra.height)}`,
      conFoco: document.activeElement === b,
      original: (b as HTMLElement).dataset.original === 'si',
    };
  });

for (const [ancho, alto] of [[390, 844], [320, 640]] as const) {
  for (const texto of ['100', '140']) {
    test(`Reproducir/Pausar queda en la barra fija a ${ancho}×${alto}, texto ${texto} %`, CRITICO, async ({ page }) => {
      // Recorre los 16 pasos del programa más largo: con otros procesos ocupados no cabe en el plazo corriente.
      test.slow();
      await page.setViewportSize({ width: ancho, height: alto });
      await abrirConReloj(page, ruta('demoras', 'sin-datos'), { texto });
      await expect(reproductor(page)).toHaveCount(1);
      await reproductor(page).evaluate((b) => { (b as HTMLElement).dataset.original = 'si'; });
      await reproductor(page).focus();
      await page.keyboard.press('Enter');
      const barras = new Set<string>();
      const max = await ultimo(page);
      for (let p = 1; p <= max; p += 1) {
        await siguiente(page);
        const { barra, ...estado } = await enLaBarra(page);
        barras.add(barra);
        expect.soft(estado, `paso ${p}`).toEqual({ aLaVista: true, dentro: true, tactil: true, conFoco: true, original: true });
      }
      await expect(reproductor(page)).toHaveAccessibleName('Repetir');
      expect([...barras], 'la barra ni se mueve ni cambia de alto').toHaveLength(1);
      // El orden de foco sigue al visual: retroceder, reproducir y la principal, de izquierda a derecha (apilados
      // los dos primeros si el texto es grande).
      const retroceder = boton(page, 'Retroceder');
      await retroceder.focus();
      await page.keyboard.press('Tab');
      await expect(reproductor(page)).toBeFocused();
      await page.keyboard.press('Tab');
      await expect(principal(page)).toBeFocused();
      const [a, b, c] = [await retroceder.boundingBox(), await reproductor(page).boundingBox(), await principal(page).boundingBox()];
      expect(b!.x >= a!.x + a!.width || b!.y >= a!.y + a!.height, 'después de «Retroceder»').toBe(true);
      expect(c!.x, 'antes de la principal').toBeGreaterThanOrEqual(b!.x + b!.width);
      expect(Math.max(...[...barras].map((v) => Number(v.split('+')[1]))), 'no se come la pantalla').toBeLessThanOrEqual(alto * 0.2);
    });
  }
}

test('en escritorio, «Reproducir» sigue junto al deslizador', async ({ page }) => {
  await abrir(page, ruta('demoras', 'sin-datos'));
  expect(await reproductor(page).evaluate((b) => b.closest('.recorrido') !== null)).toBe(true);
});

// ---- M2: la reproducción no arrebata la página ----

const GESTOS: Record<string, (page: Page) => Promise<unknown>> = {
  'sube con la rueda': async (page) => {
    await page.mouse.move(200, 400);
    await page.mouse.wheel(0, -5000);
    await expect.poll(() => arriba(page)).toBe(0);
  },
  'abre una definición': async (page) => {
    await page.evaluate(() => window.scrollTo(0, 0));
    await boton(page, '¿Qué significa?').click();
    await page.locator('.terminos button[aria-expanded]').nth(1).click();
    await expect(page.locator('.definicion')).toBeVisible();
  },
  'sube con el teclado': async (page) => {
    await page.locator('body').press('Home');
    await expect.poll(() => arriba(page)).toBe(0);
  },
};

for (const [nombre, gesto] of Object.entries(GESTOS)) {
  test(`si la persona ${nombre} mientras se reproduce, la página no la mueve`, CRITICO, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await abrirConReloj(page, ruta('coordenadas', 'sur-vertical'));
    await reproductor(page).click();
    await siguiente(page);
    await gesto(page);
    const donde = await arriba(page);
    for (let p = 0; p < 2; p += 1) {
      await siguiente(page);
      expect(await arriba(page), 'la reproducción sigue sin desplazar').toBe(donde);
    }
    // Al volver a pedir la reproducción, vuelve a seguir.
    await reproductor(page).click();
    await reproductor(page).click();
    await page.evaluate(() => window.scrollTo(0, 0));
    await siguiente(page);
    await expect.poll(() => arriba(page)).toBeGreaterThan(0);
  });
}

test.describe('con el dedo', () => {
  test.use({ hasTouch: true, isMobile: true });

  test('deslizar desde la barra fija detiene el seguimiento y un toque en el reproductor no', CRITICO, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await abrirConReloj(page, ruta('demoras', 'mayor'));
    await reproductor(page).tap();
    await siguiente(page);
    const sesion = await page.context().newCDPSession(page);
    const caja = (await principal(page).boundingBox())!;
    const x = caja.x + caja.width / 2;
    const desde = caja.y + caja.height / 2;
    const dedo = (type: 'touchStart' | 'touchMove' | 'touchEnd', y: number) =>
      sesion.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
    const antes = await arriba(page);
    // El dedo sube desde la acción principal de la barra hasta lo alto de la ventana.
    await dedo('touchStart', desde);
    for (let i = 1; i <= 12; i += 1) {
      await dedo('touchMove', desde - ((desde - 40) * i) / 12);
      await page.waitForTimeout(16);
    }
    // Quieto antes de levantar: sin inercia, el toque siguiente pulsa en vez de frenar el desplazamiento.
    await page.waitForTimeout(150);
    await dedo('touchMove', 40);
    await dedo('touchEnd', 40);
    await page.waitForTimeout(400);
    expect(await arriba(page), 'el gesto desplaza la página').not.toBe(antes);
    // Se cuentan los desplazamientos que pide la aplicación: la posición también cambia sola cuando el contenido de
    // arriba cambia de alto.
    await page.evaluate(() => {
      const w = window as unknown as { pedidos: number; scrollBy: (...a: unknown[]) => void };
      const original = w.scrollBy.bind(window);
      w.pedidos = 0;
      w.scrollBy = (...a) => { w.pedidos += 1; original(...a); };
    });
    for (let p = 0; p < 3; p += 1) {
      await siguiente(page);
      expect(await page.evaluate(() => (window as unknown as { pedidos: number }).pedidos), 'la reproducción sigue sin desplazar').toBe(0);
    }
    // Pausar y reproducir con un toque: no es desplazar, y vuelve a seguir.
    await reproductor(page).tap();
    await expect(reproductor(page)).toHaveAccessibleName('Reproducir');
    await reproductor(page).tap();
    await expect(reproductor(page)).toHaveAccessibleName('Pausar');
    await page.evaluate(() => window.scrollTo(0, 0));
    await siguiente(page);
    await expect.poll(() => arriba(page)).toBeGreaterThan(0);
  });
});

// ---- N2: el pie de dos columnas no tapa la idea clave sin ofrecerla ----

for (const [ancho, alto] of [[1280, 600], [1366, 600], [1024, 600]] as const) {
  test(`a ${ancho}×${alto}, la idea clave se ve entera o la acción principal la ofrece`, CRITICO, async ({ page }) => {
    await page.setViewportSize({ width: ancho, height: alto });
    for (const variante of ['varias', 'ninguna', 'un-cero']) {
      await abrir(page, ruta('promedio', variante));
      // Paso a paso con el teclado: la página no salta al cierre como con el deslizador.
      for (let p = await ultimo(page); p > 0; p -= 1) await page.keyboard.press('ArrowRight');
      await expect(paso(page)).toHaveValue(String(await ultimo(page)));
      const tapado = () =>
        page.evaluate(() => {
          const rango = document.createRange();
          rango.selectNodeContents(document.querySelector('.caso [data-idea]')!);
          const pie = document.querySelector('.caso .pie-controles')!.getBoundingClientRect().top;
          return Math.round(rango.getBoundingClientRect().bottom - pie);
        });
      await expect
        .poll(async () => (await tapado()) <= 1 || (await principal(page).textContent())!.includes('Ver la idea clave'), { message: variante })
        .toBe(true);
    }
  });
}

// ---- M3: la explicación entera antes que todas las marcas ----

test('a 320×640, si la explicación cabe sobre la barra se ve entera', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await abrir(page, ruta('demoras', 'mayor'));
  const max = await ultimo(page);
  for (let p = 1; p <= max; p += 1) {
    await principal(page).click();
    await expect(paso(page)).toHaveValue(String(p));
    const tapado = await region(page, 'Explicación').evaluate((zona) => {
      const titulo = zona.querySelector('h2')!.getBoundingClientRect();
      const salida = zona.querySelector('.salida-del-paso')?.getBoundingClientRect();
      const banda = document.querySelector('.caso .barra')!.getBoundingClientRect().top;
      if (!salida || salida.bottom - titulo.top > banda - 8) return 0;
      return Math.max(0, Math.round(salida.bottom - banda), Math.round(-titulo.top));
    });
    expect.soft(tapado, `paso ${p}: píxeles de explicación fuera de la vista`).toBeLessThanOrEqual(1);
  }
});

// ---- M4: el deslizador en alto contraste ----

test('con colores forzados, el deslizador se distingue del fondo', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active' });
  await abrir(page, ruta('tipos', 'texto'));
  const png = (await paso(page).screenshot()).toString('base64');
  const otros = await page.evaluate(async (datos) => {
    // Sin `data:` como imagen: la política de contenido del sitio no la admite.
    const imagen = await createImageBitmap(new Blob([Uint8Array.from(atob(datos), (c) => c.charCodeAt(0))], { type: 'image/png' }));
    const lienzo = document.createElement('canvas');
    lienzo.width = imagen.width;
    lienzo.height = imagen.height;
    const c = lienzo.getContext('2d')!;
    c.drawImage(imagen, 0, 0);
    const { data } = c.getImageData(0, 0, imagen.width, imagen.height);
    let distintos = 0;
    // El fondo es el color de la esquina; pista y botón han de ocupar más que un borde de foco.
    for (let i = 0; i < data.length; i += 4) if (Math.abs(data[i]! - data[0]!) + Math.abs(data[i + 1]! - data[1]!) + Math.abs(data[i + 2]! - data[2]!) > 60) distintos += 1;
    return distintos / (imagen.width * imagen.height);
  }, png);
  expect(otros).toBeGreaterThan(0.05);
});

// ---- B1: el anuncio del último paso ----

const anuncio = (page: Page) => page.locator('main p.sr-only[aria-live]');

test('el último paso anuncia el estado y después la explicación', CRITICO, async ({ page }) => {
  await abrir(page, ruta('tipos', 'texto'));
  await paso(page).fill(String(await ultimo(page)));
  await expect(anuncio(page)).toHaveText(/^Programa terminado\. .+Memoria: .+Salida: /);
});

test('en una excepción, el anuncio dice una sola vez que el programa se detiene', CRITICO, async ({ page }) => {
  await abrir(page, ruta('indices', 'fuera'));
  await paso(page).fill(String(await ultimo(page)));
  await expect(anuncio(page)).toContainText('Salida:');
  const texto = (await anuncio(page).textContent())!;
  expect(texto.match(/[Ee]l programa se det(iene|uvo)/g)).toHaveLength(1);
  expect(texto).not.toContain('Programa terminado');
});
