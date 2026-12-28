// Comparación de demoras: «más de 10» frente a «10 o más». La tabla de momentos está escrita desde el diseño
// (§5 y P5): se alinean por línea y vuelta, y el lado que no tiene un momento se queda en su paso anterior.
import type { Page } from '@playwright/test';
import { abrir, avanzarA, boton, caso, ejecutar, expect, paso, principal, region, reposar, revelar, rotuloAvance, ruta, tamano, test } from './apoyo';
import { auditar } from './auditoria';
import { evaluacion } from './contrato';

test.use({ launchOptions: { ignoreDefaultArgs: ['--hide-scrollbars'] } });

const ANCHA = 'body, body button, body select, body input { font-family: Verdana, "DejaVu Sans", sans-serif !important }';
const VERSIONES_COMPARABLES = [
  ['mayor', 'Comparar con >=', 9],
  ['mayor-igual', 'Comparar con >', 9],
] as const;
const dialogo = (page: Page) => page.locator('dialog:modal');
const abridores = (page: Page) => page.getByRole('button', { name: /^Comparar con/ });
const lado = (page: Page, nombre: 'Más de 10' | '10 o más') => dialogo(page).getByRole('region', { name: nombre, exact: true });

/** [línea, vuelta, aceptados con >, aceptados con >=, minutos, salida]. `null`: todavía no existe. */
type Momento = [number, number | null, string | null, string | null, number | null, boolean];
const V: Momento[] = [
  [1, null, null, null, null, false],
  [2, null, '', '', null, false],
  [3, 1, '', '', 12, false],
  [4, 1, '', '', 12, false],
  [5, 1, '12', '12', 12, false],
  [3, 2, '12', '12', 8, false],
  [4, 2, '12', '12', 8, false],
  [3, 3, '12', '12', 10, false],
  [4, 3, '12', '12', 10, false],
  // Solo «10 o más» agrega el 10.
  [5, 3, '12', '12,10', 10, false],
  [3, 4, '12', '12,10', 15, false],
  [4, 4, '12', '12,10', 15, false],
  [5, 4, '12,15', '12,10,15', 15, false],
  [3, null, '12,15', '12,10,15', 15, false],
  [6, null, '12,15', '12,10,15', 15, true],
];
const DIVERGE = 10;
const RETORNO = 8;
const escrito = (a: string | null) => (a === null ? 'sin crear' : `[${a.replaceAll(',', ', ')}]`);

const fila = (page: Page, nombre: string) =>
  dialogo(page).getByRole('row').filter({ has: page.getByRole('rowheader', { name: nombre, exact: true }) }).getByRole('cell');

async function comprobarMomento(page: Page, n: number) {
  const [linea, vuelta, mayor, igual, minutos, salida] = V[n - 1]!;
  const que = `momento ${n} (línea ${linea}, vuelta ${vuelta ?? '—'})`;
  await expect(dialogo(page).locator('[data-linea][aria-current="step"]'), que).toHaveAttribute('data-linea', `L${linea}`);
  await expect(fila(page, 'aceptados'), que).toHaveText([escrito(mayor), escrito(igual)]);
  await expect(fila(page, 'minutos'), que).toHaveText(Array(2).fill(minutos === null ? 'sin crear' : String(minutos)));
  await expect(fila(page, 'Salida'), que).toHaveText(salida ? ['[12, 15]', '[12, 10, 15]'] : ['sin salida', 'sin salida']);
  for (const [nombre, aceptados, impreso] of [['Más de 10', mayor, '[12, 15]'], ['10 o más', igual, '[12, 10, 15]']] as const) {
    if (aceptados !== null) await expect(lado(page, nombre).locator('p.sr-only').first(), que).toContainText(`Lista B: ${escrito(aceptados)}.`);
    const consola = lado(page, nombre).getByRole('region', { name: 'Salida' }).locator('pre');
    if (salida) await expect(consola, que).toHaveText(impreso);
    else await expect(consola, que).toHaveCount(0);
  }
  // Solo «más de 10» se salta la línea 5 de la tercera vuelta.
  await expect(lado(page, 'Más de 10').locator('.omitida:not(.medida)'), que).toHaveText(
    n === DIVERGE ? ['La línea 5 no se ejecuta en esta vuelta.'] : [],
  );
  await expect(lado(page, '10 o más').locator('.omitida:not(.medida)'), que).toHaveCount(0);
}

