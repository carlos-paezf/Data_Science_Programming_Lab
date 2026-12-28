// Una regresión por hallazgo de docs/hallazgos.md.
import type { Page } from '@playwright/test';
import { capitulos } from '../src/content';
import { abrir, abrirDetalles, boton, casos, combo, copiarEnlace, cursor, ERRORES_DEL_ABORTO, expect, opciones, panel, paso, pregunta, region, reposar, ruta, test, ejecutar, tamano, sinPausa, cerrar, PANELES, comprobarSinComillas, VERSIONES } from './apoyo';

const enfocado = (page: Page) =>
  page.evaluate(() => {
    const e = document.activeElement as HTMLElement;
    return {
      cuerpo: e === document.body,
      texto: (e.getAttribute('aria-label') ?? e.textContent ?? '').trim(),
      enPrediccion: Boolean(e.closest('[aria-label="Predicción"]')),
    };
  });
const enPausa = async (page: Page, n: number) => {
  for (let i = 0; i < n; i += 1) await page.keyboard.press('ArrowRight');
  await expect(paso(page)).toHaveValue(String(n));
};

// R2-2 con T2: abrir la explicación es una sola activación, y esa misma tecla no ejecuta la línea siguiente.
for (const [nombre, gesto] of [
  ['Enter mantenido', async (page: Page) => { await page.keyboard.down('Enter'); await page.keyboard.down('Enter'); await page.keyboard.down('Enter'); await page.keyboard.up('Enter'); }],
  ['doble Enter', async (page: Page) => { await page.keyboard.press('Enter'); await page.keyboard.press('Enter'); }],
  ['doble Espacio', async (page: Page) => { await page.keyboard.press('Space'); await page.keyboard.press('Space'); }],
] as const) {
  test(`R2-2 ${nombre} sobre «Ver explicación» no ejecuta otra línea`, async ({ page }) => {
    await abrir(page, ruta('tipos', 'texto', 'evaluacion'));
    await enPausa(page, 1);
    await boton(page, 'Ver explicación').focus();
    await gesto(page);
    await reposar(page);
    await expect(boton(page, 'Volver a intentar')).toBeVisible();
    await expect(paso(page)).toHaveValue('1');
  });
}

test('R2-4 foco tras ver la explicación, comprobar y volver a intentar', async ({ page }) => {
  await abrir(page, ruta('tipos', 'texto', 'evaluacion'));
  await enPausa(page, 1);
  await boton(page, 'Ver explicación').focus();
  await page.keyboard.press('Enter');
  expect.soft(await enfocado(page), 'tras ver la explicación').toMatchObject({ cuerpo: false, enPrediccion: true });
  await boton(page, 'Volver a intentar').focus();
  await page.keyboard.press('Enter');
  await expect(pregunta(page)).toBeFocused();
  expect(await page.evaluate(() => scrollY)).toBe(0);
  await opciones(page).getByRole('radio').first().check();
  await boton(page, 'Comprobar mi respuesta').focus();
  await page.keyboard.press('Enter');
  expect.soft(await enfocado(page), 'tras comprobar').toMatchObject({ cuerpo: false, enPrediccion: true });
});

for (const [capitulo, variante, total] of [['referencias', 'alias', 4], ['tipos', 'invalido', 2]] as const) {
  test(`R2-4 Espacio ${total + 1} veces sobre la acción principal no reinicia (${capitulo}/${variante})`, async ({ page }) => {
    await abrir(page, ruta(capitulo, variante));
    await sinPausa(page);
    await ejecutar(page).focus();
    // Tecla mantenida: la repetición nunca pasa de ejecutar a «siguiente».
    for (let i = 0; i <= total + 3; i += 1) await page.keyboard.down('Space');
    await page.keyboard.up('Space');
    await reposar(page);
    expect(await cursor(page)).toBeGreaterThan(0);
    await expect(page).toHaveURL(new RegExp(`v=${VERSIONES[`${capitulo}/${variante}`]}$`));
    await expect(boton(page, 'Pausar')).toHaveCount(0);
  });
}

