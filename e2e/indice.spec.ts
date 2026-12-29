// Índice sin resolver, paso cero, cada control, respuesta errada y la cadena de «siguiente».
import type { Page } from '@playwright/test';
import { abrir, BASES, boton, cerrar, combo, copiarEnlace, ejecutar, elegir, expect, iniciar, modo, opciones, panel, paso, pregunta, principal, region, revelar, ruta, test, avanzar, esperarCodigo } from './apoyo';
import { capitulos } from '../src/content';
import { textoOpcion, varianteDe } from './contenido';
import { evaluacion, INDICES_EXPLICADOS, INVITACIONES, SIGUIENTE, SITUACIONES, TITULOS, variante, VARIANTES, VARIANTES_BANCO } from './contrato';

// Lo que la tarjeta de un caso concreto enseña y lo que no puede adelantar. Sus literales valen solo en ella.
const EN_SU_TARJETA: Record<string, { dice: string[]; calla: RegExp }> = {
  tipos: { dice: ['"7"', '= ?'], calla: /777|ValueError/ },
  indices: { dice: ['paradas[-1]'], calla: /[-−][23]\b|IndexError/ },
  referencias: { dice: ['prueba = cupos', 'prueba[1] = 0'], calla: /\[2, ?0, ?3\]|IndexError/ },
};

/** Ninguna tarjeta dice el resultado de su caso, salvo que ya sea un literal de su código, ni nombra un error. */
async function tarjetasSinResolver(page: Page, lista: readonly (typeof VARIANTES)[number][]) {
  for (const titulo of new Set(lista.map((v) => v.titulo))) {
    const suyas = lista.filter((v) => v.titulo === titulo);
    const id = suyas[0]!.capitulo;
    const tarjeta = page.locator('.tarjetas > li').filter({ has: page.getByRole('link', { name: titulo, exact: true }) });
    await expect(tarjeta).toHaveCount(1);
    // Los números de posición de las celdas no son texto del caso.
    const texto = await tarjeta.evaluate((e) => {
      const copia = e.cloneNode(true) as HTMLElement;
      copia.querySelectorAll('.previa-celdas span').forEach((x) => x.remove());
      document.body.append(copia);
      const visible = copia.innerText;
      copia.remove();
      return visible;
    });
    const propio = EN_SU_TARJETA[id];
    for (const trozo of propio?.dice ?? []) expect.soft(texto, `${id}: ${trozo}`).toContain(trozo);
    if (propio) expect.soft(texto, id).not.toMatch(propio.calla);
    expect.soft(texto, id).not.toMatch(/\b[A-Z][a-z]+Error\b/);
    for (const v of suyas) {
      for (const linea of v.salida) {
        if (!linea || v.codigo.join('\n').includes(linea)) continue;
        const suelto = new RegExp(`(?<![\\p{L}\\p{N}_.-])${linea.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}_]|\\.\\d)`, 'u');
        expect.soft(texto, `${v.nombre}: su tarjeta dice el resultado`).not.toMatch(suelto);
      }
    }
  }
}

for (const base of BASES) {
  test(`${base ? 'subruta' : 'raíz'}: el índice abre cada caso en un clic y no resuelve nada`, async ({ page }) => {
    await page.goto(`./${base}`);
    for (const [id, titulo] of Object.entries(TITULOS)) {
      await expect(page.getByRole('link', { name: titulo, exact: true })).toBeVisible();
      await expect(page.getByText(INVITACIONES[id as keyof typeof INVITACIONES])).toBeVisible();
    }
    await expect(page.getByText('Cada caso es independiente. Si empiezas con Python, prueba primero «Tipos de datos».')).toBeVisible();
    await tarjetasSinResolver(page, VARIANTES);
    const acerca = page.locator('details').filter({ hasText: 'Acerca del simulador' });
    await expect(acerca).not.toHaveAttribute('open', '');
    await acerca.locator('summary').click();
    await expect(acerca).toContainText(/no ejecuta Python/i);
    expect(await acerca.innerText()).not.toMatch(/\b11\b|once/i);
    for (const titulo of Object.values(TITULOS)) {
      await page.getByRole('link', { name: titulo, exact: true }).click();
      await expect(page.getByRole('heading', { level: 1, name: titulo, exact: true })).toBeVisible();
      await expect(paso(page)).toHaveValue('0');
      await expect(page, 'sin modo en la ruta, se entra en Presentación').toHaveURL(/modo=presentacion&v=\d\d$/);
      await expect(boton(page, 'Reproducir'), 'detenida').toBeVisible();
      await expect(opciones(page)).toHaveCount(0);
      await page.getByRole('link', { name: 'Volver al índice' }).click();
    }
  });
}

test('las tarjetas del banco tampoco resuelven nada', async ({ page }) => {
  await page.goto('./banco/');
  await tarjetasSinResolver(page, VARIANTES_BANCO);
});

