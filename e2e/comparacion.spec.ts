// Bloque D: comparación asignación / copia.
import type { Page } from '@playwright/test';
import { abrir, boton, ejecutar, expect, modo, paso, principal, region, reposar, revelar, ruta, sinPausa, test } from './apoyo';
import { auditar } from './auditoria';
import { evaluacion } from './contrato';

const dialogo = (page: Page) => page.locator('dialog:modal');
const lado = (page: Page, nombre: 'Asignación directa' | 'Copia superficial') => dialogo(page).getByRole('region', { name: nombre, exact: true });
const abreDesde = { alias: 'Comparar con copy()', copia: 'Comparar con asignación' } as const;
type Origen = keyof typeof abreDesde;

const listas = (page: Page, nombre: 'Asignación directa' | 'Copia superficial') =>
  lado(page, nombre).locator('[data-lista]').evaluateAll((els) =>
    els.map((l) => [...l.querySelectorAll('[data-celda]:not([data-celda="fantasma"]) .valor')].map((v) => v.textContent).join(',')),
  );

/** cursor → listas de cada lado y salida. */
const TABLA = {
  2: { a: ['2,1,3'], c: ['2,1,3', '2,1,3'], salidaA: null, salidaC: null },
  3: { a: ['2,0,3'], c: ['2,1,3', '2,0,3'], salidaA: null, salidaC: null },
  4: { a: ['2,0,3'], c: ['2,1,3', '2,0,3'], salidaA: '[2, 0, 3]', salidaC: '[2, 1, 3]' },
} as const;

async function comprobar(page: Page, cursor: 2 | 3 | 4) {
  const t = TABLA[cursor];
  await expect.poll(() => listas(page, 'Asignación directa'), { message: `asignación L${cursor}` }).toEqual(t.a);
  await expect.poll(() => listas(page, 'Copia superficial'), { message: `copia L${cursor}` }).toEqual(t.c);
  for (const [nombre, salida, valores] of [['Asignación directa', t.salidaA, t.a], ['Copia superficial', t.salidaC, t.c]] as const) {
    const consola = lado(page, nombre).getByRole('region', { name: 'Salida' });
    if (salida) await expect(consola.locator('pre')).toHaveText(salida);
    else await expect(consola.locator('pre')).toHaveCount(0);
    const descripcion = await lado(page, nombre).locator('p.sr-only').first().innerText();
    for (const v of valores) expect(descripcion, `${nombre} en texto`).toContain(`[${v.replaceAll(',', ', ')}]`);
  }
  await expect(page.locator('[aria-current]')).toHaveCount(1);
  await expect(dialogo(page).locator(`[data-linea="L${cursor}"]`)).toHaveAttribute('aria-current', 'step');
}

/** Las puntas de flecha de cada lado caen dentro de una lista de ese mismo lado. */
const flechasDentro = (page: Page) =>
  dialogo(page).evaluate((d) =>
    [...d.querySelectorAll<SVGPathElement>('path[data-flecha]')].filter((p) => {
      const vista = p.closest('section[aria-label="Diagrama"]') ?? p.closest('svg')!.parentElement!;
      const fin = p.getPointAtLength(p.getTotalLength()).matrixTransform(p.getScreenCTM()!);
      return ![...vista.querySelectorAll('[data-caja]')].some((c) => {
        const r = c.getBoundingClientRect();
        return fin.x >= r.left - 6 && fin.x <= r.right + 6 && fin.y >= r.top - 6 && fin.y <= r.bottom + 6;
      });
    }).map((p) => p.dataset.flecha),
  );

async function abrirComparacion(page: Page, origen: Origen, en = 3) {
  await abrir(page, ruta('referencias', origen));
  await sinPausa(page);
  await paso(page).fill(String(en));
  await boton(page, abreDesde[origen]).click();
  await expect(dialogo(page)).toBeVisible();
}