/** Estudiar, predicción resuelta, hasta la decisión sobre el 10 (paso 9). */
async function hastaLaDecision(page: Page, v: 'mayor' | 'mayor-igual') {
  const c = caso(`demoras/${v}`);
  await abrir(page, ruta('demoras', v, 'exploracion'));
  for (let p = 1; p <= c.pausa; p += 1) await avanzarA(page, c, p);
  await revelar(page);
  await avanzarA(page, c, 9);
  return c;
}
async function abrirComparacion(page: Page, v: 'mayor' | 'mayor-igual', rotulo: string) {
  await hastaLaDecision(page, v);
  await boton(page, rotulo).click();
  await expect(dialogo(page)).toBeVisible();
}

for (const [v, rotulo, origen] of VERSIONES_COMPARABLES) {
  test(`no disponible antes de resolver ni antes de la decisión; solo desde el paso ${origen}: ${v}`, async ({ page }) => {
    const c = caso(`demoras/${v}`);
    await abrir(page, ruta('demoras', v, 'exploracion'));
    for (let p = 0; p <= c.pausa; p += 1) {
      await expect(abridores(page), `paso ${p} pendiente`).toHaveCount(0);
      if (p < c.pausa) await avanzarA(page, c, p + 1);
    }
    await revelar(page);
    await expect(abridores(page), 'resuelta, aún sin llegar a la decisión').toHaveCount(0);
    await avanzarA(page, c, origen);
    await expect(boton(page, rotulo)).toBeVisible();
    await page.clock.install();
    await boton(page, 'Reproducir').click();
    await expect(abridores(page), 'reproduciendo').toHaveCount(0);
    await boton(page, 'Pausar').click();
    // La reproducción puede avanzar antes de que llegue la pausa: el paso de partida se fija.
    await paso(page).fill(String(origen));
    await expect(boton(page, rotulo)).toBeVisible();
    for (let p = origen - 1; p >= 0; p -= 1) {
      await boton(page, 'Retroceder').click();
      await expect(abridores(page), `de vuelta al paso ${p}`).toHaveCount(0);
    }
  });

  test(`contraste, avance, retroceso y tercera entrega: ${v}`, { tag: '@critico' }, async ({ page }) => {
    await abrirComparacion(page, v, rotulo);
    await expect(dialogo(page)).toContainText('> 10');
    await expect(dialogo(page)).toContainText('>= 10');
    await comprobarMomento(page, origen);
    for (let n = origen + 1; n <= V.length; n += 1) {
      await ejecutar(page).click();
      await comprobarMomento(page, n);
    }
    await expect(dialogo(page).getByRole('status').filter({ hasText: 'No quedan pasos en ninguna de las dos ejecuciones.' })).toBeVisible();
    await expect(ejecutar(page)).toHaveCount(0);
    const volver = dialogo(page).getByRole('button', { name: 'Volver a la tercera entrega' });
    await expect(volver, 'al terminar recibe el foco').toBeFocused();
    for (let n = V.length - 1; n >= 1; n -= 1) {
      await dialogo(page).getByRole('button', { name: 'Retroceder' }).click();
      await comprobarMomento(page, n);
    }
    await page.keyboard.press('ArrowLeft');
    await expect(dialogo(page).locator('[data-linea][aria-current="step"]')).toHaveCount(0);
    for (let n = 1; n <= DIVERGE; n += 1) await page.keyboard.press('ArrowRight');
    await comprobarMomento(page, DIVERGE);
    await volver.click();
    await comprobarMomento(page, RETORNO);
    await expect(volver).toHaveAttribute('aria-disabled', 'true');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await comprobarMomento(page, DIVERGE);
  });

  test(`cerrar recupera foco y paso; recargar no deja la comparación abierta: ${v}`, async ({ page }) => {
    await abrirComparacion(page, v, rotulo);
    const url = page.url();
    for (const tecla of ['ArrowRight', 'ArrowRight', 'ArrowRight', 'r', 'Space']) await page.keyboard.press(tecla);
    await page.keyboard.press('Escape');
    await expect(dialogo(page)).toHaveCount(0);
    await expect(boton(page, rotulo)).toBeFocused();
    await expect(paso(page)).toHaveValue(String(origen));
    await expect(paso(page)).toHaveAttribute('aria-valuetext', 'Paso 9 · línea 4 · vuelta 3');
    await expect(boton(page, 'Pausar')).toHaveCount(0);
    expect(page.url()).toBe(url);
    await boton(page, rotulo).click();
    await comprobarMomento(page, origen);
    await dialogo(page).getByRole('button', { name: 'Cerrar comparación' }).click();
    await expect(boton(page, rotulo)).toBeFocused();
    await boton(page, rotulo).click();
    await page.reload();
    await expect(paso(page)).toHaveValue(String(origen));
    await expect(dialogo(page)).toHaveCount(0);
    await expect(boton(page, rotulo)).toBeVisible();
    await expect(region(page, 'Predicción').or(region(page, 'Explicación')).first()).toBeVisible();
    await expect(principal(page)).toHaveText(rotuloAvance(caso(`demoras/${v}`), origen + 1));
  });
}

