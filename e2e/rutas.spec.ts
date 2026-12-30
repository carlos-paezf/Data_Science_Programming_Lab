import { abrir, BASES, boton, combo, copiarEnlace, expect, modo, paso, ruta, test } from './apoyo';
import { TITULOS } from './contrato';

for (const base of BASES) {
  test.describe(base ? 'subruta' : 'raíz', () => {
    test('índice, enlaces a los nueve capítulos y vuelta; título sin variante', async ({ page }) => {
      await page.goto(`./${base}`);
      for (const titulo of Object.values(TITULOS)) {
        await page.getByRole('link', { name: titulo, exact: true }).click();
        await expect(page.getByRole('heading', { level: 1, name: titulo, exact: true })).toBeVisible();
        await expect(page).toHaveTitle(`${titulo} · Data Science Programming Lab`);
        await page.getByRole('link', { name: 'Volver al índice' }).click();
        await expect(page.getByRole('link', { name: titulo, exact: true })).toBeVisible();
      }
      await page.getByText('Acerca del simulador').click();
      await expect(page.getByText(/no ejecuta Python/i)).toBeVisible();
      expect(new URL(page.url()).pathname).toBe(`/${base}`);
    });

    test('enlace directo, recarga, enlace copiado y valores predeterminados', async ({ page, context }) => {
      await context.grantPermissions(['clipboard-read', 'clipboard-write']);
      await abrir(page, ruta('indices', 'fuera', 'presentacion', base));
      await expect(page.locator('[data-linea="L2"] code')).toHaveText('i = 3');
      await paso(page).fill('2');
      await page.reload();
      await expect(page.locator('[data-linea="L2"] code')).toHaveText('i = 3');
      // Presentación no guarda nada.
      await expect(paso(page)).toHaveValue('0');
      await copiarEnlace(page);
      await expect(page.getByText('Enlace copiado').first()).toBeVisible();
      const copiado = await page.evaluate(() => navigator.clipboard.readText());
      expect(copiado).toBe(page.url());
      expect(new URL(copiado).pathname).toBe(`/${base}`);
      await page.goto(`./${base}#/caso/referencias`);
      await expect(page).toHaveURL(/modo=presentacion&v=03$/);
      await boton(page, 'Opciones').click();
      await expect(modo(page, 'Presentación')).toBeChecked();
    });

    for (const [nombre, hash, mensaje, conCapitulo] of [
      ['capítulo', '#/caso/Caso_Imposible', /cap[ií]tulo/i, false], // el validador no admite mayúsculas ni «_»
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
        await expect(page.getByRole('link', { name: 'Tipos de datos', exact: true })).toBeVisible();
      });
    }

    test('las variantes no se acumulan en el historial', async ({ page }) => {
      await page.goto(`./${base}`);
      await page.getByRole('link', { name: 'Tipos de datos', exact: true }).click();
      await combo(page, 'Variante').selectOption({ index: 1 });
      await combo(page, 'Variante').selectOption({ index: 2 });
      await page.goBack();
      await expect(page.getByRole('link', { name: 'Tipos de datos', exact: true })).toBeVisible();
    });
  });
}

test('sessionStorage corrupto o inaccesible: la aplicación continúa; la clave anterior se borra', async ({ page }) => {
  await page.addInitScript(() => {
    if (location.protocol.startsWith('http')) {
      sessionStorage.setItem('dspl:estudio', '{corrupto');
      sessionStorage.setItem('dspl:evaluacion', '{corrupto');
    }
  });
  await abrir(page, ruta('tipos', 'texto', 'exploracion'));
  expect(await page.evaluate(() => sessionStorage.getItem('dspl:evaluacion'))).toBeNull();
  await page.addInitScript(() => {
    Object.defineProperty(window, 'sessionStorage', { get() { throw new Error('denegado'); } });
  });
  await page.goto('about:blank');
  await abrir(page, ruta('tipos', 'texto', 'evaluacion'));
  await expect(boton(page, 'Volver a estudiar')).toBeVisible();
});

test('solo se cargan recursos del origen y la vista del caso se carga de forma diferida', async ({ page }) => {
  const scripts: string[] = [];
  page.on('request', (r) => r.resourceType() === 'script' && scripts.push(r.url()));
  await page.goto('./');
  await expect(page.getByRole('link', { name: 'Tipos de datos', exact: true })).toBeVisible();
  const enIndice = scripts.length;
  await expect(page.locator('meta[http-equiv="Content-Security-Policy"]')).toHaveAttribute('content', /default-src 'none'.*script-src 'self'/);
  await page.getByRole('link', { name: 'Tipos de datos', exact: true }).click();
  await expect(paso(page)).toBeVisible();
  expect(scripts.length).toBeGreaterThan(enIndice);
});
