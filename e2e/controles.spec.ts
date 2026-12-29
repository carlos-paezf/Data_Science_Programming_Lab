import type { Page } from '@playwright/test';
import { capitulos } from '../src/content';
import { abrir as abrirCaso, abrirDetalles, boton, cerrar, combo, copiarEnlace, cursor, ejecutar, expect, lineaActiva, modo, objetivo, panel, paso, ponerModo, region, revelar, ruta, test, velocidad } from './apoyo';

/** Adelanta el reloj en tramos hasta el siguiente paso; los tiempos exactos se comprueban en movimiento.spec.ts. */
async function siguiente(page: Page, tramo = 100) {
  const antes = await cursor(page);
  for (let t = 0; t < 200 && (await cursor(page)) === antes; t += 1) await page.clock.runFor(tramo);
  await expect(paso(page)).toHaveValue(String(antes + 1));
}

async function abrirConReloj(page: Page, url: string) {
  await page.clock.install({ time: 0 });
  await page.goto(url);
  await expect(paso(page)).toBeVisible();
  await page.clock.pauseAt(60_000);
}

test('reproducir sin detenerse en el antiguo punto, con su explicación, final y «Repetir»', async ({ page }) => {
  await abrirConReloj(page, ruta('referencias', 'alias'));
  await boton(page, 'Reproducir').click();
  await expect(boton(page, 'Pausar')).toBeVisible();
  await siguiente(page);
  await siguiente(page);
  // En el antiguo punto de predicción sigue reproduciendo y explica el paso; no pregunta.
  await expect(boton(page, 'Pausar')).toBeVisible();
  await expect(region(page, 'Explicación')).toContainText('Memoria:');
  await expect(region(page, 'Explicación')).toContainText(/Sigue\b.*línea 3/);
  await expect(region(page, 'Predicción')).toHaveCount(0);
  await expect(page.getByRole('radiogroup', { name: 'Tu predicción' })).toHaveCount(0);
  await siguiente(page);
  await siguiente(page);
  await expect(boton(page, 'Repetir')).toBeVisible();
  expect(await lineaActiva(page)).toEqual(['L4']);
  await boton(page, 'Repetir').click();
  await expect(paso(page)).toHaveValue('0');
  await expect(boton(page, 'Pausar')).toBeVisible();
});

for (const valor of ['0.5', '2'] as const) {
  test(`velocidad ${valor}: cambia el ritmo, no los valores`, async ({ page }) => {
    await abrirConReloj(page, ruta('indices', 'ultimo'));
    await velocidad(page, valor);
    await boton(page, 'Reproducir').click();
    // A 0,5× cada paso dura varios segundos: con tramos de 100 ms las órdenes agotaban el plazo. El tramo sigue
    // siendo menor que un paso, y `siguiente` falla si se salta alguno.
    for (let p = 1; p <= 4; p += 1) await siguiente(page, valor === '0.5' ? 500 : 100);
    await expect(region(page, 'Salida').locator('pre')).toHaveText('Duitama');
  });
}

test('cambiar variante o modo durante la reproducción la detiene y no quedan temporizadores', async ({ page }) => {
  await abrirConReloj(page, ruta('referencias', 'alias'));
  await boton(page, 'Reproducir').click();
  await siguiente(page);
  await combo(page, 'Variante').selectOption({ label: 'Copia con copy(), índice 1' });
  await expect(paso(page)).toHaveValue('0');
  await expect(boton(page, 'Reproducir')).toBeVisible();
  await expect(page.locator('[data-linea="L2"] code')).toHaveText('prueba = cupos.copy()');
  await page.clock.runFor(10_000);
  expect(await cursor(page)).toBe(0);
  await boton(page, 'Reproducir').click();
  await siguiente(page);
  await ponerModo(page, 'Estudiar');
  await expect(boton(page, 'Reproducir')).toBeVisible();
  await page.clock.runFor(10_000);
  // Sin intento guardado, la práctica empieza de cero (DSP-2.1 P5) y nada la mueve sola.
  expect(await cursor(page)).toBe(0);
  // Avanzar y el deslizador también detienen.
  await boton(page, 'Reproducir').click();
  await ejecutar(page).click();
  await expect(boton(page, 'Reproducir')).toBeVisible();
});

