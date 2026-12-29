// Una regresión por hallazgo de docs/hallazgos.md, «DSP-1.1 · Ronda 2».
import type { Locator, Page } from '@playwright/test';
import { abrir, boton, ejecutar, expect, opciones, paso, pregunta, region, revelar, ruta, test, avanzarA } from './apoyo';
import { evaluacion, variante, VARIANTES, VARIANTES_BANCO } from './contrato';

const fotograma = (page: Page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
const reposar = async (page: Page) => {
  await fotograma(page);
  await page.evaluate(() => document.getAnimations().forEach((a) => a.finish()));
  await fotograma(page);
};

// ---- R1-07 y R1-08: flechas fotograma a fotograma (por píxeles, sea cual sea la técnica de animación) ----
type Punto = [number, number];
/** Puntos a lo largo de cada flecha, en coordenadas de la ventana. */
const puntos = (raiz: Locator) =>
  raiz.locator('path[data-flecha]').evaluateAll((trazos) =>
    (trazos as SVGPathElement[]).map((t) => {
      const m = t.getScreenCTM()!;
      const largo = t.getTotalLength();
      return {
        nombre: t.dataset.flecha!,
        puntos: [0.15, 0.3, 0.45, 0.6, 0.75].map((f) => {
          const p = t.getPointAtLength(largo * f).matrixTransform(m);
          return [p.x, p.y] as [number, number];
        }),
      };
    }),
  );
/** Para cada punto, si hay trazo cian a 3 px o menos. */
const encendidos = async (page: Page, lista: Punto[], conRealce = false) =>
  page.evaluate(async ([b64, ps, realce]) => {
    const bytes = Uint8Array.from(atob(b64 as string), (c) => c.charCodeAt(0));
    const img = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
    const g = new OffscreenCanvas(img.width, img.height).getContext('2d', { willReadFrequently: true })!;
    g.drawImage(img, 0, 0);
    return (ps as [number, number][]).map(([x, y]) => {
      const d = g.getImageData(Math.round(x) - 3, Math.round(y) - 3, 7, 7).data;
      for (let i = 0; i < d.length; i += 4) if (d[i]! < 150 && d[i + 1]! > 140 && d[i + 2]! > 140) return true;
        // Un realce claro que recorre el trazo también es flecha a la vista.
        else if (realce && d[i]! > 200 && d[i + 1]! > 200 && d[i + 2]! > 200) return true;
      return false;
    });
  }, [(await page.screenshot()).toString('base64'), lista, conRealce] as const);

/** Pulsa y detiene las animaciones antes de que avancen; entrega cada fotograma. */
async function fotogramas(page: Page, control: Locator, mirar: (t: number) => Promise<void>) {
  await control.evaluate(async (e: HTMLElement) => {
    e.click();
    await Promise.resolve();
    document.getAnimations().forEach((a) => a.pause());
  });
  for (let t = 0; t <= 1200; t += 60) {
    await page.evaluate((ms) => document.getAnimations().forEach((a) => (a.currentTime = ms)), t);
    await mirar(t);
  }
}

/** Las flechas que ya existían deben verse en todos los fotogramas del paso. */
async function flechasQuietas(page: Page, raiz: Locator, control: Locator) {
  await reposar(page);
  const antes = await puntos(raiz);
  expect(antes.length, 'hay flechas antes del paso').toBeGreaterThan(0);
  const todos = antes.flatMap((f) => f.puntos);
  const base = await encendidos(page, todos);
  expect(base.filter(Boolean).length, 'la medida ve las flechas en reposo').toBeGreaterThanOrEqual(antes.length * 4);
  const perdidas: string[] = [];
  await fotogramas(page, control, async (t) => {
    const ahora = await encendidos(page, todos, true);
    let i = 0;
    for (const f of antes) {
      const deBase = f.puntos.map((_, k) => base[i + k]!);
      const vistos = f.puntos.filter((_, k) => deBase[k] && ahora[i + k]).length;
      if (vistos < deBase.filter(Boolean).length) perdidas.push(`${t} ms ${f.nombre}: ${vistos}/${deBase.filter(Boolean).length}`);
      i += f.puntos.length;
    }
  });
  expect(perdidas, 'fotogramas con la flecha incompleta').toEqual([]);
}

async function antesDe(page: Page, v: string, p: number) {
  await abrir(page, ruta('referencias', v));
  await paso(page).fill(String(p));
  await reposar(page);
}

for (const v of ['alias', 'copia', 'alias-fuera', 'copia-fuera']) {
  test(`R1-07 la flecha existente sigue a la vista durante L3 (${v})`, async ({ page }) => {
    await antesDe(page, v, 2);
    await flechasQuietas(page, region(page, 'Diagrama'), ejecutar(page));
    await expect(paso(page)).toHaveValue('3');
  });
}
for (const [v, otro] of [['alias', 'Comparar con copy()'], ['copia', 'Comparar con asignación']] as const) {
  test(`R1-07 la flecha sigue a la vista durante L3 en la comparación (desde ${v})`, async ({ page }) => {
    await antesDe(page, v, 3);
    await boton(page, otro).click();
    await boton(page, 'Volver a la línea 2').click();
    const dialogo = page.locator('dialog:modal');
    await flechasQuietas(page, dialogo, dialogo.getByRole('button', { name: /^(Ejecutar línea 3|Avanzar)/ }).first());
  });
}

for (const v of ['alias', 'copia']) {
  for (const [linea, nombre] of [[1, 'cupos'], [2, 'prueba']] as const) {
    test(`R1-08 la flecha de ${nombre} no aparece antes que su nombre (L${linea}, ${v})`, async ({ page }) => {
      await antesDe(page, v, linea - 1);
      // Posición final de la flecha: se ejecuta, se mide en reposo y se retrocede.
      await ejecutar(page).click();
      await reposar(page);
      const destino = (await puntos(region(page, 'Diagrama'))).find((f) => f.nombre === nombre)!.puntos;
      await boton(page, 'Retroceder').click();
      await reposar(page);
      const ocupado = await encendidos(page, destino);
      const libres = destino.filter((_, i) => !ocupado[i]);
      expect(libres.length, 'quedan puntos propios de la flecha nueva').toBeGreaterThanOrEqual(2);
      const sueltos: string[] = [];
      await fotogramas(page, ejecutar(page), async (t) => {
        const flecha = (await encendidos(page, libres)).filter(Boolean).length;
        const opacidad = await region(page, 'Diagrama').locator(`[data-nombre="${nombre}"]`).evaluate((e) => {
          let o = 1;
          for (let a: Element | null = e; a; a = a.parentElement) o *= parseFloat(getComputedStyle(a).opacity);
          return o;
        });
        if (flecha > 0 && opacidad < 0.1) sueltos.push(`${t} ms: flecha visible con el nombre a ${opacidad.toFixed(2)}`);
      });
      expect(sueltos).toEqual([]);
    });
  }
}

// R2-8 (hermanas indistinguibles en DOM y cajas) está en fugas.spec.ts.

// ---- R3-9: tras revelar, el diagrama no se mueve desde p* hasta el final ----
const sitio = (page: Page) =>
  region(page, 'Diagrama').evaluate((r) => {
    const y = (e: Element) => Math.round(e.getBoundingClientRect().top + window.scrollY);
    return Object.fromEntries<number>([['diagrama', y(r)], ...[...r.querySelectorAll('h2, [data-nombre], [data-caja]')].map((e): [string, number] => [e.getAttribute('data-nombre') ?? e.getAttribute('data-caja') ?? e.textContent!, y(e)])]);
  });

for (const [ancho, alto] of [[1280, 720], [1366, 768], [1920, 1080]] as const) {
  for (const v of [...VARIANTES, ...VARIANTES_BANCO.filter(() => ancho === 1280)]) {
    test(`R3-9 el diagrama no se mueve tras revelar: ${v.nombre} a ${ancho}px`, async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: alto });
      await abrir(page, evaluacion(v.capitulo, v.version));
      await revelar(page);
      await reposar(page);
      const patron = await sitio(page);
      const movidos: string[] = [];
      const comparar = async () => {
        await reposar(page);
        const ahora = await sitio(page);
        for (const [clave, y] of Object.entries(patron)) if (clave in ahora && Math.abs(ahora[clave]! - y) > 1) movidos.push(`L${await paso(page).inputValue()} ${clave}: ${ahora[clave]! - y} px`);
      };
      for (let p = v.pausa + 1; p <= v.pasos; p += 1) {
        await avanzarA(page, v, p);
        await comparar();
      }
      expect(movidos).toEqual([]);
    });
  }
}

