// Bloque C: índice sin resolver, paso cero, cada control, revelada errada y ensayo.
import type { Page } from '@playwright/test';
import { capitulos } from '../src/content';
import { abrir, BASES, boton, cerrar, combo, ejecutar, expect, modo, opciones, panel, paso, region, revelar, ruta, test } from './apoyo';
import { evaluacion, INVITACIONES, OPCIONES_REF1, TITULOS, variante, VARIANTES } from './contrato';

for (const base of BASES) {
  test(`${base ? 'subruta' : 'raíz'}: el índice abre cada caso en un clic y no resuelve nada`, async ({ page }) => {
    await page.goto(`./${base}`);
    for (const [id, titulo] of Object.entries(TITULOS)) {
      await expect(page.getByRole('link', { name: titulo, exact: true })).toBeVisible();
      await expect(page.getByText(INVITACIONES[id as keyof typeof INVITACIONES])).toBeVisible();
    }
    const texto = await page.locator('body').innerText();
    for (const trozo of ['"7"', '= ?', 'paradas[-1]', 'prueba = cupos', 'prueba[1] = 0']) expect.soft(texto, trozo).toContain(trozo);
    expect.soft(texto).not.toMatch(/777|[-−][23]\b|\[2, ?0, ?3\]|IndexError|ValueError/);
    const acerca = page.locator('details').filter({ hasText: 'Acerca del simulador' });
    await expect(acerca).not.toHaveAttribute('open', '');
    await acerca.locator('summary').click();
    await expect(acerca).toContainText(/no ejecuta Python/i);
    expect(await acerca.innerText()).not.toMatch(/\b11\b|once/i);
    for (const titulo of Object.values(TITULOS)) {
      await page.getByRole('link', { name: titulo, exact: true }).click();
      await expect(page.getByRole('heading', { level: 1, name: titulo })).toBeVisible();
      await expect(paso(page)).toHaveValue('0');
      await page.getByRole('link', { name: 'Volver al índice' }).click();
    }
  });
}

for (const v of VARIANTES) {
  test(`paso cero: ${v.nombre}`, async ({ page }) => {
    await abrir(page, ruta(v.capitulo, v.variante));
    await expect(page.getByText('Datos de entrada')).toBeVisible();
    await expect(page.getByText('En memoria')).toBeVisible();
    await expect(region(page, 'Diagrama')).toContainText(/no (hay variables|existe ningún nombre)|vacía/i);
    await expect(region(page, 'Diagrama').locator('[data-nombre]')).toHaveCount(0);
    await expect(page.locator('[aria-current]')).toHaveCount(0);
    await expect(ejecutar(page)).toHaveText('Ejecutar línea 1');
    await ejecutar(page).click();
    await expect(ejecutar(page)).toHaveText('Ejecutar línea 2');
    await expect(page.locator('[data-linea="L1"]')).toHaveAttribute('aria-current', 'step');
  });
}

test('cada control visible hace algo', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await abrir(page, ruta('referencias', 'alias'));
  await expect(boton(page, 'Avanzar')).toHaveCount(0);
  await expect(boton(page, 'Ampliar')).toHaveCount(0);
  await expect(boton(page, 'Glosario')).toHaveCount(0);
  await expect(combo(page, 'Velocidad')).toBeHidden();
  await ejecutar(page).click();
  await expect(paso(page)).toHaveValue('1');
  await boton(page, 'Retroceder').click();
  await expect(paso(page)).toHaveValue('0');
  await paso(page).fill('3');
  await boton(page, 'Reiniciar').click();
  await expect(paso(page)).toHaveValue('0');
  await boton(page, 'Reproducir').click();
  await boton(page, 'Pausar').click();
  await expect(boton(page, 'Reproducir')).toBeVisible();
  for (const nombre of ['Guía de repaso', 'Ayuda docente', 'Opciones']) {
    await boton(page, nombre).click();
    await expect(panel(page)).toBeVisible();
    await cerrar(page);
    await expect(boton(page, nombre)).toBeFocused();
  }
  await boton(page, 'Opciones').click();
  await expect(combo(page, 'Velocidad')).toBeVisible();
  await expect(page.getByRole('checkbox', { name: 'Pausar en la predicción' })).toBeChecked();
  await expect(panel(page)).toContainText('Acerca del simulador');
  await boton(page, 'Pantalla completa').click();
  await expect.poll(() => page.evaluate(() => Boolean(document.fullscreenElement))).toBe(true);
  await page.evaluate(() => document.exitFullscreen());
  if (await panel(page).count()) await cerrar(page);
  const letra = () => page.locator('[data-linea="L1"] code').evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
  const antes = await letra();
  await combo(page, 'Tamaño de texto').selectOption('140');
  expect(await letra()).toBeGreaterThan(antes);
  await boton(page, 'Copiar enlace').click();
  await expect(page.getByText('Enlace copiado')).toBeVisible();
  await modo(page, 'Exploración').check();
  await expect(region(page, 'Inspector')).toBeVisible();
  await combo(page, 'Variante').selectOption({ label: variante('referencias/copia').etiqueta });
  await expect(page.locator('[data-linea="L2"] code')).toHaveText('prueba = cupos.copy()');
  await boton(page, 'Iniciar evaluación').click();
  await expect(boton(page, 'Revelar respuesta')).toBeVisible();
  await page.getByRole('link', { name: 'Volver al índice' }).click();
  await expect(page.getByRole('link', { name: TITULOS.tipos })).toBeVisible();
});