test('cambiar la velocidad entre reproducciones cambia el ritmo desde ese momento', async ({ page }) => {
  await abrirConReloj(page, ruta('indices', 'ultimo'));
  await boton(page, 'Reproducir').click();
  await siguiente(page);
  // Abrir «Opciones» pausa; el paso y el orden no cambian.
  await velocidad(page, '2');
  await expect(boton(page, 'Reproducir')).toBeVisible();
  await expect(paso(page)).toHaveValue('1');
  await boton(page, 'Reproducir').click();
  await siguiente(page);
  await expect(paso(page)).toHaveValue('2');
});

test('salir al índice durante la reproducción y abrir otro caso: empieza en 0, detenido y sin temporizadores', async ({ page }) => {
  await abrirConReloj(page, ruta('indices', 'ultimo'));
  await boton(page, 'Reproducir').click();
  await siguiente(page);
  await page.getByRole('link', { name: 'Volver al índice' }).click();
  await page.getByRole('link', { name: 'Referencias y copias de listas' }).click();
  await page.clock.runFor(1000);
  await expect(page.locator('[data-linea="L1"] code')).toHaveText('cupos = [2, 1, 3]');
  await expect(paso(page)).toHaveValue('0');
  await expect(boton(page, 'Reproducir')).toBeVisible();
  await page.clock.runFor(10_000);
  await expect(paso(page)).toHaveValue('0');
});

test('teclado: Espacio, flechas, R, F y Esc', async ({ page }) => {
  await abrirCaso(page, ruta('indices', 'ultimo'));
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await expect(paso(page)).toHaveValue('2');
  await page.keyboard.press('ArrowLeft');
  await expect(paso(page)).toHaveValue('1');
  await page.keyboard.press('r');
  await expect(paso(page)).toHaveValue('0');
  await page.keyboard.press('Space');
  await expect(boton(page, 'Pausar')).toBeVisible();
  await page.locator('h1').click();
  await page.keyboard.press('Space');
  await expect(boton(page, 'Reproducir')).toBeVisible();

  await page.keyboard.press('f');
  await expect.poll(() => page.evaluate(() => Boolean(document.fullscreenElement))).toBe(true);
  await page.keyboard.press('f');
  await expect.poll(() => page.evaluate(() => Boolean(document.fullscreenElement))).toBe(false);

  for (const nombre of ['Ayuda', 'Ayuda docente', 'Opciones']) {
    const abridor = boton(page, nombre);
    await abridor.focus();
    await page.keyboard.press('Enter');
    await expect(panel(page).locator(':focus'), `${nombre}: el foco entra`).toHaveCount(1);
    await page.keyboard.press('Escape');
    await expect(panel(page)).toHaveCount(0);
    await expect(abridor).toBeFocused();
  }
});

test('teclado: sin efecto en controles de formulario ni con modificadores; Espacio activa el botón una vez', async ({ page }) => {
  await abrirCaso(page, ruta('indices', 'ultimo'));
  await page.keyboard.press('ArrowRight');
  await combo(page, 'Variante').focus();
  // La «r» y la «f» no eligen ninguna variante: solo importa que no actúen como atajos.
  await page.keyboard.press('r');
  await page.keyboard.press('f');
  expect(await cursor(page)).toBe(1);
  await expect(boton(page, 'Reproducir')).toBeVisible();
  expect(await page.evaluate(() => Boolean(document.fullscreenElement))).toBe(false);
  // Los controles de «Opciones» tampoco disparan atajos.
  await boton(page, 'Opciones').click();
  for (const control of [combo(page, 'Velocidad'), combo(page, 'Tamaño de texto'), modo(page, 'Presentación'), modo(page, 'Estudiar')]) {
    await control.focus();
    await page.keyboard.press('r');
    await page.keyboard.press('f');
    await expect(page.locator('input[type="range"]')).toHaveValue('1');
    expect(await page.evaluate(() => Boolean(document.fullscreenElement))).toBe(false);
  }
  await cerrar(page);
  // En el deslizador las flechas son las nativas: un solo paso, no dos.
  await paso(page).focus();
  await page.keyboard.press('ArrowRight');
  await expect(paso(page)).toHaveValue('2');
  await page.keyboard.press('r');
  await expect(paso(page)).toHaveValue('2');
  await page.locator('h1').click();
  for (const atajo of ['Control+ArrowRight', 'Alt+ArrowRight', 'Meta+ArrowRight', 'Control+Space']) await page.keyboard.press(atajo);
  expect(await cursor(page)).toBe(2);
  await expect(boton(page, 'Reproducir')).toBeVisible();
  await ejecutar(page).focus();
  await page.keyboard.press('Space');
  await expect(paso(page)).toHaveValue('3');
  await expect(boton(page, 'Reproducir')).toBeVisible();
});

