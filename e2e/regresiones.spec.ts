// Una regresión por hallazgo de docs/hallazgos.md.
import type { Page } from '@playwright/test';
import { capitulos } from '../src/content';
import { abrir, boton, casos, combo, cursor, ERRORES_DEL_ABORTO, expect, panel, paso, region, ruta, test } from './apoyo';

const revelada = (page: Page) => region(page, 'Predicción').getByText('Justificación:');
const enfocado = (page: Page) =>
  page.evaluate(() => {
    const e = document.activeElement as HTMLElement;
    return {
      cuerpo: e === document.body,
      texto: (e.getAttribute('aria-label') ?? e.textContent ?? '').trim(),
      enPrediccion: Boolean(e.closest('[aria-label="Predicción"]')),
    };
  });

// R2-2: revelar exige un segundo gesto, no el mismo tecleo sobre el mismo sitio.
for (const [nombre, gesto] of [
  ['Enter mantenido', async (page: Page) => { await page.keyboard.down('Enter'); await page.keyboard.down('Enter'); await page.keyboard.down('Enter'); await page.keyboard.up('Enter'); }],
  ['doble Enter', async (page: Page) => { await page.keyboard.press('Enter'); await page.keyboard.press('Enter'); }],
  ['doble Espacio', async (page: Page) => { await page.keyboard.press('Space'); await page.keyboard.press('Space'); }],
] as const) {
  test(`R2-2 ${nombre} sobre «Revelar respuesta» no revela`, async ({ page }) => {
    await abrir(page, ruta('tipos', 'texto', 'evaluacion'));
    await boton(page, 'Revelar respuesta').focus();
    await gesto(page);
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(r)));
    await expect(revelada(page)).toHaveCount(0);
    await expect(paso(page)).toHaveAttribute('max', '1');
  });
}

test('R2-4 foco tras cancelar, confirmar y nueva predicción', async ({ page }) => {
  await abrir(page, ruta('tipos', 'texto', 'evaluacion'));
  await boton(page, 'Revelar respuesta').focus();
  await page.keyboard.press('Enter');
  await boton(page, 'Cancelar').focus();
  await page.keyboard.press('Enter');
  expect.soft(await enfocado(page), 'tras cancelar').toMatchObject({ texto: 'Revelar respuesta' });
  await boton(page, 'Revelar respuesta').click();
  await boton(page, 'Confirmar revelación').focus();
  await page.keyboard.press('Enter');
  await expect(revelada(page)).toBeVisible();
  expect.soft(await enfocado(page), 'tras confirmar').toMatchObject({ cuerpo: false, enPrediccion: true });
  await boton(page, 'Nueva predicción').focus();
  await page.keyboard.press('Enter');
  await expect(boton(page, 'Revelar respuesta')).toBeVisible();
  expect.soft(await enfocado(page), 'tras nueva predicción').toMatchObject({ cuerpo: false, enPrediccion: true });
});

for (const [capitulo, variante, total] of [['referencias', 'alias', 4], ['tipos', 'invalido', 2]] as const) {
  test(`R2-4 Espacio ${total + 1} veces sobre «Avanzar» no reinicia (${capitulo}/${variante})`, async ({ page }) => {
    await abrir(page, ruta(capitulo, variante));
    await boton(page, 'Avanzar').focus();
    for (let i = 0; i <= total; i += 1) await page.keyboard.press('Space');
    await expect(paso(page)).toHaveValue(String(total));
    await expect(boton(page, 'Pausar')).toHaveCount(0);
  });
}

test('R2-4 clic en «Avanzar» hasta el final y flecha izquierda retrocede', async ({ page }) => {
  await abrir(page, ruta('referencias', 'alias'));
  for (let i = 0; i < 4; i += 1) await boton(page, 'Avanzar').click();
  await page.keyboard.press('ArrowLeft');
  await expect(paso(page)).toHaveValue('3');
});

test('R2-5 portapapeles rechazado: la alternativa no tapa los selectores y se cierra', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.reject(new Error('no')) } });
  });
  for (const [ancho, alto] of [[1280, 720], [390, 844]] as const) {
    await page.setViewportSize({ width: ancho, height: alto });
    await page.goto('about:blank');
    await abrir(page, ruta('tipos', 'entero'));
    await boton(page, 'Copiar enlace').click();
    const caja = page.getByRole('textbox');
    await expect(caja).toBeVisible();
    for (const nombre of ['Capítulo', 'Variante', 'Tamaño de texto']) {
      const libre = await combo(page, nombre).evaluate((e) => {
        e.scrollIntoView({ block: 'nearest' });
        const r = e.getBoundingClientRect();
        return e.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
      });
      expect.soft(libre, `${ancho}px: «${nombre}» tapado`).toBe(true);
    }
    await caja.focus();
    await page.keyboard.press('Escape');
    await expect(caja, `${ancho}px: Esc cierra la alternativa`).toHaveCount(0);
  }
});