test('bloqueada: sin guía ni ayuda; Opciones sin pausa en la predicción', async ({ page }) => {
  await abrir(page, evaluacion('referencias', '02'));
  await expect(boton(page, 'Guía de repaso')).toHaveCount(0);
  await expect(boton(page, 'Ayuda docente')).toHaveCount(0);
  await boton(page, 'Opciones').click();
  await expect(page.getByRole('checkbox', { name: 'Pausar en la predicción' })).toHaveCount(0);
});

/** Posición en el documento del primer elemento con el texto. */
const orden = async (page: Page, textos: (string | RegExp)[]) => {
  const ys = [];
  for (const t of textos) ys.push((await region(page, 'Predicción').getByText(t).first().boundingBox())!.y);
  return ys;
};

test('revelada errada: elección, respuesta, comprobación y alternativas plegadas (S11)', async ({ page }) => {
  await abrir(page, evaluacion('referencias', '02'));
  await opciones(page).getByRole('radio', { name: OPCIONES_REF1[0] }).check();
  await revelar(page);
  const ys = await orden(page, [/^Elegiste:/, /Respuesta:/, /Cómo comprobarlo/, 'Ver las demás alternativas']);
  expect(ys).toEqual([...ys].sort((a, b) => a - b));
  await expect(region(page, 'Predicción')).toContainText('No es correcta');
  const resto = region(page, 'Predicción').locator('details').filter({ hasText: 'Ver las demás alternativas' });
  await expect(resto).not.toHaveAttribute('open', '');
  await expect(resto.getByText(OPCIONES_REF1[2]!)).toBeHidden();
  await resto.locator('summary').click();
  await expect(resto.getByText(OPCIONES_REF1[2]!)).toBeVisible();
  await boton(page, 'Comprobar paso a paso').click();
  await expect(paso(page)).toHaveValue('3');
  await boton(page, 'Nueva predicción').click();
  await expect(boton(page, 'Revelar respuesta')).toBeVisible();
});

test('revelada sin elección: se omite «Elegiste»', async ({ page }) => {
  await abrir(page, evaluacion('referencias', '02'));
  await revelar(page);
  await expect(region(page, 'Predicción').getByText(/^Elegiste:/)).toHaveCount(0);
  await expect(region(page, 'Predicción')).toContainText('Respuesta:');
});

for (const origen of ['fuera', 'vacia'] as const) {
  test(`ensayo tras el fallo cambia de variante (${origen}); no en evaluación`, async ({ page }) => {
    const ensayo = capitulos.find((c) => c.id === 'indices')!.variantes.find((v) => v.id === origen)!.ensayo!;
    await abrir(page, ruta('indices', origen));
    await expect(boton(page, ensayo.texto)).toHaveCount(0);
    await paso(page).fill('3');
    await boton(page, ensayo.texto).click();
    await expect(page).toHaveURL(new RegExp(`modo=presentacion&v=${variante(`indices/${ensayo.varianteId}`).version}$`));
    await expect(page.locator('[data-linea] code')).toHaveText(variante(`indices/${ensayo.varianteId}`).codigo);
    await page.goto('about:blank');
    await abrir(page, evaluacion('indices', variante(`indices/${origen}`).version));
    await revelar(page);
    await boton(page, 'Comprobar paso a paso').click();
    await expect(paso(page)).toHaveValue('3');
    await expect(boton(page, ensayo.texto)).toHaveCount(0);
  });
}