for (const v of VARIANTES) {
  test(`paso cero: ${v.nombre}`, async ({ page }) => {
    await abrir(page, ruta(v.capitulo, v.variante, 'exploracion'));
    await expect(page.getByText(SITUACIONES[v.capitulo])).toBeVisible();
    await expect(page.getByText('Datos de entrada')).toBeVisible();
    await expect(pregunta(page)).toHaveText(v.consigna);
    await expect(region(page, 'Explicación')).toContainText('Qué vas a lograr');
    await expect(region(page, 'Explicación')).toContainText('Qué observar');
    await expect(region(page, 'Diagrama')).toContainText(/no (hay variables|existe ningún nombre)|vacía/i);
    await expect(region(page, 'Diagrama').locator('[data-nombre]')).toHaveCount(0);
    await expect(page.locator('[data-linea][aria-current]')).toHaveCount(0);
    await expect(principal(page)).toHaveText('Ejecutar línea 1');
    await ejecutar(page).click();
    await expect(page.locator('[data-linea="L1"]')).toHaveAttribute('aria-current', 'step');
    await expect(region(page, v.pausa === 1 ? 'Predicción' : 'Explicación')).toBeVisible();
  });
}

test('cada control visible hace algo', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await abrir(page, ruta('referencias', 'alias'));
  await expect(boton(page, 'Avanzar')).toHaveCount(0);
  await expect(boton(page, 'Ampliar')).toHaveCount(0);
  await expect(boton(page, 'Guía de repaso')).toHaveCount(0);
  await expect(combo(page, 'Capítulo')).toHaveCount(0);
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
  for (const nombre of ['Ayuda', 'Ayuda docente', 'Opciones']) {
    await boton(page, nombre).click();
    await expect(panel(page)).toBeVisible();
    await cerrar(page);
    await expect(boton(page, nombre)).toBeFocused();
  }
  await boton(page, 'Opciones').click();
  await expect(combo(page, 'Velocidad')).toBeVisible();
  await expect(modo(page, 'Presentación')).toBeChecked();
  await expect(page.getByRole('checkbox', { name: /predicción/i })).toHaveCount(0);
  await expect(panel(page)).toContainText('Acerca del simulador');
  await boton(page, 'Pantalla completa').click();
  await expect.poll(() => page.evaluate(() => Boolean(document.fullscreenElement))).toBe(true);
  await page.evaluate(() => document.exitFullscreen());
  if (await panel(page).count()) await cerrar(page);
  const letra = () => page.locator('[data-linea="L1"] code').evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
  const antes = await letra();
  await boton(page, 'Opciones').click();
  await combo(page, 'Tamaño de texto').selectOption('140');
  await cerrar(page);
  expect(await letra()).toBeGreaterThan(antes);
  await copiarEnlace(page);
  await expect(page.getByText('Enlace copiado').first()).toBeVisible();
  await modo(page, 'Estudiar').check();
  if (await panel(page).count()) await cerrar(page);
  await expect(page).toHaveURL(/modo=exploracion/);
  await combo(page, 'Variante').selectOption({ label: variante('referencias/copia').etiqueta });
  await expect(page.locator('[data-linea="L2"] code')).toHaveText('prueba = cupos.copy()');
  await iniciar(page);
  await page.getByRole('link', { name: 'Volver al índice' }).click();
  await expect(page.getByRole('link', { name: TITULOS.tipos, exact: true })).toBeVisible();
});

test('autoevaluación: sin ayuda docente; Opciones sin selector de modo', async ({ page }) => {
  await abrir(page, evaluacion('referencias', '02'));
  await expect(boton(page, 'Ayuda docente')).toHaveCount(0);
  await boton(page, 'Opciones').click();
  await expect(panel(page).getByRole('radio')).toHaveCount(0);
  await expect(panel(page).getByRole('checkbox')).toHaveCount(0);
});

/** Posición en el documento del primer elemento con el texto. */
const orden = async (page: Page, textos: (string | RegExp)[]) => {
  const ys = [];
  for (const t of textos) ys.push((await region(page, 'Predicción').getByText(t).first().boundingBox())!.y);
  return ys;
};

test('respuesta errada: elección, juicio, respuesta, qué observar y el resto plegado', async ({ page }) => {
  await abrir(page, ruta('referencias', 'copia', 'exploracion'));
  await ejecutar(page).click();
  await ejecutar(page).click();
  await elegir(page, textoOpcion('referencias', 'copia', false));
  await boton(page, 'Comprobar mi respuesta').click();
  const ys = await orden(page, [/^Elegiste:/, /No es correcta/, /Respuesta:/, /Qué observar:/, 'Ver más']);
  expect(ys).toEqual([...ys].sort((a, b) => a - b));
  const resto = region(page, 'Predicción').locator('details').filter({ hasText: 'Ver más' });
  await expect(resto).not.toHaveAttribute('open', '');
  await resto.locator('summary').click();
  await expect(resto).toContainText(/error frecuente/i);
  await expect(resto).toContainText(/regla/i);
  await expect(resto).toContainText(/ejemplo/i);
  await ejecutar(page).click();
  await expect(paso(page)).toHaveValue('3');
  await expect(region(page, 'Explicación')).toContainText('Qué ocurrió');
});