for (const origen of ['alias', 'copia'] as const) {
  test(`comparación desde ${origen}: L2 a L4, retrocesos y flechas`, async ({ page }) => {
    await abrirComparacion(page, origen);
    await expect(dialogo(page).locator('[data-linea]')).toHaveCount(4);
    await expect(dialogo(page).locator('[data-linea="L2"]')).toContainText('prueba = cupos.copy()');
    await expect(dialogo(page).locator('[data-linea="L2"]')).toContainText(/prueba = cupos(?!\.)/);
    await comprobar(page, 3);
    await ejecutar(page).click();
    await comprobar(page, 4);
    await boton(page, 'Retroceder').click();
    await comprobar(page, 3);
    await boton(page, 'Retroceder').click();
    await comprobar(page, 2);
    await reposar(page);
    expect(await flechasDentro(page)).toEqual([]);
    await page.keyboard.press('ArrowRight');
    await comprobar(page, 3);
    await page.keyboard.press('ArrowRight');
    await comprobar(page, 4);
    await boton(page, 'Volver a la línea 2').click();
    await comprobar(page, 2);
    const ids = await dialogo(page).locator('marker').evaluateAll((els) => els.map((e) => e.id));
    expect(new Set(ids).size, 'marcadores únicos').toBe(ids.length);
  });

  test(`comparación desde ${origen}: el origen queda intacto y el foco vuelve`, async ({ page }) => {
    await abrirComparacion(page, origen);
    const url = page.url();
    for (const tecla of ['ArrowLeft', 'ArrowLeft', 'r', 'R', 'Space', 'ArrowRight', 'ArrowRight']) await page.keyboard.press(tecla);
    await page.keyboard.press('Escape');
    await expect(dialogo(page)).toHaveCount(0);
    await expect(boton(page, abreDesde[origen])).toBeFocused();
    await expect(paso(page)).toHaveValue('3');
    await expect(boton(page, 'Pausar')).toHaveCount(0);
    expect(page.url()).toBe(url);
    await boton(page, abreDesde[origen]).click();
    await boton(page, 'Cerrar comparación').click();
    await expect(boton(page, abreDesde[origen])).toBeFocused();
  });
}

test('no disponible antes de L3, con la pregunta pendiente, reproduciendo ni en autoevaluación', async ({ page }) => {
  const botones = page.getByRole('button', { name: /^Comparar con/ });
  await abrir(page, ruta('referencias', 'alias'));
  for (const p of ['0', '1', '2']) {
    await paso(page).fill(p);
    await expect(botones, `línea ${p}`).toHaveCount(0);
  }
  await paso(page).fill('3');
  await expect(botones).toHaveCount(1);
  await page.clock.install();
  await boton(page, 'Reproducir').click();
  await expect(botones).toHaveCount(0);
  await page.goto('about:blank');
  await abrir(page, evaluacion('referencias', '03'));
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await revelar(page);
  await ejecutar(page).click();
  await expect(botones).toHaveCount(0);
  await page.goto('about:blank');
  await abrir(page, ruta('referencias', 'alias', 'exploracion'));
  await ejecutar(page).click();
  await ejecutar(page).click();
  await expect(botones).toHaveCount(0);
  await expect(page.getByText('Al comparar verás el resultado de los dos programas.')).toHaveCount(0);
  await revelar(page);
  await ejecutar(page).click();
  await expect(botones).toHaveCount(1);
  await expect(page.getByText('Al comparar verás el resultado de los dos programas.')).toBeVisible();
});

// T10: las cuatro variantes de referencias; las de índice 3 se comparan entre sí.
for (const [origen, rotulo] of [['alias-fuera', 'Comparar con copy()'], ['copia-fuera', 'Comparar con asignación']] as const) {
  test(`comparación de índice 3 desde ${origen}: última memoria válida y la línea 4 que no se ejecuta`, async ({ page }) => {
    await abrir(page, ruta('referencias', origen));
    await paso(page).fill('3');
    await boton(page, rotulo).click();
    await expect.poll(() => listas(page, 'Asignación directa')).toEqual(['2,1,3']);
    await expect.poll(() => listas(page, 'Copia superficial')).toEqual(['2,1,3', '2,1,3']);
    await expect(dialogo(page)).toContainText('La línea 4 no se ejecuta porque la línea 3 lanzó IndexError.');
    // La barra de fondo puede seguir dibujada, pero bajo el diálogo modal no se puede pulsar.
    expect(await principal(page).evaluateAll((els) => els.filter((e) => {
      const r = e.getBoundingClientRect();
      const t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return Boolean(t && e.contains(t));
    }).length), 'principal de fondo pulsable').toBe(0);
    await expect(dialogo(page).locator('.principal:visible')).toHaveText('Volver a la línea 2');
    await expect(ejecutar(page)).toHaveCount(0);
  });
}

test('al final no hay botón inactivo: un texto de estado y «Volver a la línea 2» como principal', async ({ page }) => {
  await abrirComparacion(page, 'alias', 4);
  await expect(dialogo(page).locator('button:disabled, button[aria-disabled="true"]')).toHaveCount(0);
  await expect(dialogo(page).locator('.principal:visible')).toHaveText('Volver a la línea 2');
});

for (const [ancho, alto] of [[390, 844], [320, 640]] as const) {
  test(`comparación a ${ancho}px: la tabla resume el dato original y la consola antes de los diagramas`, async ({ page }) => {
    await page.setViewportSize({ width: ancho, height: alto });
    await abrirComparacion(page, 'alias', 4);
    const tabla = dialogo(page).getByRole('table');
    await expect(tabla).toContainText('cupos');
    await expect(tabla).toContainText('Asignación directa');
    await expect(tabla).toContainText('Copia superficial');
    await expect(tabla).toContainText('[2, 0, 3]');
    await expect(tabla).toContainText('[2, 1, 3]');
    const t = (await tabla.boundingBox())!;
    expect(t.y + t.height).toBeLessThanOrEqual((await lado(page, 'Asignación directa').boundingBox())!.y + 1);
  });
}

