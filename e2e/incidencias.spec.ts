// Las cinco incidencias de DSP-1.2, con la barra de desplazamiento visible. Las pruebas marcadas @base miden solo
// geometría y nombres comunes a d37c372 y a DSP-1.2: deben fallar en la compilación anterior y pasar en la nueva.
// Este archivo no importa nada de src/: se puede ejecutar contra cualquier compilación.
import type { Locator, Page } from '@playwright/test';
import { abrir, boton, casos, cursor, ejecutar, expect, opciones, paso, principal, region, reposar, ruta, test, rotuloAvance } from './apoyo';

test.use({ launchOptions: { ignoreDefaultArgs: ['--hide-scrollbars'] } });

/** Borde superior de la barra fija (o el alto de la ventana si la barra no está fija). */
const bordeDeBarra = (page: Page) =>
  boton(page, 'Retroceder').evaluate((b) => {
    for (let e: Element | null = b; e; e = e.parentElement) {
      if (/^(fixed|sticky)$/.test(getComputedStyle(e).position)) return Math.min(innerHeight, e.getBoundingClientRect().top);
    }
    return Math.min(innerHeight, b.getBoundingClientRect().top);
  });

/** Qué puntos del elemento (centro y cuatro extremos) caen fuera de la ventana o tienen otra cosa encima. */
const tapados = (l: Locator) =>
  l.evaluate((e) => {
    const r = e.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    const puntos = { centro: [cx, cy], izquierda: [r.left + 3, cy], derecha: [r.right - 3, cy], arriba: [cx, r.top + 3], abajo: [cx, r.bottom - 3] };
    return Object.entries(puntos).flatMap(([nombre, [x, y]]) => {
      const t = document.elementFromPoint(x!, y!);
      return t && (t === e || e.contains(t)) ? [] : [nombre];
    });
  });

/** Sirve en las dos versiones: el control está en la cabecera, en el menú móvil o dentro de «Opciones». */
async function tamanoTexto(page: Page, valor: string) {
  const control = page.getByRole('combobox', { name: 'Tamaño de texto' });
  const menu = boton(page, 'Variante, modo y ayuda');
  if (await control.isVisible()) return control.selectOption(valor);
  if (await menu.isVisible()) {
    await menu.click();
    if (await control.isVisible()) {
      await control.selectOption(valor);
      return menu.click();
    }
  }
  await boton(page, 'Opciones').click();
  await control.selectOption(valor);
  await page.keyboard.press('Escape');
}

const flechas = async (page: Page, n: number) => {
  for (let i = 0; i < n; i += 1) await page.keyboard.press('ArrowRight');
  await reposar(page);
};

// Presentación no tiene pregunta: lo que tiene que quedar entero sin desplazar es el comienzo de la explicación del paso.
for (const [nombre, modoCaso, que, etiquetas] of [
  ['Estudiar', 'exploracion', 'la pregunta de la pausa', ['@base', '@critico']],
  ['Presentación', 'presentacion', 'el título de la explicación', ['@critico']],
] as const) {
  for (const forzada of [false, true]) test(`(a) 1024×768, ${nombre}${forzada ? ', con barra de desplazamiento' : ''}: ${que} queda entera sobre la barra sin desplazar`, { tag: [...etiquetas] }, async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 768 });
    await abrir(page, ruta('referencias', 'alias', modoCaso));
    // La página puede caber sin desplazar: la barra visible se fuerza por CSSOM (la CSP lo permite).
    if (forzada) await page.evaluate(() => (document.documentElement.style.overflowY = 'scroll'));
    if (forzada) expect(await page.evaluate(() => innerWidth - document.documentElement.clientWidth), 'la barra de desplazamiento ocupa sitio').toBeGreaterThan(0);
    await flechas(page, 2);
    expect(await cursor(page)).toBe(2);
    const texto = (modoCaso === 'presentacion'
      ? region(page, 'Explicación').getByRole('heading', { name: 'Qué ocurrió' })
      : page.getByText(/¿cambiará cupos\?/)).filter({ visible: true }).first();
    const caja = (await texto.boundingBox())!;
    const barra = await bordeDeBarra(page);
    expect(await page.evaluate(() => scrollY), 'no se desplazó sola').toBe(0);
    expect.soft(caja.y, 'borde superior').toBeGreaterThanOrEqual(0);
    expect.soft(caja.y + caja.height, `borde inferior (barra en ${barra})`).toBeLessThanOrEqual(barra + 0.5);
    expect(await tapados(texto)).toEqual([]);
  });
}

