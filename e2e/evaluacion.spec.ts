import type { Page } from '@playwright/test';
import { capitulos } from '../src/content';
import { generarTraza } from '../src/domain';
import { BASES, boton, casos, combo, cursor, expect, modo, paso, region, ruta, test, type PasoReferencia, pasosReferencia, ejecutar, cerrar, iniciar } from './apoyo';

/** Texto, atributos y árbol de accesibilidad completos. */
async function volcado(page: Page) {
  const html = await page.evaluate(() => document.documentElement.outerHTML);
  const atributos = await page.evaluate(() =>
    [...document.querySelectorAll('*')].flatMap((e) =>
      // d y viewBox son geometría; href y src de los recursos compilados llevan huellas.
      [...e.attributes].filter((a) => !['d', 'src', 'content'].includes(a.name)).map((a) => `${a.name}=${a.value}`),
    ),
  );
  const cdp = await page.context().newCDPSession(page);
  const { nodes } = await cdp.send('Accessibility.getFullAXTree');
  await cdp.detach();
  const ax = nodes
    .flatMap((n) => [n.name?.value, n.description?.value, n.value?.value, ...(n.properties ?? []).map((p) => p.value.value)])
    .filter((v) => typeof v === 'string' || typeof v === 'number')
    .join('\n');
  return { html, atributos, ax, url: page.url(), titulo: await page.title() };
}

const escapar = (s: string) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

function prohibidos(capituloId: string) {
  const c = capitulos.find((x) => x.id === capituloId)!;
  const textos: [string, string][] = [
    ['invitación', c.invitacion],
    ['objetivo', c.objetivo],
    ['regla de ampliación', c.ampliacion.regla],
    ['error frecuente', c.ampliacion.errorFrecuente],
    ['ejemplo de ampliación', c.ampliacion.ejemplo],
    ...c.ayudaDocente.map((t): [string, string] => ['ayuda docente', t]),
  ];
  for (const v of c.variantes) {
    textos.push(['etiqueta real', v.etiqueta], ['propósito', v.proposito], ['consigna', v.consigna], ['justificación', v.prediccion.justificacion], ['comprobación', v.prediccion.comprobacion]);
    textos.push(...v.prediccion.opciones.map((o): [string, string] => ['comentario de opción', o.explicacion]));
    textos.push(...Object.values(v.anotaciones).map((t): [string, string] => ['anotación', t!]));
    for (const { operacion } of generarTraza(c.id, v.id).pasos) {
      const n = operacion.narracion;
      for (const t of [n.ocurrio, n.porque, n.cambio, n.siguiente, n.frase]) textos.push(['narración', t]);
      textos.push(['acción', operacion.accion], ['clase de detalle', operacion.detalle.clase]);
      if (operacion.cambio) textos.push(['cambio', operacion.cambio]);
    }
  }
  return textos;
}

async function sinFugas(page: Page, capituloId: string, varianteId: string, p: number) {
  const capitulo = capitulos.find((c) => c.id === capituloId)!;
  const variante = capitulo.variantes.find((v) => v.id === varianteId)!;
  const v = await volcado(page);
  // Lo que el diseño declara visible puede coincidir literalmente con un texto reservado.
  const permitido = [
    capitulo.titulo,
    variante.prediccion.pregunta,
    ...variante.prediccion.pistas,
    variante.prediccion.evidenciaVisible,
    ...variante.prediccion.opciones.map((o) => o.texto),
  ].join('\n');
  const fugas = prohibidos(capituloId)
    .filter(([, t]) => !permitido.includes(t))
    // «cambio» de la operación puede ser muy corto; se busca tal cual en el texto, no como fragmento de una clase.
    .filter(([, t]) => v.html.includes(escapar(t)) || v.ax.includes(t))
    .map(([clase, t]) => `${clase}: ${t}`);
  expect([...new Set(fugas)], `fugas en ${capituloId}/${varianteId} paso ${p}`).toEqual([]);

  const ids = capitulo.variantes.map((x) => x.id);
  const conId = v.atributos.filter((a) => ids.some((id) => new RegExp(`(^|[^\\p{L}])${id}($|[^\\p{L}])`, 'u').test(a.slice(a.indexOf('=') + 1))));
  expect(conId, 'atributos con Variante.id').toEqual([]);
  expect(v.url).toMatch(/#\/caso\/[a-z]+\?modo=evaluacion&v=\d\d$/);
  expect(v.titulo).toBe(`${capitulo.titulo} · Data Science Programming Lab`);
  expect(v.html).not.toMatch(/data-metrica|class="[^"]*\b(correcta|incorrecta|comentario)\b|Correcta\.|No es correcta|Excepción del programa|Respuesta:|Justificación:|Línea \d+ de \d+|aria-label="(Inspector|Historial|Antes y después)"/);
  expect(v.ax).not.toMatch(/Línea \d+ de \d+|Correcta\.|Respuesta:|list index|list assignment|invalid literal/);
  await expect(paso(page)).toHaveAttribute('max', String(variante.prediccion.pausaTras.slice(1)));
}

