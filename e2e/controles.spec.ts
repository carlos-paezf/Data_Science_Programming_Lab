import type { Page } from '@playwright/test';
import { abrir as abrirCaso, boton, combo, cursor, expect, lineaActiva, modo, panel, paso, region, ruta, test } from './apoyo';

async function abrirConReloj(page: Page, url: string) {
  await page.clock.install({ time: 0 });
  await page.goto(url);
  await expect(paso(page)).toBeVisible();
  await page.clock.pauseAt(60_000);
}

test('reproducir, pausa en la predicción, continuar, final y «Repetir»', async ({ page }) => {
  await abrirConReloj(page, ruta('referencias', 'alias'));
  await expect(page.getByRole('checkbox', { name: 'Pausar en la predicción' })).toBeChecked();
  await boton(page, 'Reproducir').click();
  await expect(boton(page, 'Pausar')).toBeVisible();
  await page.clock.runFor(1700);
  expect(await cursor(page)).toBe(0);
  await page.clock.runFor(200);
  await expect(paso(page)).toHaveValue('1');
  await page.clock.runFor(1800);
  await expect(paso(page)).toHaveValue('2');
  await expect(boton(page, 'Reproducir')).toBeVisible();
  const explicacion = region(page, 'Explicación');
  await expect(explicacion).toContainText('Predicción');
  await expect(explicacion).toContainText('¿Qué hará L4?');
  await expect(page.getByRole('radiogroup', { name: 'Tu predicción' })).toHaveCount(0);
  await page.clock.runFor(6000);
  expect(await cursor(page), 'no avanza solo tras la pausa').toBe(2);
  await boton(page, 'Reproducir').click();
  await page.clock.runFor(1850);
  await expect(paso(page)).toHaveValue('3');
  await page.clock.runFor(1850);
  await expect(paso(page)).toHaveValue('4');
  await expect(boton(page, 'Repetir')).toBeVisible();
  expect(await lineaActiva(page)).toEqual(['L4']);
  await boton(page, 'Repetir').click();
  await expect(paso(page)).toHaveValue('0');
  await expect(boton(page, 'Pausar')).toBeVisible();
});

for (const [valor, ms] of [['0.5', 3600], ['2', 900]] as const) {
  test(`velocidad ${valor} sin pausa: cambia el ritmo, no los valores`, async ({ page }) => {
    await abrirConReloj(page, ruta('indices', 'ultimo'));
    await page.getByRole('checkbox', { name: 'Pausar en la predicción' }).uncheck();
    await combo(page, 'Velocidad').selectOption(valor);
    await boton(page, 'Reproducir').click();
    await page.clock.runFor(ms - 100);
    expect(await cursor(page)).toBe(0);
    await page.clock.runFor(200);
    await expect(paso(page)).toHaveValue('1');
    for (let p = 2; p <= 4; p += 1) {
      await page.clock.runFor(ms);
      await expect(paso(page)).toHaveValue(String(p));
    }
    await expect(region(page, 'Salida').locator('pre')).toHaveText('Duitama');
  });
}

test('cambiar variante o modo durante la reproducción la detiene y no quedan temporizadores', async ({ page }) => {
  await abrirConReloj(page, ruta('referencias', 'alias'));
  await boton(page, 'Reproducir').click();
  await page.clock.runFor(1850);
  await combo(page, 'Variante').selectOption({ label: 'Copia con copy()' });
  await expect(paso(page)).toHaveValue('0');
  await expect(boton(page, 'Reproducir')).toBeVisible();
  await expect(page.locator('[data-linea="L2"] code')).toHaveText('prueba = cupos.copy()');
  await page.clock.runFor(10_000);
  expect(await cursor(page)).toBe(0);
  await boton(page, 'Reproducir').click();
  await page.clock.runFor(1850);
  await modo(page, 'Exploración').check();
  await expect(boton(page, 'Reproducir')).toBeVisible();
  await page.clock.runFor(10_000);
  expect(await cursor(page)).toBe(1);
  // Avanzar y el deslizador también detienen.
  await boton(page, 'Reproducir').click();
  await boton(page, 'Avanzar').click();
  await expect(boton(page, 'Reproducir')).toBeVisible();
});

