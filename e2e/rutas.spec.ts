import { BASES, boton, combo, expect, modo, paso, ruta, test } from './apoyo';

for (const base of BASES) {
  test.describe(base ? 'subruta' : 'raíz', () => {
    test('índice, enlaces a los tres capítulos y vuelta; título sin variante', async ({ page }) => {
      await page.goto(`./${base}`);
      for (const titulo of ['Tipos de datos', 'Índices de una lista', 'Referencias y copias de listas']) {
        await page.getByRole('link', { name: titulo }).click();
        await expect(page.getByRole('heading', { level: 1, name: titulo })).toBeVisible();
        await expect(page).toHaveTitle(`${titulo} · Data Science Programming Lab`);
        await page.getByRole('link', { name: 'Volver al índice' }).click();
        await expect(page.getByRole('link', { name: titulo })).toBeVisible();
      }
      await page.getByText('Acerca del simulador').click();
      await expect(page.getByText(/no ejecuta Python/i)).toBeVisible();
      expect(new URL(page.url()).pathname).toBe(`/${base}`);
    });

    test('enlace directo, recarga, enlace copiado y valores predeterminados', async ({ page, context }) => {
      await context.grantPermissions(['clipboard-read', 'clipboard-write']);
      await page.goto(ruta('indices', 'fuera', 'exploracion', base));
      await expect(page.locator('[data-linea="L2"] code')).toHaveText('i = 3');
      await expect(modo(page, 'Exploración')).toBeChecked();
      await paso(page).fill('2');
      await page.reload();
      await expect(page.locator('[data-linea="L2"] code')).toHaveText('i = 3');
      await expect(paso(page)).toHaveValue('0');
      await boton(page, 'Copiar enlace').click();
      await expect(page.getByRole('status')).toContainText('Enlace copiado');
      const copiado = await page.evaluate(() => navigator.clipboard.readText());
      expect(copiado).toBe(page.url());
      expect(new URL(copiado).pathname).toBe(`/${base}`);
      await page.goto(`./${base}#/caso/referencias`);
      await expect(page).toHaveURL(/modo=presentacion&v=03$/);
      await expect(modo(page, 'Presentación')).toBeChecked();
    });

    for (const [nombre, hash, mensaje, conCapitulo] of [
      ['capítulo', '#/caso/bucles', /cap[ií]tulo/i, false],
      ['variante', '#/caso/tipos?variante=zzz', /«variante»/, true],
      ['modo', '#/caso/tipos?modo=zzz', /«modo»/, true],
      ['parámetro repetido', '#/caso/tipos?modo=presentacion&modo=exploracion', /repetido/, true],
      ['versión', '#/caso/tipos?v=2', /./, true],
      ['codificación', '#/caso/tipos?variante=%E0%A4', /codificaci[oó]n/i, true],
      ['camino', '#/otra/cosa', /ninguna p[aá]gina/i, false],
    ] as const) {
      test(`ruta inválida (${nombre}): explica y no inicia el caso`, async ({ page }) => {
        await page.goto(`./${base}${hash}`);
        await expect(page.getByRole('alert')).toContainText(mensaje);
        await expect(page.getByRole('slider')).toHaveCount(0);
        await expect(page.getByRole('link', { name: /con los valores predeterminados/ })).toHaveCount(conCapitulo ? 1 : 0);
        if (conCapitulo) {
          await page.getByRole('link', { name: /con los valores predeterminados/ }).click();
          await expect(paso(page)).toBeVisible();
          await page.goBack();
        }
        await page.getByRole('link', { name: 'Volver al índice' }).click();
        await expect(page.getByRole('link', { name: 'Tipos de datos' })).toBeVisible();
      });
    }

    test('las variantes no se acumulan en el historial', async ({ page }) => {
      await page.goto(`./${base}`);
      await page.getByRole('link', { name: 'Tipos de datos' }).click();
      await combo(page, 'Variante').selectOption({ index: 1 });
      await combo(page, 'Variante').selectOption({ index: 2 });
      await page.goBack();
      await expect(page.getByRole('link', { name: 'Tipos de datos' })).toBeVisible();
    });
  });
}

test('sessionStorage corrupto o inaccesible: la aplicación continúa', async ({ page }) => {
  await page.addInitScript(() => {
    if (location.protocol.startsWith('http')) sessionStorage.setItem('dspl:evaluacion', '{corrupto');
  });
  await page.goto(ruta('tipos', 'texto'));
  await expect(paso(page)).toBeVisible();
  await page.addInitScript(() => {
    Object.defineProperty(window, 'sessionStorage', { get() { throw new Error('denegado'); } });
  });
  await page.goto('about:blank');
  await page.goto(ruta('tipos', 'texto', 'evaluacion'));
  await expect(boton(page, 'Revelar respuesta')).toBeVisible();
});

test('solo se cargan recursos del origen y la vista del caso se carga de forma diferida', async ({ page }) => {
  const scripts: string[] = [];
  page.on('request', (r) => r.resourceType() === 'script' && scripts.push(r.url()));
  await page.goto('./');
  await expect(page.getByRole('link', { name: 'Tipos de datos' })).toBeVisible();
  const enIndice = scripts.length;
  await expect(page.locator('meta[http-equiv="Content-Security-Policy"]')).toHaveAttribute('content', /default-src 'none'.*script-src 'self'/);
  await page.getByRole('link', { name: 'Tipos de datos' }).click();
  await expect(paso(page)).toBeVisible();
  expect(scripts.length).toBeGreaterThan(enIndice);
});