test('todos los controles se alcanzan con Tab y muestran foco visible', async ({ page }) => {
  await abrirCaso(page, ruta('referencias', 'alias', 'exploracion'));
  await page.keyboard.press('ArrowRight');
  const vistos = new Set<string>();
  const sinFoco: string[] = [];
  for (let i = 0; i < 40; i += 1) {
    await page.keyboard.press('Tab');
    const f = await page.evaluate(() => {
      const e = document.activeElement as HTMLElement;
      if (e === document.body) return null;
      const s = getComputedStyle(e);
      const nombre = e.getAttribute('aria-label') ?? (e.closest('label')?.querySelector('span')?.textContent || e.textContent || e.tagName).trim();
      return { nombre, visible: s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2 };
    });
    if (!f) continue;
    vistos.add(f.nombre);
    if (!f.visible) sinFoco.push(f.nombre);
  }
  expect(sinFoco).toEqual([]);
  expect([...vistos]).toEqual(
    expect.arrayContaining(['Volver al índice', 'Variante', 'Ayuda', 'Opciones', '¿Qué significa «cupos»?', 'Reiniciar', 'Retroceder', 'Ejecutar línea 2', 'Paso']),
  );
});

test('detalles a demanda en las tres vistas; la ayuda docente es la del capítulo', async ({ page }) => {
  await abrirCaso(page, ruta('referencias', 'alias', 'presentacion'));
  await paso(page).fill('3');
  await expect(region(page, 'Inspector')).toBeHidden();
  await abrirDetalles(page);
  await expect(region(page, 'Historial').getByRole('listitem')).toHaveCount(3);
  await expect(region(page, 'Antes y después')).toContainText('[2, 0, 3]');
  await expect(region(page, 'Antes y después')).toContainText('[2, 1, 3]');
  await expect(region(page, 'Inspector')).toBeVisible();
  await boton(page, 'Ayuda docente').click();
  for (const linea of capitulos.find((c) => c.id === 'referencias')!.ayudaDocente) await expect(panel(page)).toContainText(linea);
  await cerrar(page);
  await ponerModo(page, 'Estudiar');
  await expect(boton(page, 'Ayuda docente')).toHaveCount(0);
  // La práctica empieza de cero: se vuelve a la línea 3 por su compuerta.
  await paso(page).fill('2');
  await revelar(page);
  await ejecutar(page).click();
  await abrirDetalles(page);
  await expect(region(page, 'Historial').getByRole('listitem')).toHaveCount(3);
});

test('portapapeles y pantalla completa no disponibles: campo manual en el diálogo y aviso fuera de la pregunta', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.reject(new Error('no')) } });
    Element.prototype.requestFullscreen = () => Promise.reject(new Error('no'));
  });
  await abrirCaso(page, ruta('tipos', 'entero'));
  await copiarEnlace(page);
  await expect(panel(page).getByRole('textbox')).toHaveValue(/#\/caso\/tipos\?modo=presentacion&v=03$/);
  await cerrar(page);
  await page.evaluate(() => (document.activeElement as HTMLElement).blur());
  await page.keyboard.press('f');
  const aviso = page.getByText(/pantalla completa no está disponible/).filter({ visible: true }).first();
  await expect(aviso).toContainText('F11');
  const [a, p] = [(await aviso.boundingBox())!, (await objetivo(page).boundingBox())!];
  expect(a.y >= p.y + p.height || a.y + a.height <= p.y, 'el aviso no cae sobre el objetivo').toBe(true);
});