test('(b) 390×844, L3: «Comparar con copy()» se ve entero y es pulsable en centro y extremos', { tag: ['@base', '@critico'] }, async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await abrir(page, ruta('referencias', 'alias'));
  await flechas(page, 3);
  expect(await cursor(page)).toBe(3);
  const comparar = boton(page, 'Comparar con copy()');
  await expect(comparar).toBeVisible();
  // Sin clics ni scrollIntoView: es lo que la persona tiene delante.
  expect(await tapados(comparar)).toEqual([]);
});

test('(b) 390×844, L3 en Estudiar tras ver la explicación: la comparación es pulsable', { tag: '@critico' }, async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await abrir(page, ruta('referencias', 'alias', 'exploracion'));
  await flechas(page, 2);
  await boton(page, 'Ver explicación').click();
  await ejecutar(page).click();
  await expect(paso(page)).toHaveValue('3');
  await reposar(page);
  await page.evaluate(() => scrollTo(0, 0));
  await expect(boton(page, 'Comparar con copy()')).toBeVisible();
  expect(await tapados(boton(page, 'Comparar con copy()'))).toEqual([]);
});

for (const [ancho, alto] of [[390, 844], [320, 640]] as const) {
  test(`(b) ${ancho}×${alto}: la salida final de índices es alcanzable`, { tag: ['@base', '@critico'] }, async ({ page }) => {
    await page.setViewportSize({ width: ancho, height: alto });
    await abrir(page, ruta('indices', 'ultimo'));
    await flechas(page, 4);
    expect(await cursor(page)).toBe(4);
    const salida = page.locator('[aria-label="Salida"] pre');
    await expect(salida).toHaveText('Duitama');
    // Se desplaza la ventana como lo haría la persona; nada fijo puede quedar encima.
    await salida.evaluate((e) => e.scrollIntoView({ block: 'center' }));
    const caja = (await salida.boundingBox())!;
    expect(caja.y + caja.height).toBeLessThanOrEqual((await bordeDeBarra(page)) + 0.5);
    expect(await tapados(salida)).toEqual([]);
  });
}

const cruces = (page: Page) =>
  page.locator('dialog:modal').evaluate((d) => {
    const b = [...d.querySelectorAll('button')].filter((e) => e.checkVisibility({ visibilityProperty: true }));
    const r = b.map((e) => e.getBoundingClientRect());
    const malos: string[] = [];
    for (let i = 0; i < b.length; i += 1)
      for (let j = i + 1; j < b.length; j += 1) {
        const x = Math.min(r[i]!.right, r[j]!.right) - Math.max(r[i]!.left, r[j]!.left);
        const y = Math.min(r[i]!.bottom, r[j]!.bottom) - Math.max(r[i]!.top, r[j]!.top);
        if (x > 0.5 && y > 0.5) malos.push(`«${b[i]!.textContent}» con «${b[j]!.textContent}»: ${x.toFixed(0)}×${y.toFixed(0)} px`);
      }
    return { botones: b.length, malos };
  });

for (const alto of [940, 1024]) {
  for (const ancho of [320, 360, 390, 600, 699, 700, 768, 820, 1024, 1099, 1100, 1280]) {
    test(`(c) comparación en L3 al 140 % a ${ancho}×${alto}: ningún par de botones se cruza`, { tag: '@base' }, async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: alto });
      await abrir(page, ruta('referencias', 'alias'));
      await tamanoTexto(page, '140');
      await flechas(page, 3);
      await boton(page, 'Comparar con copy()').click();
      await reposar(page);
      const c = await cruces(page);
      expect(c.botones).toBeGreaterThanOrEqual(3);
      expect.soft(c.malos, 'L3').toEqual([]);
      // Al final cambia qué botón está disponible.
      await flechas(page, 1);
      expect.soft((await cruces(page)).malos, 'L4').toEqual([]);
    });
  }
}