for (const [ancho, alto, tamano] of [[1280, 720, '100'], [1280, 720, '140'], [390, 844, '100'], [390, 844, '140']] as const) {
  test(`R2-6 panel modal ${ancho}px al ${tamano} %: el foco no sale y ningún control enfocado queda tapado`, async ({ page }) => {
    await page.setViewportSize({ width: ancho, height: alto });
    await abrir(page, ruta('referencias', 'alias'));
    await combo(page, 'Tamaño de texto').selectOption(tamano);
    for (const nombre of ['Ampliar', 'Ayuda docente', 'Glosario']) {
      await boton(page, nombre).click();
      await expect(page.locator('dialog:modal'), `${nombre}: diálogo modal`).toHaveCount(1);
      const problemas = new Set<string>();
      let dentro = 0;
      for (const tecla of ['Tab', 'Shift+Tab']) {
        for (let i = 0; i < 8; i += 1) {
          const donde = await page.evaluate(() => {
            const e = document.activeElement as HTMLElement;
            // El cuerpo representa la barra del navegador: un diálogo modal permite salir a ella.
            if (e === document.body) return null;
            const quien = (e.getAttribute('aria-label') ?? e.textContent ?? e.tagName).trim().slice(0, 40);
            if (!e.closest('dialog:modal')) return `foco fuera del diálogo: ${quien}`;
            const r = e.getBoundingClientRect();
            const arriba = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
            return arriba && (e.contains(arriba) || arriba.contains(e)) ? 'dentro' : `tapado: ${quien}`;
          });
          if (donde === 'dentro') dentro += 1;
          else if (donde) problemas.add(donde);
          await page.keyboard.press(tecla);
        }
      }
      expect([...problemas], nombre).toEqual([]);
      expect(dentro, `${nombre}: el foco está en el diálogo`).toBeGreaterThan(0);
      await page.keyboard.press('Escape');
      await expect(page.locator('dialog:modal')).toHaveCount(0);
      await expect(boton(page, nombre), `${nombre}: el foco vuelve al botón`).toBeFocused();
    }
  });
}

test('R2-7 sessionStorage que no admite escritura: la predicción sigue bloqueada', async ({ page }) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('cuota', 'QuotaExceededError');
    };
  });
  await abrir(page, ruta('referencias', 'copia', 'evaluacion'));
  await page.evaluate(() => (location.hash = '#/caso/referencias?variante=copia&modo=presentacion'));
  await expect(boton(page, 'Revelar respuesta')).toBeVisible();
  await expect(paso(page)).toHaveAttribute('max', '2');
  await page.evaluate(() => (location.hash = '#/'));
  await page.getByRole('link', { name: 'Referencias y copias de listas' }).click();
  await expect(boton(page, 'Revelar respuesta')).toBeVisible();
});

test('R2-9 el foco pasa a la vista nueva al navegar', async ({ page }) => {
  await page.goto('./');
  const enlace = page.getByRole('link', { name: 'Índices de una lista' });
  await enlace.focus();
  await page.keyboard.press('Enter');
  await expect(paso(page)).toBeVisible();
  await expect.poll(async () => (await enfocado(page)).cuerpo, { message: 'al abrir el caso', timeout: 1500 }).toBe(false);
  await page.getByRole('link', { name: 'Volver al índice' }).focus();
  await page.keyboard.press('Enter');
  await expect(enlace).toBeVisible();
  await expect.poll(async () => (await enfocado(page)).cuerpo, { message: 'al volver al índice', timeout: 1500 }).toBe(false);
});

test('R1-3 / R2-8 los textos fijos concuerdan con el estado', async ({ page }) => {
  const previstos = page.getByRole('heading', { name: 'Datos previstos' });
  const evidencia = capitulos.find((c) => c.id === 'tipos')!.variantes[0]!.prediccion.evidenciaVisible;
  await abrir(page, ruta('tipos', 'texto', 'evaluacion'));
  await expect(page.getByText(evidencia)).toBeVisible();
  await paso(page).fill('0');
  await expect.soft(page.getByText(evidencia), 'con la memoria vacía no se afirma que «unidades aparece»').toHaveCount(0);
  await page.goto('about:blank');
  await abrir(page, ruta('referencias', 'alias'));
  await expect(previstos).toBeVisible();
  await paso(page).fill('3');
  await expect.soft(previstos, 'tras L3 ya no son «previstos»: cupos cambió').toHaveCount(0);
});

for (const caso of casos.filter((c) => c.excepcion)) {
  test(`R1-4 historial: la operación que falla se marca (${caso.nombre})`, async ({ page }) => {
    await abrir(page, ruta(caso.capitulo, caso.variante, 'exploracion'));
    await paso(page).fill(String(caso.pasos));
    const filas = region(page, 'Historial').getByRole('listitem');
    await expect(filas).toHaveCount(caso.pasos);
    const marca = /fall|error|excepci|no se (pudo|complet)/i;
    await expect(filas.last()).toContainText(marca);
    await expect(filas.first()).not.toContainText(marca);
  });
}