/** El diagrama bloqueado muestra exactamente la evidencia del paso p (referencia CPython). */
async function evidencia(page: Page, r: PasoReferencia | undefined) {
  await expect(page.locator('[data-nombre] .identificador')).toHaveText((r?.nombres ?? []).map((n) => n.nombre));
  await expect(page.locator('path[data-flecha]')).toHaveCount((r?.nombres ?? []).filter((n) => n.tipo === 'list').length);
  await expect(region(page, 'Salida')).toContainText('Sin salida todavía');
}

for (const caso of casos) {
  test(`fugas: ${caso.nombre} bloqueada, del paso 0 a p*`, async ({ page }) => {
    const variante = capitulos.find((c) => c.id === caso.capitulo)!.variantes.find((v) => v.id === caso.variante)!;
    const referencia = pasosReferencia(caso.capitulo, caso.variante);
    await page.goto(ruta(caso.capitulo, caso.variante, 'evaluacion'));
    await expect(boton(page, 'Revelar respuesta')).toBeVisible();
    await expect(paso(page)).toHaveValue(String(caso.pausa));
    for (let p = caso.pausa; p >= 0; p -= 1) {
      await expect(paso(page)).toHaveValue(String(p));
      await evidencia(page, referencia[p - 1]);
      await sinFugas(page, caso.capitulo, caso.variante, p);
      if (p) await boton(page, 'Retroceder').click();
    }
    // Las pistas y las opciones sí están, también en el árbol accesible.
    const { ax } = await volcado(page);
    for (const t of [variante.prediccion.pregunta, ...variante.prediccion.pistas, ...variante.prediccion.opciones.map((o) => o.texto)]) {
      expect(ax).toContain(t);
    }
    await expect(page.getByRole('radiogroup', { name: 'Tu predicción' }).getByRole('radio')).toHaveCount(variante.prediccion.opciones.length);
    await expect(combo(page, 'Variante').locator('option:checked')).toHaveText(variante.etiquetaNeutra);
  });
}

test('entrar en evaluación desde el final de Exploración no deja rastro del caso resuelto', async ({ page }) => {
  await page.goto(ruta('referencias', 'copia', 'exploracion'));
  await paso(page).fill('4');
  await boton(page, 'Guía de repaso').click();
  await cerrar(page);
  await boton(page, 'Copiar enlace').click();
  await iniciar(page);
  await expect(paso(page)).toHaveValue('2');
  await sinFugas(page, 'referencias', 'copia', 2);
});

async function sigueBloqueada(page: Page, pausa = 2) {
  await expect(boton(page, 'Revelar respuesta')).toBeVisible();
  await expect(page.getByText(/^Evaluación formativa · Versión \d+$/)).toBeVisible();
  expect(await cursor(page)).toBeLessThanOrEqual(pausa);
  await expect(paso(page)).toHaveAttribute('max', String(pausa));
}

test('el bloqueo resiste la acción principal, deslizador, atajos, Reproducir, reloj y sin controles de modo', async ({ page }) => {
  await page.clock.install({ time: 0 });
  await page.goto(ruta('referencias', 'alias', 'evaluacion'));
  await expect(ejecutar(page)).toBeDisabled();
  await expect(boton(page, 'Reproducir')).toBeDisabled();
  await paso(page).focus();
  await page.keyboard.press('End');
  await paso(page).evaluate((e: HTMLInputElement) => {
    e.max = '4';
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(e, '4');
    e.dispatchEvent(new Event('input', { bubbles: true }));
  });
  expect(await cursor(page), 'manipular el deslizador no pasa de p*').toBeLessThanOrEqual(2);
  await page.reload();
  await page.locator('h1').click();
  for (const t of ['ArrowRight', 'ArrowRight', 'Space', 'ArrowRight']) await page.keyboard.press(t);
  await page.clock.runFor(20_000);
  await sigueBloqueada(page);
  // S3: en evaluación no se renderizan las radios ni el botón.
  await expect(page.getByRole('radiogroup', { name: 'Modo' })).toHaveCount(0);
  await expect(boton(page, 'Iniciar evaluación')).toHaveCount(0);
  await expect(boton(page, 'Salir de la evaluación')).toHaveCount(0);
  for (const nombre of ['Guía de repaso', 'Ayuda docente']) await expect(boton(page, nombre)).toHaveCount(0);
  await sigueBloqueada(page);
});