test('R2-4 clic en la acción principal hasta el final y flecha izquierda retrocede', async ({ page }) => {
  await abrir(page, ruta('referencias', 'alias'));
  for (let i = 0; i < 4; i += 1) await ejecutar(page).click();
  await page.keyboard.press('ArrowLeft');
  await expect(paso(page)).toHaveValue('3');
});

test('R2-5 portapapeles rechazado: el campo manual queda en el diálogo y Esc lo cierra', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.reject(new Error('no')) } });
  });
  for (const [ancho, alto] of [[1280, 720], [390, 844]] as const) {
    await page.setViewportSize({ width: ancho, height: alto });
    await page.goto('about:blank');
    await abrir(page, ruta('tipos', 'entero'));
    await copiarEnlace(page);
    const caja = panel(page).getByRole('textbox');
    await expect(caja).toBeVisible();
    await caja.focus();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('textbox'), `${ancho}px`).toHaveCount(0);
    await expect(boton(page, 'Opciones')).toBeFocused();
    await expect(combo(page, 'Variante')).toBeVisible();
  }
});

for (const [ancho, alto, valor] of [[1280, 720, '100'], [1280, 720, '140'], [390, 844, '100'], [390, 844, '140']] as const) {
  test(`R2-6 panel modal ${ancho}px al ${valor} %: el foco no sale y ningún control enfocado queda tapado`, async ({ page }) => {
    await page.setViewportSize({ width: ancho, height: alto });
    await abrir(page, ruta('referencias', 'alias'));
    await tamano(page, valor);
    for (const nombre of PANELES) {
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

test('R2-7 sessionStorage que no admite escritura: la compuerta sigue y la ruta manda', async ({ page }) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('cuota', 'QuotaExceededError');
    };
  });
  await abrir(page, ruta('referencias', 'copia', 'evaluacion'));
  await enPausa(page, 2);
  await page.keyboard.press('ArrowRight');
  await expect(paso(page)).toHaveValue('2');
  await page.evaluate(() => (location.hash = '#/'));
  await page.getByRole('link', { name: 'Referencias y copias de listas' }).click();
  await expect(paso(page)).toHaveValue('0');
});

test('R2-9 el foco pasa a la vista nueva al navegar', async ({ page }) => {
  await page.goto('./');
  const enlace = page.getByRole('link', { name: 'Índices de una lista', exact: true });
  await enlace.focus();
  await page.keyboard.press('Enter');
  await expect(paso(page)).toBeVisible();
  await expect.poll(async () => (await enfocado(page)).cuerpo, { message: 'al abrir el caso', timeout: 1500 }).toBe(false);
  await page.getByRole('link', { name: 'Volver al índice' }).focus();
  await page.keyboard.press('Enter');
  await expect(enlace).toBeVisible();
  await expect.poll(async () => (await enfocado(page)).cuerpo, { message: 'al volver al índice', timeout: 1500 }).toBe(false);
});

test('R1-3 / R2-8 los textos fijos concuerdan con el estado: en una columna, situación y datos solo al empezar', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await abrir(page, ruta('referencias', 'alias'));
  const situacion = capitulos.find((c) => c.id === 'referencias')!.situacion;
  await expect(page.getByText('Datos de entrada')).toBeVisible();
  await expect(page.getByText(situacion)).toBeVisible();
  await expect.soft(page.getByRole('heading', { name: 'Datos previstos' })).toHaveCount(0);
  await page.keyboard.press('ArrowRight');
  await expect(page.getByText('Datos de entrada')).toBeHidden();
  await expect(page.getByText(situacion)).toBeHidden();
});

for (const caso of casos.filter((c) => c.excepcion)) {
  test(`R1-4 historial: la operación que falla se marca (${caso.nombre})`, async ({ page }) => {
    await abrir(page, ruta(caso.capitulo, caso.variante, 'presentacion'));
    await paso(page).fill(String(caso.pasos));
    await abrirDetalles(page);
    const filas = region(page, 'Historial').getByRole('listitem');
    await expect(filas).toHaveCount(caso.pasos);
    const marca = /fall|error|excepci|no se (pudo|complet)/i;
    await expect(filas.last()).toContainText(marca);
    await expect(filas.first()).not.toContainText(marca);
  });
}