for (const variante of ['ultimo', 'primero', 'fuera']) {
  test(`R1-5 / R2-1 el árbol accesible da el índice negativo de cada celda (${variante})`, async ({ page }) => {
    await abrir(page, ruta('indices', variante, 'evaluacion'));
    const cdp = await page.context().newCDPSession(page);
    const { nodes } = await cdp.send('Accessibility.getFullAXTree');
    const arbol = nodes.filter((n) => !n.ignored).map((n) => String(n.name?.value ?? '')).join(' ');
    for (const [valor, negativo] of [['Tunja', 3], ['Paipa', 2], ['Duitama', 1]] as const) {
      // Valor y su índice negativo juntos, sin otra cadena entre comillas en medio.
      expect.soft(arbol, `'${valor}' con -${negativo}`).toMatch(new RegExp(`'${valor}'[^']{0,40}[-−]${negativo}|[-−]${negativo}[^']{0,40}'${valor}'`));
    }
  });
}

test.describe('R3-1 fallo puntual del fragmento diferido', () => {
  // Solo los registros que deja la descarga abortada; cualquier otro error o infracción de CSP sigue fallando.
  test.use({ tolerar: { patrones: ERRORES_DEL_ABORTO } });

  for (const desde of ['índice', 'enlace directo']) {
    for (const nombre of ['Reintentar', 'Recargar la página']) {
      test(`«${nombre}» recupera el caso (${desde})`, async ({ page }) => {
        let abortadas = 0;
        await page.route(/assets\/VistaCaso-[^/]*\.js$/, (r) => (abortadas++ ? r.continue() : r.abort()));
        if (desde === 'índice') {
          await page.goto('./');
          await page.getByRole('link', { name: 'Tipos de datos' }).click();
        } else await page.goto(ruta('tipos', 'texto'));
        await expect(page.getByRole('alert')).toBeVisible();
        await boton(page, nombre).click();
        await expect(paso(page)).toBeVisible();
        await expect(page.getByRole('alert')).toHaveCount(0);
        expect(abortadas, 'se abortó una descarga y hubo otra').toBeGreaterThan(1);
        expect(await cursor(page)).toBe(0);
      });
    }
  }
});

test('R1-1 «Por qué» del entero no afirma algo falso de los decimales', async ({ page }) => {
  await abrir(page, ruta('indices', 'ultimo'));
  // En L2 está la pausa de predicción, que no muestra «Por qué».
  await page.getByRole('checkbox', { name: 'Pausar en la predicción' }).uncheck();
  await paso(page).fill('2');
  const explicacion = region(page, 'Explicación');
  await expect(explicacion).toContainText(/entero|int/);
  // Cualquier regla «sin comillas…, es un entero» debe exigir solo dígitos: `1e3` y `True` no lo son.
  const frases = (await explicacion.innerText()).split(/(?<=\.)\s+/);
  for (const frase of frases.filter((f) => /sin comillas/i.test(f) && /entero/i.test(f))) expect(frase).toMatch(/d[ií]gitos/i);
});

test('R1-2 con la lista vacía, Glosario y Ampliar condicionan el último índice', async ({ page }) => {
  await abrir(page, ruta('indices', 'vacia'));
  for (const nombre of ['Glosario', 'Ampliar']) {
    await boton(page, nombre).click();
    const texto = await panel(page).innerText();
    // Toda frase que use n - 1 debe decir desde qué longitud vale.
    const frases = texto.split(/\n|(?<=\.)\s+/).filter((f) => /n\s*[-−]\s*1|longitud\s*[-−]\s*1/.test(f));
    expect(frases.length, `${nombre} habla del último índice`).toBeGreaterThan(0);
    for (const frase of frases) expect(frase, nombre).toContain('n ≥ 1');
    expect(texto, nombre).toMatch(/vacía no tiene índices válidos/i);
    await page.keyboard.press('Escape');
  }
});

// R1-6 con la decisión 8: el alcance superficial se explica al ejecutar L3, y en L2 si no hay pausa.
test('R1-6 al modificar la copia se dice que copy() es superficial', async ({ page }) => {
  await abrir(page, ruta('referencias', 'copia'));
  const explicacion = region(page, 'Explicación');
  await paso(page).fill('3');
  await expect.soft(explicacion, 'al ejecutar L3').toContainText(/superficial/);
  await expect.soft(explicacion, 'al ejecutar L3').toContainText(/objetos anidados/);
  await page.getByRole('checkbox', { name: 'Pausar en la predicción' }).uncheck();
  await paso(page).fill('2');
  await expect.soft(explicacion, 'L2 sin pausa').toContainText(/superficial/);
  await expect.soft(explicacion, 'L2 sin pausa').toContainText(/objetos anidados/);
});

for (const variante of ['alias', 'copia', 'alias-fuera', 'copia-fuera']) {
  test(`R2-3 el recuento de listas no delata la respuesta (${variante})`, async ({ page }) => {
    await abrir(page, ruta('referencias', variante, 'evaluacion'));
    const opciones = page.getByRole('radiogroup', { name: 'Tu predicción' });
    await expect(opciones.getByRole('radio', { name: /hay una lista/ }).first()).toBeVisible();
    await expect(opciones.getByRole('radio', { name: /hay dos listas/ }).first()).toBeVisible();
  });
}