// R15.6: el lado que no tiene un momento no dio ningún paso, así que no repite su animación.
for (const [v, rotulo] of VERSIONES_COMPARABLES) {
  test(`el lado que omite un momento no se anima: ${v}`, async ({ page }) => {
    await abrirComparacion(page, v, rotulo);
    const animado = (nombre: 'Más de 10' | '10 o más') =>
      lado(page, nombre)
        .getByRole('region', { name: 'Diagrama' })
        .evaluate((e) => [e.classList.contains('anima'), e.getAnimations({ subtree: true }).length > 0] as const);
    for (let n = 10; n <= V.length; n += 1) {
      await ejecutar(page).click();
      // Sin esperar: la animación se mira recién dado el paso.
      const [menos, mas] = [await animado('Más de 10'), await animado('10 o más')];
      expect(mas[0], `momento ${n}: el lado que ejecuta se anima`).toBe(true);
      if (n === DIVERGE) expect(menos, `momento ${n}: el lado que omite`).toEqual([false, false]);
      else expect(menos[0], `momento ${n}`).toBe(true);
      await reposar(page);
    }
  });
}

test('sin registros no hay comparación, tampoco en autoevaluación con reglas comparables', async ({ page }) => {
  await abrir(page, ruta('demoras', 'sin-datos'));
  for (let p = 0; p <= 4; p += 1) {
    await paso(page).fill(String(p));
    await expect(abridores(page), `paso ${p}`).toHaveCount(0);
  }
  await page.goto('about:blank');
  await abrir(page, evaluacion('demoras', '01'));
  await revelar(page);
  await ejecutar(page).click();
  await expect(paso(page)).toHaveValue('9');
  await expect(abridores(page)).toHaveCount(0);
});

// Anchos a ambos lados de los cortes de una y dos columnas, con la barra de desplazamiento del sistema.
for (const ancha of [false, true]) {
  test.describe(`comparación, fuente ${ancha ? 'ancha' : 'del sistema'}`, () => {
    test.use({ bypassCSP: ancha });
    for (const ancho of [320, 390, 699, 700, 768, 820, 1024, 1280]) {
      for (const t of ['100', '140']) {
        test(`comparación a ${ancho}px al ${t} %, fuente ${ancha ? 'ancha' : 'del sistema'}: cada momento sin solapes, recortes ni desborde`, async ({ page }) => {
          test.slow();
          await page.setViewportSize({ width: ancho, height: ancho < 700 ? 844 : 800 });
          expect(await page.evaluate(() => CSS.supports('selector(::-webkit-scrollbar)'))).toBe(true);
          await abrir(page, ruta('demoras', 'mayor'));
          if (ancha) await page.addStyleTag({ content: ANCHA });
          await tamano(page, t);
          await paso(page).fill('9');
          await boton(page, 'Comparar con >=').click();
          await expect(dialogo(page)).toBeVisible();
          for (let n = 9; n <= V.length; n += 1) {
            await reposar(page);
            expect.soft(await auditar(page), `momento ${n}`).toEqual([]);
            const sobra = await dialogo(page).evaluate((d) =>
              [d, ...d.querySelectorAll<HTMLElement>('*')]
                .filter((e) => !e.closest('.sr-only, .medida') && /auto|scroll/.test(getComputedStyle(e).overflowX) && e.scrollWidth > e.clientWidth + 1)
                .map((e) => e.className),
            );
            expect.soft(sobra, `momento ${n}: desplazamiento horizontal dentro del diálogo`).toEqual([]);
            await expect(fila(page, 'aceptados')).toHaveCount(2);
            if (n < V.length) await ejecutar(page).click();
          }
          await dialogo(page).getByRole('button', { name: 'Volver a la tercera entrega' }).click();
          await comprobarMomento(page, RETORNO);
          for (const nombre of ['Volver a la tercera entrega', 'Retroceder', 'Cerrar comparación']) {
            await expect.soft(dialogo(page).getByRole('button', { name: nombre }), nombre).toBeInViewport({ ratio: 1 });
          }
          await expect.soft(ejecutar(page)).toBeInViewport({ ratio: 1 });
        });
      }
    }
  });
}