for (const variante of ['ultimo', 'primero', 'fuera']) {
  test(`R1-5 / R2-1 el árbol accesible da el índice negativo de cada celda solo tras L3 (${variante})`, async ({ page }) => {
    await abrir(page, ruta('indices', variante));
    const arbol = async () => {
      const cdp = await page.context().newCDPSession(page);
      const { nodes } = await cdp.send('Accessibility.getFullAXTree');
      await cdp.detach();
      return nodes.filter((n) => !n.ignored).map((n) => String(n.name?.value ?? '')).join(' ');
    };
    const junto = (valor: string, n: number) => new RegExp(`'${valor}'[^']{0,40}[-−]${n}|[-−]${n}[^']{0,40}'${valor}'`);
    const celdas = [['Tunja', 3], ['Paipa', 2], ['Duitama', 1]] as const;
    await paso(page).fill('2');
    for (const [valor, n] of celdas.slice(0, 2)) expect.soft(await arbol(), `antes de L3: '${valor}' sin -${n}`).not.toMatch(junto(valor, n));
    await paso(page).fill('3');
    for (const [valor, n] of celdas) expect.soft(await arbol(), `'${valor}' con -${n}`).toMatch(junto(valor, n));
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
          await page.getByRole('link', { name: 'Tipos de datos', exact: true }).click();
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

/** Con T8 no hay guía: se lee lo visible del caso y, tras resolver, la Ayuda. */
const leido = async (page: Page) => {
  const caso = await page.locator('main').innerText();
  await boton(page, 'Ayuda').click();
  const ayuda = await panel(page).innerText();
  await cerrar(page);
  return `${caso}\n${ayuda}`;
};

test('R1-1 ninguna frase del entero afirma algo falso de los decimales', async ({ page }) => {
  await abrir(page, ruta('indices', 'ultimo'));
  await sinPausa(page);
  for (const p of ['2', '3']) {
    await paso(page).fill(p);
    const texto = await leido(page);
    expect(texto).toMatch(/entero|int|índice/);
    comprobarSinComillas(texto, -1);
  }
});

test('R1-2 con la lista vacía, la regla del último índice va en función de la longitud y el caso dice que no hay índices', async ({ page }) => {
  await abrir(page, ruta('indices', 'vacia'));
  await paso(page).fill('3');
  const texto = await leido(page);
  // La regla general no nombra la lista vacía (la diría también en las otras variantes, R14.4). Ninguna frase usa n - 1
  // sin decir en ella qué es n: «el último índice es la longitud menos uno, n - 1», que no afirma un índice concreto,
  // o «donde n es la cantidad de elementos».
  const reglas = texto.split(/\n|(?<=\.)\s+/).filter((f) => /n\s*[-−]\s*1|longitud\s*[-−]\s*1/.test(f));
  expect(reglas.length).toBeGreaterThan(0);
  for (const frase of reglas) expect(frase).toMatch(/el último índice es la longitud menos uno, n - 1|donde n es la cantidad de elementos/i);
  expect(texto).toMatch(/no tiene elementos|vacía no tiene índices válidos/i);
});

// R1-6: el alcance superficial se explica una vez resuelto, al modificar la copia.
test('R1-6 al modificar la copia se dice que copy() es superficial', async ({ page }) => {
  await abrir(page, ruta('referencias', 'copia'));
  await sinPausa(page);
  await paso(page).fill('3');
  const texto = await leido(page);
  expect.soft(texto).toMatch(/superficial/);
  expect.soft(texto).toMatch(/objetos anidados/);
});

// R2-3 con S2: las dos variantes de cada índice ofrecen las mismas opciones, así que no delatan cuál es.
for (const [a, b] of [['alias', 'copia'], ['alias-fuera', 'copia-fuera']] as const) {
  test(`R2-3 las opciones no delatan la variante (${a} y ${b})`, async ({ page }) => {
    const textos = [];
    for (const variante of [a, b]) {
      await page.goto('about:blank');
      await abrir(page, ruta('referencias', variante, 'evaluacion'));
      await enPausa(page, 2);
      textos.push((await opciones(page).locator('label').allInnerTexts()).sort());
      await page.evaluate(() => sessionStorage.clear());
    }
    expect(textos[0]).toEqual(textos[1]);
  });
}
