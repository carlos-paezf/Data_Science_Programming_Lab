import type { Page } from '@playwright/test';
import { capitulos } from '../src/content';
import { abrir as abrirCaso, boton, cerrar, combo, cursor, expect, lineaActiva, modo, panel, paso, region, ruta, test, ejecutar, sinPausa, velocidad } from './apoyo';

/** Adelanta el reloj en tramos hasta el siguiente paso; los tiempos exactos se comprueban en movimiento.spec.ts. */
async function siguiente(page: Page) {
  const antes = await cursor(page);
  for (let t = 0; t < 200 && (await cursor(page)) === antes; t += 1) await page.clock.runFor(100);
  await expect(paso(page)).toHaveValue(String(antes + 1));
}

async function abrirConReloj(page: Page, url: string) {
  await page.clock.install({ time: 0 });
  await page.goto(url);
  await expect(paso(page)).toBeVisible();
  await page.clock.pauseAt(60_000);
}

test('reproducir, pausa en la predicción, continuar, final y «Repetir»', async ({ page }) => {
  await abrirConReloj(page, ruta('referencias', 'alias'));
  await boton(page, 'Reproducir').click();
  await expect(boton(page, 'Pausar')).toBeVisible();
  await siguiente(page);
  await siguiente(page);
  await expect(boton(page, 'Reproducir')).toBeVisible();
  const explicacion = region(page, 'Explicación');
  await expect(explicacion).toContainText('Predicción');
  await expect(explicacion).toContainText('¿cambiará cupos?');
  await expect(page.getByRole('radiogroup', { name: 'Tu predicción' })).toHaveCount(0);
  await page.clock.runFor(20_000);
  expect(await cursor(page), 'no avanza solo tras la pausa').toBe(2);
  await boton(page, 'Reproducir').click();
  await siguiente(page);
  await siguiente(page);
  await expect(boton(page, 'Repetir')).toBeVisible();
  expect(await lineaActiva(page)).toEqual(['L4']);
  await boton(page, 'Repetir').click();
  await expect(paso(page)).toHaveValue('0');
  await expect(boton(page, 'Pausar')).toBeVisible();
});

for (const valor of ['0.5', '2'] as const) {
  test(`velocidad ${valor} sin pausa: cambia el ritmo, no los valores`, async ({ page }) => {
    await abrirConReloj(page, ruta('indices', 'ultimo'));
    await sinPausa(page);
    await velocidad(page, valor);
    await boton(page, 'Reproducir').click();
    for (let p = 1; p <= 4; p += 1) await siguiente(page);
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
  await modo(page, 'Exploración').check();
  await expect(boton(page, 'Reproducir')).toBeVisible();
  await page.clock.runFor(10_000);
  expect(await cursor(page)).toBe(1);
  // Avanzar y el deslizador también detienen.
  await boton(page, 'Reproducir').click();
  await ejecutar(page).click();
  await expect(boton(page, 'Reproducir')).toBeVisible();
});

test('cambiar la velocidad entre reproducciones cambia el ritmo desde ese momento', async ({ page }) => {
  await abrirConReloj(page, ruta('indices', 'ultimo'));
  await sinPausa(page);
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

test('cambiar de capítulo durante la reproducción: empieza en 0, detenido y sin temporizadores', async ({ page }) => {
  await abrirConReloj(page, ruta('indices', 'ultimo'));
  await boton(page, 'Reproducir').click();
  await siguiente(page);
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

  const abrir = boton(page, 'Guía de repaso');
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
  for (const control of [combo(page, 'Variante'), combo(page, 'Tamaño de texto'), modo(page, 'Presentación')]) {
    await control.focus();
    await page.keyboard.press('r');
    await page.keyboard.press('f');
    expect(await cursor(page)).toBe(1);
    await expect(boton(page, 'Reproducir')).toBeVisible();
  }
  // En «Capítulo» la «r» elegiría «Referencias…» de forma nativa: se prueba con la «f», que no empieza ningún título.
  await combo(page, 'Capítulo').focus();
  await page.keyboard.press('f');
  expect(await cursor(page)).toBe(1);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Índices de una lista');
  expect(await page.evaluate(() => Boolean(document.fullscreenElement))).toBe(false);
  // Los controles de «Opciones» tampoco disparan atajos.
  await boton(page, 'Opciones').click();
  for (const control of [combo(page, 'Velocidad'), page.getByRole('checkbox', { name: 'Pausar en la predicción' })]) {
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
    expect.arrayContaining(['Volver al índice', 'Capítulo', 'Variante', 'Iniciar evaluación', 'Guía de repaso', 'Ayuda docente', 'Tamaño de texto', 'Copiar enlace', 'Opciones', 'Reiniciar', 'Retroceder', 'Ejecutar línea 2', 'Paso']),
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
  await boton(page, 'Guía de repaso').click();
  await expect(region(page, 'Inspector')).toBeVisible();
  // El panel es modal: se cierra antes de abrir el siguiente.
  await page.keyboard.press('Escape');
  await expect(region(page, 'Inspector')).toHaveCount(0);
  await boton(page, 'Ayuda docente').click();
  // La ayuda es la del capítulo abierto; su texto cambió en 1.1.
  for (const linea of capitulos.find((c) => c.id === 'referencias')!.ayudaDocente) await expect(panel(page)).toContainText(linea);
});

test('portapapeles y pantalla completa no disponibles: aviso y enlace seleccionable', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.reject(new Error('no')) } });
    Element.prototype.requestFullscreen = () => Promise.reject(new Error('no'));
  });
  await page.goto(ruta('tipos', 'entero'));
  await boton(page, 'Copiar enlace').click();
  await expect(page.getByRole('textbox')).toHaveValue(/#\/caso\/tipos\?modo=presentacion&v=03$/);
  await page.evaluate(() => (document.activeElement as HTMLElement).blur());
  await page.keyboard.press('f');
  await expect(page.getByText(/pantalla completa no está disponible/).first()).toBeVisible();
});