for (const base of BASES) {
  test(`${base ? 'subruta' : 'raíz'}: el bloqueo resiste hash editado, atrás, índice, otro capítulo y recarga`, async ({ page }) => {
    await page.goto(ruta('referencias', 'copia', 'presentacion', base));
    await paso(page).fill('4');
    await page.goto(`./${base}`);
    await page.goto(`./${base}#/caso/referencias?modo=evaluacion&variante=copia`);
    await sigueBloqueada(page);
    for (const hash of ['#/caso/referencias?variante=alias&modo=presentacion', '#/caso/referencias', '#/caso/referencias?modo=evaluacion&v=03', '#/caso/referencias?modo=zzz']) {
      await page.evaluate((h) => (location.hash = h), hash);
      await sigueBloqueada(page);
      await expect(page.locator('[data-linea="L2"] code'), 'conserva la variante guardada').toHaveText('prueba = cupos.copy()');
      await expect(page).toHaveURL(/#\/caso\/referencias\?modo=evaluacion&v=02$/);
    }
    await expect(page.getByRole('status')).toContainText('predicción bloqueada');
    await page.goBack();
    await sigueBloqueada(page);
    await page.evaluate(() => (location.hash = '#/'));
    await page.goBack();
    await sigueBloqueada(page);
    await combo(page, 'Capítulo').selectOption({ label: 'Tipos de datos' });
    await expect(paso(page)).toHaveValue('0');
    await combo(page, 'Capítulo').selectOption({ label: 'Referencias y copias de listas' });
    await sigueBloqueada(page);
    await page.reload();
    await sigueBloqueada(page);
    await expect(page.locator('[data-linea="L2"] code')).toHaveText('prueba = cupos.copy()');
  });
}

test('cambiar de variante dentro de la evaluación crea otra predicción bloqueada', async ({ page }) => {
  await page.goto(ruta('indices', 'ultimo', 'evaluacion'));
  await page.getByRole('radiogroup', { name: 'Tu predicción' }).getByRole('radio').first().check();
  await combo(page, 'Variante').selectOption({ label: 'Versión 3' });
  await sigueBloqueada(page);
  await expect(page.locator('[data-linea="L2"] code')).toHaveText('i = 3');
  await expect(page.getByRole('radiogroup', { name: 'Tu predicción' }).getByRole('radio', { checked: true })).toHaveCount(0);
});

test('pestaña nueva con el enlace copiado y ventana abierta desde la bloqueada', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto(ruta('referencias', 'copia', 'evaluacion'));
  await boton(page, 'Copiar enlace').click();
  await expect(page.getByRole('status')).toContainText('Enlace copiado');
  const enlace = await page.evaluate(() => navigator.clipboard.readText());
  expect(enlace).toMatch(/#\/caso\/referencias\?modo=evaluacion&v=02$/);

  const nueva = await context.newPage();
  await nueva.goto(enlace);
  await sigueBloqueada(nueva);
  // S1: el destinatario recibe el mismo programa.
  await expect(combo(nueva, 'Variante').locator('option:checked')).toHaveText('Versión 2');
  await expect(nueva.locator('[data-linea="L2"] code')).toHaveText('prueba = cupos.copy()');

  const [hija] = await Promise.all([context.waitForEvent('page'), page.evaluate(() => void window.open(location.pathname + '#/caso/referencias?modo=presentacion'))]);
  await sigueBloqueada(hija);
});

test('revelar exige confirmación; después se comprueba paso a paso y se puede volver a bloquear', async ({ page }) => {
  await page.goto(ruta('referencias', 'copia', 'evaluacion'));
  const prediccion = region(page, 'Predicción');
  const correcta = prediccion.getByRole('radio', { name: /No, cupos seguirá en \[2, 1, 3\]: la escritura llega a/ });
  await correcta.check();
  await boton(page, 'Revelar respuesta').click();
  await expect(prediccion).not.toContainText('Respuesta:');
  await boton(page, 'Cancelar').click();
  await boton(page, 'Revelar respuesta').click();
  await page.keyboard.press('Escape');
  await expect(boton(page, 'Confirmar revelación')).toHaveCount(0);
  await expect(prediccion).not.toContainText('Respuesta:');
  await boton(page, 'Revelar respuesta').click();
  await boton(page, 'Confirmar revelación').click();
  await expect(prediccion).toContainText('Respuesta:');
  await expect(prediccion).toContainText('Justificación:');
  // S11: a la vista la elección; el resto, plegado.
  await expect(prediccion).toContainText('Elegiste:');
  await expect(prediccion.locator('details').filter({ hasText: 'Ver las demás alternativas' })).not.toHaveAttribute('open', '');
  await expect(paso(page)).toHaveValue('2');
  await page.reload();
  await expect(prediccion).toContainText('Respuesta:');
  await expect(prediccion).toContainText('Elegiste:');
  await page.getByRole('button', { name: 'Comprobar paso a paso' }).click();
  await ejecutar(page).click();
  await expect(region(page, 'Salida').locator('pre')).toHaveText('[2, 1, 3]');
  await boton(page, 'Nueva predicción').click();
  await sigueBloqueada(page);
  await expect(prediccion).not.toContainText('Respuesta:');
});

test('revelada: salir de la evaluación conserva el cursor', async ({ page }) => {
  await page.goto(ruta('tipos', 'texto', 'evaluacion'));
  await boton(page, 'Revelar respuesta').click();
  await boton(page, 'Confirmar revelación').click();
  await boton(page, 'Salir de la evaluación').click();
  await expect(modo(page, 'Presentación')).toBeChecked();
  await expect(paso(page)).toHaveValue('1');
  await expect(paso(page)).toHaveAttribute('max', '3');
  await expect(region(page, 'Predicción')).toHaveCount(0);
});