test('explicación sin responder: se dice, sin juicio', async ({ page }) => {
  await abrir(page, ruta('referencias', 'copia', 'exploracion'));
  await ejecutar(page).click();
  await ejecutar(page).click();
  await revelar(page);
  await expect(region(page, 'Predicción')).toContainText('Viste la explicación sin responder.');
  await expect(region(page, 'Predicción').getByText(/^Elegiste:/)).toHaveCount(0);
  await expect(region(page, 'Predicción')).toContainText('Respuesta:');
});

// C7: la cadena recorre todas las variantes del capítulo y termina en el índice.
for (const { id: capitulo, variantePredeterminada: primera } of capitulos) {
  for (const modoCaso of ['exploracion', 'presentacion'] as const) {
    test(`«siguiente» recorre ${capitulo} hasta «Elegir otro caso» (${modoCaso})`, async ({ page }) => {
      await abrir(page, ruta(capitulo, primera, modoCaso));
      let v: string = primera;
      const vistas = [v];
      for (;;) {
        const datos = variante(`${capitulo}/${v}`);
        if (modoCaso === 'exploracion') {
          for (let i = 0; i < datos.pausa; i += 1) await ejecutar(page).click();
          await revelar(page);
          while (await avanzar(page).count()) await avanzar(page).click();
          await expect(paso(page)).toHaveValue(String(datos.pasos));
        } else {
          // Sin compuerta, el deslizador llega hasta el último paso de la variante (DSP-2.1 P10).
          await paso(page).fill(String(datos.pasos));
          await expect(region(page, 'Explicación')).toContainText('Idea clave');
        }
        if (await boton(page, 'Ver la idea clave').count()) await boton(page, 'Ver la idea clave').click();
        const siguiente = SIGUIENTE[`${capitulo}/${v}`];
        if (!siguiente) break;
        await expect(principal(page)).toHaveText(siguiente[1]);
        // E1: la acción que cambia de ejercicio tiene que llevar 700 ms en pantalla.
        await page.waitForTimeout(750);
        await principal(page).click();
        v = siguiente[0];
        vistas.push(v);
        const nueva = variante(`${capitulo}/${v}`);
        await expect(page).toHaveURL(new RegExp(`modo=${modoCaso}&v=${nueva.version}$`));
        await esperarCodigo(page, nueva.codigo);
        await expect(paso(page)).toHaveValue('0');
        // El foco va a la pregunta; en Presentación, al propósito que ocupa su sitio.
        if (modoCaso === 'exploracion') await expect(pregunta(page)).toBeFocused();
        else await expect(page.locator(':focus')).toHaveText(varianteDe(capitulo, v).proposito);
        await expect(opciones(page)).toHaveCount(0);
      }
      expect(vistas.sort()).toEqual(VARIANTES.filter((x) => x.capitulo === capitulo).map((x) => x.variante).sort());
      await expect(principal(page)).toHaveText('Elegir otro caso');
      await page.waitForTimeout(750);
      await principal(page).click();
      await expect(page.getByRole('link', { name: TITULOS.tipos, exact: true })).toBeVisible();
    });
  }
}

test('índices: la nota explica el índice y el rango queda a demanda', async ({ page }) => {
  for (const [v, texto] of Object.entries(INDICES_EXPLICADOS)) {
    await page.goto('about:blank');
    await abrir(page, ruta('indices', v));
    await paso(page).fill('2');
    await expect(region(page, 'Diagrama').getByText(texto), 'no antes de L3').toHaveCount(0);
    await paso(page).fill('3');
    await expect(region(page, 'Diagrama').getByText(texto)).toBeVisible();
    const rango = region(page, 'Diagrama').locator('details').filter({ hasText: 'Ver la comprobación del rango' });
    await expect(rango).not.toHaveAttribute('open', '');
    await rango.locator('summary').click();
    await expect(rango).toContainText(v === 'vacia' ? 'Una lista vacía no tiene índices válidos.' : 'Los índices válidos van de');
  }
});

// Antes R3b-1 (selector de capítulo, retirado por T8): con teclado se llega al tercer caso desde el índice y se vuelve.
test('con teclado se abre el tercer caso, se vuelve y se abre el segundo con foco visible', async ({ page }) => {
  await page.goto('./');
  for (const titulo of [TITULOS.referencias, TITULOS.indices]) {
    const enlace = page.getByRole('link', { name: titulo, exact: true });
    for (let i = 0; i < 12 && !(await enlace.evaluate((e) => e === document.activeElement)); i += 1) await page.keyboard.press('Tab');
    await expect(enlace).toBeFocused();
    expect(await enlace.evaluate((e) => parseFloat(getComputedStyle(e).outlineWidth))).toBeGreaterThanOrEqual(2);
    await page.keyboard.press('Enter');
    await expect(page.getByRole('heading', { level: 1, name: titulo, exact: true })).toBeVisible();
    const volver = page.getByRole('link', { name: 'Volver al índice' });
    await volver.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('link', { name: titulo, exact: true })).toBeVisible();
  }
});