test('cambiar la velocidad durante la reproducción cambia el ritmo desde ese momento', async ({ page }) => {
  await abrirConReloj(page, ruta('indices', 'ultimo'));
  await boton(page, 'Reproducir').click();
  await page.clock.runFor(1850);
  await expect(paso(page)).toHaveValue('1');
  await combo(page, 'Velocidad').selectOption('2');
  await expect(boton(page, 'Pausar'), 'sigue reproduciendo').toBeVisible();
  await page.clock.runFor(950);
  await expect(paso(page)).toHaveValue('2');
  await boton(page, 'Reproducir').click();
  await combo(page, 'Velocidad').selectOption('0.5');
  await page.clock.runFor(3500);
  await expect(paso(page)).toHaveValue('2');
  await page.clock.runFor(200);
  await expect(paso(page)).toHaveValue('3');
});

test('cambiar de capítulo durante la reproducción: empieza en 0, detenido y sin temporizadores', async ({ page }) => {
  await abrirConReloj(page, ruta('indices', 'ultimo'));
  await boton(page, 'Reproducir').click();
  await page.clock.runFor(1850);
  await combo(page, 'Capítulo').selectOption({ label: 'Referencias y copias de listas' });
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

  const abrir = boton(page, 'Glosario');
  await abrir.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: 'Cerrar panel' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Cerrar panel' })).toHaveCount(0);
  await expect(abrir).toBeFocused();
});

test('teclado: sin efecto en controles de formulario ni con modificadores; Espacio activa el botón una vez', async ({ page }) => {
  await abrirCaso(page, ruta('indices', 'ultimo'));
  await page.keyboard.press('ArrowRight');
  for (const control of [combo(page, 'Variante'), combo(page, 'Velocidad'), combo(page, 'Tamaño de texto'), modo(page, 'Presentación'), page.getByRole('checkbox', { name: 'Pausar en la predicción' })]) {
    await control.focus();
    await page.keyboard.press('r');
    await page.keyboard.press('f');
    expect(await cursor(page)).toBe(1);
    await expect(boton(page, 'Reproducir')).toBeVisible();
  }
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
  await boton(page, 'Avanzar').focus();
  await page.keyboard.press('Space');
  await expect(paso(page)).toHaveValue('3');
  await expect(boton(page, 'Reproducir')).toBeVisible();
});

test('todos los controles se alcanzan con Tab y muestran foco visible', async ({ page }) => {
  await abrirCaso(page, ruta('referencias', 'alias', 'exploracion'));
  await page.keyboard.press('ArrowRight');
  const vistos = new Set<string>();
  const sinFoco: string[] = [];
  for (let i = 0; i < 30; i += 1) {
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
    expect.arrayContaining(['Volver al índice', 'Capítulo', 'Variante', 'Ampliar', 'Ayuda docente', 'Glosario', 'Tamaño de texto', 'Copiar enlace', 'Pantalla completa', 'Reiniciar', 'Retroceder', 'Avanzar', 'Paso', 'Velocidad', 'Pausar en la predicción']),
  );
});

test('paneles: Exploración muestra historial hasta el cursor; Presentación los abre bajo demanda', async ({ page }) => {
  await page.goto(ruta('referencias', 'alias', 'exploracion'));
  await paso(page).fill('3');
  await expect(region(page, 'Historial').getByRole('listitem')).toHaveCount(3);
  await expect(region(page, 'Antes y después')).toContainText('[2, 0, 3]');
  await expect(region(page, 'Antes y después')).toContainText('[2, 1, 3]');
  await modo(page, 'Presentación').check();
  await expect(region(page, 'Inspector')).toHaveCount(0);
  await boton(page, 'Ampliar').click();
  await expect(region(page, 'Inspector')).toBeVisible();
  // El panel es modal: se cierra antes de abrir el siguiente.
  await page.keyboard.press('Escape');
  await expect(region(page, 'Inspector')).toHaveCount(0);
  await boton(page, 'Ayuda docente').click();
  await expect(panel(page)).toContainText('corregir la lista oficial');
});

test('portapapeles y pantalla completa no disponibles: aviso y enlace seleccionable', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.reject(new Error('no')) } });
    Element.prototype.requestFullscreen = () => Promise.reject(new Error('no'));
  });
  await page.goto(ruta('tipos', 'entero'));
  await boton(page, 'Copiar enlace').click();
  await expect(page.getByRole('textbox')).toHaveValue(/#\/caso\/tipos\?variante=entero&modo=presentacion$/);
  await boton(page, 'Pantalla completa').click();
  await expect(page.getByRole('status')).toContainText('pantalla completa no está disponible');
});