for (const hash of ['#/caso/referencias?modo=evaluacion&v=03', '#/caso/referencias?variante=alias&modo=exploracion', '#/caso/tipos']) {
  test(`cambiar de caso o modo por hash cierra la comparación (${hash})`, async ({ page }) => {
    await abrirComparacion(page, 'alias');
    await page.evaluate((h) => (location.hash = h), hash);
    await expect(dialogo(page)).toHaveCount(0);
    await expect(paso(page)).toBeVisible();
    if (hash.includes('evaluacion')) await expect(page.getByRole('button', { name: /^Comparar con/ })).toHaveCount(0);
  });
}

test('en Estudiar también; el fondo no lleva aria-current mientras está abierta', async ({ page }) => {
  await abrir(page, ruta('referencias', 'copia', 'exploracion'));
  await ejecutar(page).click();
  await ejecutar(page).click();
  await revelar(page);
  await ejecutar(page).click();
  await ejecutar(page).click();
  await boton(page, abreDesde.copia).click();
  await comprobar(page, 4);
  await boton(page, 'Cerrar comparación').click();
  await boton(page, 'Opciones').click();
  await expect(modo(page, 'Estudiar')).toBeChecked();
});

for (const [ancho, alto] of [[1280, 720], [390, 844], [320, 640]] as const) {
  test(`comparación a ${ancho}px: sin solapes; en estrecho se apila`, async ({ page }) => {
    await page.setViewportSize({ width: ancho, height: alto });
    await abrirComparacion(page, 'alias');
    await reposar(page);
    expect(await auditar(page)).toEqual([]);
    const a = (await lado(page, 'Asignación directa').boundingBox())!;
    const c = (await lado(page, 'Copia superficial').boundingBox())!;
    if (ancho < 700) expect(c.y).toBeGreaterThanOrEqual(a.y + a.height - 1);
    else expect(c.x).toBeGreaterThanOrEqual(a.x + a.width - 1);
    await expect(boton(page, 'Cerrar comparación')).toBeInViewport();
    await expect(region(page, 'Predicción')).toHaveCount(0);
  });
}

// La fila «Salida» dice qué imprimió cada programa: una excepción no es una salida.
for (const [origen, rotulo] of [['alias-fuera', 'Comparar con copy()'], ['copia-fuera', 'Comparar con asignación']] as const) {
  test(`comparación a 390px desde ${origen}: sin print, las dos celdas de «Salida» dicen «sin salida»`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await abrir(page, ruta('referencias', origen));
    await paso(page).fill('3');
    await boton(page, rotulo).click();
    const celdas = dialogo(page).getByRole('table').getByRole('row', { name: /^Salida/ }).getByRole('cell');
    await expect(celdas).toHaveText(['sin salida', 'sin salida']);
  });
}

test('comparación a 390px desde alias: en L4 cada celda de «Salida» dice lo impreso', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await abrirComparacion(page, 'alias', 4);
  const celdas = dialogo(page).getByRole('table').getByRole('row', { name: /^Salida/ }).getByRole('cell');
  await expect(celdas).toHaveText(['[2, 0, 3]', '[2, 1, 3]']);
});

for (const [ancho, alto] of [[320, 640], [390, 844], [1280, 720]] as const) {
  test(`comparación a ${ancho}px: el texto final cabe entero`, async ({ page }) => {
    await page.setViewportSize({ width: ancho, height: alto });
    await abrirComparacion(page, 'alias', 4);
    const final = dialogo(page).getByRole('status').filter({ hasText: 'No quedan pasos en ninguna de las dos ejecuciones.' });
    await expect(final).toBeInViewport({ ratio: 1 });
    expect(await final.evaluate((e) => e.scrollWidth <= e.clientWidth && e.scrollHeight <= e.clientHeight)).toBe(true);
  });
}

test('comparación: la línea que falla en los dos lados se marca como error, y la que no falla no', async ({ page }) => {
  await abrir(page, ruta('referencias', 'alias-fuera'));
  await paso(page).fill('3');
  await boton(page, 'Comparar con copy()').click();
  const linea = dialogo(page).locator('[data-linea="L3"]');
  await expect(linea).toHaveClass(/con-error/);
  await expect(linea).toHaveAttribute('aria-current', 'step');
  await expect(dialogo(page).locator('.con-error')).toHaveCount(1);
  await dialogo(page).getByRole('button', { name: 'Retroceder' }).click();
  await expect(dialogo(page).locator('.con-error')).toHaveCount(0);
});

