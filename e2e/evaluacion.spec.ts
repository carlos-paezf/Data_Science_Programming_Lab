// La compuerta de la predicción (Estudiar y autoevaluación) y los gestos que la abren. Las fugas, en fugas.spec.ts.
import { abrir, BASES, boton, combo, comprobarRespuesta, cursor, ejecutar, elegir, expect, modo, opciones, paso, pregunta, region, revelar, ruta, test } from './apoyo';
import { textoOpcion } from './contenido';
import { evaluacion, variante, VARIANTES } from './contrato';

/** La autoevaluación abre en p*; en Estudiar hay que llegar ejecutando. */
async function enPausa(page: Parameters<typeof paso>[0]) {
  if (!page.url().includes('modo=evaluacion')) {
    await ejecutar(page).click();
    await ejecutar(page).click();
  }
  await expect(paso(page)).toHaveValue('2');
}

test('la compuerta resiste deslizador, atajos, Reproducir y reloj', async ({ page }) => {
  await page.clock.install({ time: 0 });
  await abrir(page, evaluacion('referencias', '03'));
  await enPausa(page);
  await expect(boton(page, 'Reproducir')).toHaveAttribute('aria-disabled', 'true');
  await paso(page).focus();
  await page.keyboard.press('End');
  expect(await cursor(page)).toBe(2);
  await page.reload();
  await expect(paso(page)).toHaveValue('2');
  await page.locator('h1').click();
  for (const t of ['ArrowRight', 'ArrowRight', 'Space', 'ArrowRight']) await page.keyboard.press(t);
  await page.clock.runFor(20_000);
  expect(await cursor(page)).toBe(2);
  await expect(paso(page)).toHaveAttribute('max', '4');
  await expect(boton(page, 'Volver a intentar')).toHaveCount(0);
  // En autoevaluación no hay selector de modo ni otra entrada a ella.
  await boton(page, 'Opciones').click();
  await expect(page.getByRole('radiogroup', { name: 'Modo' })).toHaveCount(0);
  await expect(boton(page, 'Autoevaluarme')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(boton(page, 'Ayuda docente')).toHaveCount(0);
  await expect(boton(page, 'Volver a estudiar')).toBeVisible();
});

test('antes de p* se puede reproducir y avanzar; la reproducción se detiene en p*', async ({ page }) => {
  await page.clock.install({ time: 0 });
  await abrir(page, ruta('referencias', 'alias', 'exploracion'));
  await boton(page, 'Reproducir').click();
  // A tramos: cada paso programa el siguiente al pintarse.
  for (let i = 0; i < 30; i += 1) await page.clock.runFor(1_000);
  expect(await cursor(page)).toBe(2);
  await expect(opciones(page)).toBeVisible();
});

// R1-R2 de §3: la ruta pedida gana siempre, también sobre una predicción pendiente o ya vista.
for (const base of BASES) {
  test(`${base ? 'subruta' : 'raíz'}: la ruta pedida gana a lo guardado, sin aviso ni conflicto`, async ({ page }) => {
    await abrir(page, evaluacion('referencias', '02', base));
    await enPausa(page);
    await elegir(page, textoOpcion('referencias', 'copia'));
    for (const [hash, codigo, url, en] of [
      ['#/caso/referencias', 'prueba = cupos', /modo=presentacion&v=03$/, '0'],
      ['#/caso/referencias?modo=presentacion&v=02', 'prueba = cupos.copy()', /modo=presentacion&v=02$/, '0'],
      ['#/caso/referencias?modo=evaluacion&v=04', 'prueba = cupos.copy()', /modo=evaluacion&v=04$/, '2'],
      ['#/caso/referencias?variante=copia&modo=exploracion', 'prueba = cupos.copy()', /modo=exploracion&v=02$/, '0'],
    ] as const) {
      await page.evaluate((h) => (location.hash = h), hash);
      await expect(page, hash).toHaveURL(url);
      await expect(page.locator('[data-linea="L2"] code'), hash).toHaveText(codigo);
      await expect(paso(page), hash).toHaveValue(en);
      await expect(page.getByText(/bloqueada/i)).toHaveCount(0);
      await expect(page.getByRole('link', { name: /en otra pestaña/ })).toHaveCount(0);
    }
    expect(await page.evaluate(() => history.state)).toBeNull();
    expect(await page.evaluate(() => sessionStorage.getItem('dspl:evaluacion'))).toBeNull();
  });
}

test('cambiar de variante abre otra predicción pendiente', async ({ page }) => {
  await abrir(page, evaluacion('indices', '01'));
  await enPausa(page);
  await elegir(page, textoOpcion('indices', 'ultimo'));
  await combo(page, 'Variante').selectOption({ label: 'Versión 3' });
  await expect(page.locator('[data-linea="L2"] code')).toHaveText('i = 3');
  await expect(paso(page)).toHaveValue('2');
  await expect(opciones(page).getByRole('radio', { checked: true })).toHaveCount(0);
});

test('comprobar, avanzar, recargar y volver a intentar', async ({ page }) => {
  await abrir(page, evaluacion('referencias', '02'));
  await enPausa(page);
  const respuesta = region(page, 'Predicción');
  await elegir(page, textoOpcion('referencias', 'copia'));
  await expect(respuesta).not.toContainText('Correcta.');
  await comprobarRespuesta(page).click();
  await expect(respuesta).toContainText('Correcta.');
  await expect(respuesta.locator('details').filter({ hasText: 'Ver más' })).not.toHaveAttribute('open', '');
  await page.reload();
  await expect(respuesta).toContainText('Elegiste:');
  await ejecutar(page).click();
  await ejecutar(page).click();
  await expect(region(page, 'Salida').locator('pre')).toHaveText('[2, 1, 3]');
  await boton(page, 'Volver a intentar').click();
  await expect(paso(page)).toHaveValue('2');
  await expect(respuesta).not.toContainText('Respuesta:');
  await expect(opciones(page).getByRole('radio', { checked: true })).toHaveCount(0);
});

test('autoevaluación ya respondida: volver a estudiar conserva el cursor y la explicación', async ({ page }) => {
  await abrir(page, evaluacion('tipos', '01'));
  await revelar(page);
  await boton(page, 'Volver a estudiar').click();
  await expect(page).toHaveURL(/modo=exploracion&v=01$/);
  await expect(paso(page)).toHaveValue('1');
  await expect(region(page, 'Predicción')).toContainText('Viste la explicación sin responder.');
  await boton(page, 'Opciones').click();
  await expect(modo(page, 'Estudiar')).toBeChecked();
});

// DSP-2.1 P3 y P5: Presentación no muestra ni toca el intento; ver el resultado allí no lo da por visto.
test('Estudiar ↔ Presentación conserva resolución, opción y pistas, aunque la demostración pase del punto', async ({ page }) => {
  await abrir(page, ruta('referencias', 'alias', 'exploracion'));
  await enPausa(page);
  await elegir(page, textoOpcion('referencias', 'alias', false));
  await boton(page, 'Pedir una pista').click();
  const cambiar = async (nombre: 'Estudiar' | 'Presentación') => {
    await boton(page, 'Opciones').click();
    await modo(page, nombre).check();
    if (await page.locator('dialog:modal').count()) await page.keyboard.press('Escape');
  };
  await cambiar('Presentación');
  await expect(opciones(page)).toHaveCount(0);
  await expect(page.getByText('Pista 1 de 3')).toHaveCount(0);
  await cambiar('Estudiar');
  await expect(opciones(page).getByRole('radio', { name: textoOpcion('referencias', 'alias', false), exact: true })).toBeChecked();
  await expect(region(page, 'Predicción')).toContainText('Pista 1 de 3');
  await cambiar('Presentación');
  await paso(page).fill('3');
  await cambiar('Estudiar');
  await expect(paso(page)).toHaveValue('2');
  await expect(opciones(page).getByRole('radio', { name: textoOpcion('referencias', 'alias', false), exact: true })).toBeChecked();
  await expect(region(page, 'Predicción')).toContainText('Pista 1 de 3');
  await expect(page.getByText('Viste la explicación sin responder.')).toHaveCount(0);
});

test('pestaña nueva con el enlace de la barra: mismo programa, sin responder', async ({ page, context }) => {
  await abrir(page, evaluacion('referencias', '02'));
  await enPausa(page);
  await revelar(page);
  const [hija] = await Promise.all([context.waitForEvent('page'), page.evaluate(() => void window.open(location.href, '_blank', 'noopener'))]);
  await expect(combo(hija, 'Variante').locator('option:checked')).toHaveText('Versión 2');
  await expect(hija.locator('[data-linea="L2"] code')).toHaveText('prueba = cupos.copy()');
  await expect(paso(hija), 'abre en p*, sin responder').toHaveValue('2');
  await expect(opciones(hija).getByRole('radio', { checked: true })).toHaveCount(0);
  await expect(pregunta(hija)).toHaveText(variante('referencias/copia').pregunta);
});

// D5: abre en p*, con la pregunta delante; retroceder permite repasar y no se pasa de p*.
for (const v of VARIANTES) {
  test(`autoevaluación abre en p* y permite repasar: ${v.nombre}`, async ({ page }) => {
    await abrir(page, evaluacion(v.capitulo, v.version));
    await expect(paso(page)).toHaveValue(String(v.pausa));
    await expect(pregunta(page)).toHaveText(v.pregunta);
    await expect(opciones(page)).toBeVisible();
    for (let p = v.pausa - 1; p >= 0; p -= 1) {
      await boton(page, 'Retroceder').click();
      await expect(paso(page)).toHaveValue(String(p));
      await expect(pregunta(page)).toHaveText(v.pregunta);
    }
    for (let p = 0; p < v.pausa; p += 1) await ejecutar(page).click();
    await expect(paso(page)).toHaveValue(String(v.pausa));
    await expect(ejecutar(page)).toHaveCount(0);
  });
}