test('(d) índice a 320×640: asoma la segunda tarjeta', { tag: ['@base', '@critico'] }, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('./');
  const segunda = page.getByRole('listitem').filter({ has: page.getByRole('link', { name: 'Índices de una lista', exact: true }) });
  await expect(segunda).toBeVisible();
  expect(await page.evaluate(() => scrollY)).toBe(0);
  // «Asomar» es que se vea al menos una franja de la tarjeta, no un píxel de borde.
  expect((await segunda.boundingBox())!.y).toBeLessThanOrEqual(640 - 16);
});

/** Exactamente una acción principal a la vista, habilitada. */
async function unaPrincipal(page: Page, fase: string) {
  await reposar(page);
  await expect.soft(principal(page), fase).toHaveCount(1);
  await expect.soft(principal(page).first(), fase).toBeEnabled();
  await expect.soft(principal(page).first(), fase).not.toHaveAttribute('aria-disabled', 'true');
  await expect.soft(principal(page).first(), fase).toBeInViewport({ ratio: 1 });
}

// Misma secuencia en ambas versiones: en d37c372 la respuesta vista deja dos principales y el final, un botón inactivo.
for (const v of ['tipos&v=01', 'indices&v=03', 'referencias&v=03']) {
  const [capitulo, version] = v.split('&v=') as [string, string];
  test(`(e) 1280×720, autoevaluación respondida y final: una sola principal (${capitulo} v=${version})`, { tag: '@base' }, async ({ page }) => {
    await abrir(page, `./#/caso/${capitulo}?modo=evaluacion&v=${version}`);
    if (await boton(page, 'Ver explicación').count()) await boton(page, 'Ver explicación').click();
    else {
      await boton(page, 'Revelar respuesta').click();
      await boton(page, 'Confirmar revelación').click();
    }
    await unaPrincipal(page, 'respuesta vista');
    await flechas(page, 4);
    await unaPrincipal(page, 'cierre');
  });
}

// Cada fase de las 31 variantes, activando la propia principal: visible, única, habilitada y con efecto.
for (const caso of casos) {
  test(`(e) 1280×720: en cada fase hay una sola principal y hace algo (${caso.nombre})`, { tag: '@critico' }, async ({ page }) => {
    await abrir(page, ruta(caso.capitulo, caso.variante, 'exploracion'));
    const activar = () => principal(page).click();
    for (let p = 1; p <= caso.pausa; p += 1) {
      await unaPrincipal(page, `antes del paso ${p}`);
      await expect(principal(page)).toHaveText(rotuloAvance(caso, p));
      await activar();
      await expect(paso(page)).toHaveValue(String(p));
    }
    await unaPrincipal(page, 'pregunta sin elegir');
    await expect(principal(page)).toHaveText(/^(Comprobar mi respuesta|Ir a las opciones)$/);
    const rotulo = await principal(page).innerText();
    await activar();
    if (rotulo === 'Comprobar mi respuesta') await expect(page.getByText('Elige una opción para comprobarla.')).toBeVisible();
    await expect(opciones(page).locator(':focus, :scope:focus')).toHaveCount(1);
    await expect(paso(page)).toHaveValue(String(caso.pausa));
    await opciones(page).getByRole('radio').first().check();
    await unaPrincipal(page, 'pregunta con elección');
    await expect(principal(page)).toHaveText('Comprobar mi respuesta');
    await activar();
    await expect(boton(page, 'Volver a intentar')).toBeVisible();
    for (let p = caso.pausa + 1; p <= caso.pasos; p += 1) {
      await unaPrincipal(page, `antes del paso ${p}`);
      await expect(principal(page)).toHaveText(rotuloAvance(caso, p));
      await activar();
      await expect(paso(page)).toHaveValue(String(p));
    }
    await unaPrincipal(page, 'cierre');
    await expect(principal(page)).not.toHaveText(/Programa (terminado|detenido)/);
    if ((await principal(page).innerText()) === 'Ver la idea clave') {
      await activar();
      await expect(page.getByText('Idea clave').first()).toBeInViewport();
      await unaPrincipal(page, 'cierre tras ver la idea');
    }
    // E1: la acción que cambia de ejercicio tiene que llevar 700 ms en pantalla.
    await page.waitForTimeout(750);
    const url = page.url();
    await activar();
    await expect.poll(() => page.url(), { message: 'la principal del cierre lleva a otra parte' }).not.toBe(url);
  });
}