// ---- R2-9: los parámetros de rastreo se ignoran ----
for (const parametro of ['utm_source=correo', 'utm_medium=a&utm_campaign=b', 'fbclid=abc123', 'gclid=abc123']) {
  for (const modoCaso of ['presentacion', 'exploracion', 'evaluacion']) {
    test(`R2-9 «${parametro}» no invalida el enlace en ${modoCaso}`, async ({ page }) => {
      await abrir(page, `./#/caso/tipos?modo=${modoCaso}&v=02&${parametro}`);
      await expect(page.getByRole('alert')).toHaveCount(0);
      await expect(page.locator('[data-linea] code')).toHaveText(variante('tipos/invalido').codigo);
    });
  }
}

// ---- Gestos táctiles: R2-10 y R3-10 ----
test.describe('táctil', () => {
  test.use({ hasTouch: true });

  for (const [ancho, alto] of [[1280, 720], [390, 844]] as const) {
    test(`R2-10 corregir enseguida a la opción contigua queda marcado (${ancho}px)`, async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: alto });
      for (const capitulo of ['tipos', 'indices', 'referencias'] as const) {
        await page.goto('about:blank');
        await abrir(page, evaluacion(capitulo, '01'));
        const etiquetas = opciones(page).locator('label');
        await etiquetas.nth(1).scrollIntoViewIfNeeded();
        const a = (await etiquetas.nth(0).boundingBox())!;
        const b = (await etiquetas.nth(1).boundingBox())!;
        // La contigua está debajo o, con las opciones en dos columnas, al lado: se toca a cada lado de su frontera.
        const alLado = b.y < a.y + a.height - 1;
        const uno = alLado ? { x: a.x + a.width - 3, y: a.y + a.height / 2 } : { x: a.x + 14, y: a.y + a.height - 3 };
        const dos = alLado ? { x: b.x + 3, y: uno.y } : { x: uno.x, y: b.y + 3 };
        await page.touchscreen.tap(uno.x, uno.y);
        await page.touchscreen.tap(dos.x, dos.y);
        expect(Math.hypot(dos.x - uno.x, dos.y - uno.y), 'los dos toques son cercanos').toBeLessThan(30);
        await expect.soft(opciones(page).getByRole('radio').nth(1), capitulo).toBeChecked();
        await page.evaluate(() => sessionStorage.clear());
      }
    });
  }

  for (const [ancho, alto] of [[390, 844], [320, 640], [1280, 720]] as const) {
    for (const nombre of ['tipos/texto', 'indices/ultimo', 'referencias/copia']) {
      test(`R3-10 doble toque al llegar a la pausa ejecuta una sola línea: ${nombre} a ${ancho}px`, async ({ page }) => {
        await page.setViewportSize({ width: ancho, height: alto });
        const v = variante(nombre);
        await abrir(page, ruta(v.capitulo, v.variante, 'exploracion'));
        await paso(page).fill(String(v.pausa - 1));
        await reposar(page);
        const b = (await ejecutar(page).boundingBox())!;
        await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
        await page.waitForTimeout(80);
        await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
        await fotograma(page);
        await expect(paso(page)).toHaveValue(String(v.pausa));
        await expect(boton(page, 'Volver a intentar')).toHaveCount(0);
      });
    }
  }
});

// ---- R2-11: volver a estudiar en móvil lleva el foco a la pregunta ----
for (const [ancho, alto] of [[390, 844], [320, 640]] as const) {
  for (const gesto of ['clic', 'Enter'] as const) {
    for (const estado of ['respondida', 'respondida y avanzada'] as const) {
      test(`R2-11 «Volver a estudiar» con ${gesto} deja el foco en la pregunta (${estado}, ${ancho}px)`, async ({ page }) => {
        await page.setViewportSize({ width: ancho, height: alto });
        await abrir(page, evaluacion('indices', '01'));
        await revelar(page);
        if (estado !== 'respondida') await ejecutar(page).click();
        const salir = boton(page, 'Volver a estudiar');
        if (gesto === 'clic') await salir.click();
        else {
          await salir.focus();
          await page.keyboard.press('Enter');
        }
        await reposar(page);
        await expect(page).toHaveURL(/modo=exploracion/);
        await expect(pregunta(page)).toBeFocused();
        expect(await page.evaluate(() => scrollY)).toBe(0);
      });
    }
  }
}
