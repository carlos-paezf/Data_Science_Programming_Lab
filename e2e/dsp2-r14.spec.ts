// Hallazgos de la candidata 1 (diseno-2 R14 y recorrido en el navegador). Las tablas de marcas están escritas a mano
// desde el programa; las líneas de cada paso las comprueba dsp2.spec.ts contra CPython.
import type { Locator, Page } from '@playwright/test';
import {
  abrir, boton, casos, caso, enBanco, esDelBanco, expect, todos, hermanadas, opciones, paso, pregunta, principal, region, reposar, revelar, ruta, tamano, test,
} from './apoyo';
import { varianteDe } from './contenido';
import { formaDePrograma } from '../src/domain';

// ---- R14.1: qué nombres y celdas dicen «lee», «nuevo», «recibe» y «en curso» en cada paso ----
/** `nombre:marca` para un nombre; `A[1]:marca` para una celda. Un paso por fila, desde el paso 0. */
const vuelta = (i: number, primera = false) => {
  const toma = ['retrasos:lee', primera ? 'minutos:nuevo' : 'minutos:recibe', `A[${i}]:lee`];
  const condicion = ['minutos:lee', `A[${i}]:en curso`];
  return { toma, condicion, agrega: (j: number) => ['aceptados:lee', 'minutos:lee', `A[${i}]:en curso`, `B[${j}]:nuevo`] };
};
const [v1, v2, v3, v4] = [vuelta(0, true), vuelta(1), vuelta(2), vuelta(3)];
const INICIO = [[], ['retrasos:nuevo'], ['aceptados:nuevo']];
const CIERRE = [['retrasos:lee'], ['aceptados:lee']];
const PROMEDIO = (cuerpo: string[]) => [
  [], ['promedio:nuevo'], ['notas:nuevo'], ['datos:nuevo', 'notas:lee', 'promedio:lee'], ['datos:lee'], cuerpo, ['media:nuevo'], ['media:lee'],
];
const MARCAS: Record<string, string[][]> = {
  'demoras/mayor': [...INICIO, v1.toma, v1.condicion, v1.agrega(0), v2.toma, v2.condicion, v3.toma, v3.condicion, v4.toma, v4.condicion, v4.agrega(1), ...CIERRE],
  'demoras/mayor-igual': [...INICIO, v1.toma, v1.condicion, v1.agrega(0), v2.toma, v2.condicion, v3.toma, v3.condicion, v3.agrega(1), v4.toma, v4.condicion, v4.agrega(2), ...CIERRE],
  'demoras/sin-datos': [...INICIO, ...CIERRE],
  'promedio/varias': PROMEDIO(['datos:lee']),
  'promedio/ninguna': PROMEDIO([]),
  'promedio/un-cero': PROMEDIO(['datos:lee']),
};

const marcas = (diagrama: Locator) =>
  diagrama.locator('.lienzo').evaluate((lienzo) =>
    [...lienzo.querySelectorAll('.nombre, .celda')]
      .flatMap((e) => {
        const donde = e.getAttribute('data-nombre') ?? `${e.closest('[data-lista]')?.getAttribute('data-lista')}[${e.getAttribute('data-celda')}]`;
        return [...e.querySelectorAll('.rotulo')].map((r) => `${donde}:${r.textContent}`);
      })
      .sort(),
  );
/** La clase que dibuja la lectura acompaña siempre al rótulo: ninguna celda «en curso» parece leída. */
const celdasLeidas = (diagrama: Locator) =>
  diagrama.locator('.lienzo').evaluate((l) =>
    [...l.querySelectorAll('.celda.lee')].map((e) => `${e.closest('[data-lista]')!.getAttribute('data-lista')}[${e.getAttribute('data-celda')}]`),
  );

/** La tabla se exige a los programas con ciclo o función, por su forma y no por su nombre. */
const conTabla = casos.filter((x) => ['ciclo', 'funcion'].includes(formaDePrograma(varianteDe(x.capitulo, x.variante).instrucciones)));
for (const c of conTabla) {
  const tabla = MARCAS[c.nombre];
  test(`R14.1 marcas de cada paso en la vista principal: ${c.nombre}`, async ({ page }) => {
    expect(tabla, `Caso ${c.nombre}: escribe sus marcas por paso en MARCAS (e2e/dsp2-r14.spec.ts)`).toBeDefined();
    expect(tabla!.length, 'una fila por paso, incluido el 0').toBe(c.pasos + 1);
    await abrir(page, ruta(c.capitulo, c.variante, 'exploracion'));
    const diagrama = region(page, 'Diagrama');
    for (let p = 0; p <= c.pasos; p += 1) {
      if (p) {
        if (p === c.pausa + 1) await revelar(page);
        await page.keyboard.press('ArrowRight');
      }
      await expect(paso(page)).toHaveValue(String(p));
      expect.soft(await marcas(diagrama), `paso ${p}`).toEqual([...tabla![p]!].sort());
      expect.soft(await celdasLeidas(diagrama), `paso ${p}: celdas pintadas como leídas`)
        .toEqual(tabla![p]!.filter((m) => /\]:lee$/.test(m)).map((m) => m.split(':')[0]));
    }
  });
}

// En la comparación cada lado muestra las marcas de su último paso: un momento ausente lo deja donde estaba.
for (const [desde, rotulo] of [['mayor', 'Comparar con >='], ['mayor-igual', 'Comparar con >']] as const) {
  test(`R14.1 marcas de cada momento en la comparación, abierta desde ${desde}`, async ({ page }) => {
    test.slow();
    await abrir(page, ruta('demoras', desde, 'exploracion'));
    const c = caso(`demoras/${desde}`);
    for (let p = 1; p <= c.pausa; p += 1) await page.keyboard.press('ArrowRight');
    await revelar(page);
    await paso(page).fill('9');
    await boton(page, rotulo).click();
    const dialogo = page.locator('dialog:modal');
    await expect(dialogo).toBeVisible();
    const retroceder = dialogo.getByRole('button', { name: 'Retroceder' });
    for (let n = 9; n > 0; n -= 1) await retroceder.click();
    await expect(retroceder).toHaveAttribute('aria-disabled', 'true');
    for (let n = 0; n <= 15; n += 1) {
      if (n) await dialogo.getByRole('button', { name: /^Ejecutar línea \d+$/ }).click();
      // Solo «10 o más» tiene el momento 10: «más de 10» sigue en su paso 9 y desde ahí va uno por detrás.
      const pasos = { 'Más de 10': n < 10 ? n : n - 1, '10 o más': n };
      for (const [lado, regla] of [['Más de 10', 'mayor'], ['10 o más', 'mayor-igual']] as const) {
        const diagrama = dialogo.getByRole('region', { name: lado, exact: true }).getByRole('region', { name: 'Diagrama' });
        await expect.soft.poll(() => marcas(diagrama), { message: `momento ${n}, ${lado}` }).toEqual([...MARCAS[`demoras/${regla}`]![pasos[lado]]!].sort());
      }
    }
  });
}

// ---- En la pausa pendiente, un gesto que no avanza no deja un salto para después ----
const NULOS = {
  deslizador: async (page: Page) => paso(page).fill(await paso(page).getAttribute('max') ?? ''),
  tecla: async (page: Page) => {
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await page.keyboard.press('ArrowRight');
  },
  botón: async (page: Page) => principal(page).click(),
};
for (const c of todos) {
  for (const [via, gesto] of Object.entries(NULOS)) {
    test(`pausa pendiente, paso nulo con ${via}: elegir y pedir pista no mueven la página: ${c.nombre}`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await abrir(page, ruta(c.capitulo, c.variante, 'exploracion'));
      for (let p = 1; p <= c.pausa; p += 1) await page.keyboard.press('ArrowRight');
      await expect(paso(page)).toHaveValue(String(c.pausa));
      await reposar(page);
      await gesto(page);
      await reposar(page);
      await expect(paso(page), 'el gesto no avanza').toHaveValue(String(c.pausa));
      // Bajar hasta las opciones, como con la rueda.
      await opciones(page).evaluate((e) => window.scrollBy(0, e.getBoundingClientRect().top - 8));
      await reposar(page);
      const antes = await page.evaluate(() => scrollY);
      // Sin `click()`: Playwright desplazaría la página para alcanzar el control.
      await opciones(page).getByRole('radio').last().dispatchEvent('click');
      await expect(opciones(page).getByRole('radio').last()).toBeChecked();
      await reposar(page);
      // Si la página se acorta (se retira un aviso de la barra), el navegador no puede quedarse más abajo del final.
      const sinSalto = () => page.evaluate((y) => scrollY - Math.min(y, document.documentElement.scrollHeight - innerHeight), antes);
      expect.soft(Math.abs(await sinSalto()), 'al elegir').toBeLessThan(1);
      const elegida = await page.evaluate(() => scrollY);
      await boton(page, 'Pedir una pista').dispatchEvent('click');
      await expect(region(page, 'Predicción')).toContainText('Pista 1 de');
      await reposar(page);
      expect.soft(Math.abs((await page.evaluate(() => scrollY)) - elegida), 'al pedir pista').toBeLessThan(1);
    });
  }
}

// ---- El anuncio de una línea que falla no dice que se ejecutó ----
for (const c of todos.filter((x) => x.excepcion)) {
  test(`el anuncio de la línea que falla: ${c.nombre}`, async ({ page }) => {
    await abrir(page, ruta(c.capitulo, c.variante, 'exploracion'));
    for (let p = 1; p <= c.pausa; p += 1) await page.keyboard.press('ArrowRight');
    await revelar(page);
    for (let p = c.pausa + 1; p < c.pasos; p += 1) await page.keyboard.press('ArrowRight');
    await page.evaluate(() => {
      const textos: string[] = [];
      Object.assign(window, { textos });
      new MutationObserver(() => {
        for (const e of document.querySelectorAll('[aria-live], [role="status"]')) textos.push(e.textContent ?? '');
      }).observe(document.body, { subtree: true, childList: true, characterData: true });
    });
    await principal(page).click();
    await expect(paso(page)).toHaveValue(String(c.pasos));
    await reposar(page);
    const dicho = await page.evaluate(() => (window as unknown as { textos: string[] }).textos.join('\n'));
    const linea = c.visitas.at(-1)!.linea;
    expect(dicho, 'algo se anuncia').toContain(`línea ${linea}`);
    expect(dicho).not.toContain(`Se ejecutó la línea ${linea}`);
    expect(dicho).toContain(`El programa se detuvo en la línea ${linea}.`);
  });
}

// ---- Opciones en dos columnas: se leen, se tabulan y se recorren con las flechas en el mismo orden ----
for (const [ancho, alto] of [[1280, 720], [1024, 768], [390, 844]] as const) {
  for (const c of todos.filter((x) => !esDelBanco(x.capitulo) || enBanco(ancho, alto))) {
    test(`opciones a ${ancho}×${alto}: orden de lectura, tabulación y flechas: ${c.nombre}`, async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: alto });
      await abrir(page, ruta(c.capitulo, c.variante, 'exploracion'));
      for (let p = 1; p <= c.pausa; p += 1) await page.keyboard.press('ArrowRight');
      const radios = opciones(page).getByRole('radio');
      const total = await radios.count();
      const cajas = await opciones(page).locator('label').evaluateAll((l) => l.map((e) => e.getBoundingClientRect().toJSON() as DOMRect));
      // Orden de lectura: el del documento va por filas, de izquierda a derecha.
      const visual = cajas.map((_, i) => i).sort((i, j) => (Math.abs(cajas[i]!.top - cajas[j]!.top) > 1 ? cajas[i]!.top - cajas[j]!.top : cajas[i]!.left - cajas[j]!.left));
      expect(visual).toEqual(cajas.map((_, i) => i));
      await radios.first().focus();
      for (const tecla of ['ArrowDown', 'ArrowRight']) {
        await radios.first().focus();
        await page.keyboard.press('Space');
        for (let i = 1; i <= total; i += 1) {
          await page.keyboard.press(tecla);
          await expect(radios.nth(i % total), `${tecla} ${i}`).toBeFocused();
          await expect(radios.nth(i % total)).toBeChecked();
        }
      }
      await expect(paso(page), 'las flechas sobre las opciones no cambian de paso').toHaveValue(String(c.pausa));
      // El grupo es una sola parada de tabulación; después va «Pedir una pista» y al volver se regresa a lo elegido.
      await page.keyboard.press('Tab');
      await expect(boton(page, 'Pedir una pista')).toBeFocused();
      await page.keyboard.press('Shift+Tab');
      await expect(radios.first()).toBeFocused();
    });
  }
}

// ---- A 1280×720, las dos ayudas de la pausa sin desplazar ----
for (const c of todos) {
  test(`1280×720: «Pedir una pista» y «Ver explicación» enteros sobre la barra: ${c.nombre}`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await abrir(page, ruta(c.capitulo, c.variante, 'exploracion'));
    for (let p = 1; p <= c.pausa; p += 1) await principal(page).click();
    await expect(paso(page)).toHaveValue(String(c.pausa));
    await reposar(page);
    const barra = (await page.locator('.caso .barra').boundingBox())!;
    for (const nombre of ['Pedir una pista', 'Ver explicación']) {
      const caja = (await boton(page, nombre).boundingBox())!;
      expect.soft(caja.y, `${nombre}: borde superior`).toBeGreaterThanOrEqual(0);
      expect.soft(caja.y + caja.height, `${nombre}: la barra empieza en ${Math.round(barra.y)}`).toBeLessThanOrEqual(barra.y + 1);
    }
  });
}

// ---- 320×640 al 140 %: el recorrido con Tab nunca desplaza de lado ----
for (const c of todos.filter((x) => todos.find((y) => y.capitulo === x.capitulo) === x)) {
  test(`320×640 al 140 %: tabular por todos los controles sin desplazamiento horizontal: ${c.capitulo}`, async ({ page }) => {
    test.slow();
    await page.setViewportSize({ width: 320, height: 640 });
    await abrir(page, ruta(c.capitulo, c.variante, 'exploracion'));
    await tamano(page, '140');
    const tabular = async (momento: string) => {
      await page.evaluate(() => {
        (document.activeElement as HTMLElement | null)?.blur();
        Object.assign(window, { tabulados: new Set<Element>() });
        window.scrollTo(0, 0);
      });
      for (let i = 0; i < 120; i += 1) {
        await page.keyboard.press('Tab');
        const r = await page.evaluate(() => {
          const vistos = (window as unknown as { tabulados: Set<Element> }).tabulados;
          const e = document.activeElement!;
          const repetido = vistos.has(e) || (e === document.body && vistos.size > 0);
          vistos.add(e);
          return {
            repetido,
            que: `${e.tagName} «${(e.textContent || e.getAttribute('aria-label') || '').trim().slice(0, 30)}»`,
            x: scrollX,
            sobra: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          };
        });
        expect.soft([r.x, Math.max(0, r.sobra)], `${momento}: ${r.que}`).toEqual([0, 0]);
        if (r.repetido) return;
      }
      throw new Error(`${momento}: el foco no volvió a empezar tras 120 pulsaciones`);
    };
    await tabular('inicio');
    for (let p = 1; p <= c.pausa; p += 1) await paso(page).fill(String(p));
    await tabular('pausa');
    await revelar(page);
    for (let p = c.pausa + 1; p <= c.pasos; p += 1) await paso(page).fill(String(p));
    await tabular('cierre');
  });
}

// ---- La pausa pendiente coloca igual cada bloque en las variantes hermanas ----
const bloques = (page: Page) =>
  page.evaluate(() => {
    const radios = document.querySelector('.caso > main [role="radiogroup"]')!.getBoundingClientRect();
    const selector = [
      '.caso > .cabecera', '.caso > main .pregunta-vigente', '.caso > main .terminos', '.caso > main .rejilla > .escenario',
      '.caso > main .rejilla > .escenario > *', '.caso .barra', '.caso .recorrido', '.caso > main button',
    ].join(', ');
    // Fuera quedan el código, los datos y las opciones, que sí cambian; lo que va bajo las opciones, en su columna,
    // se mide sin su alto. La barra es fija: no depende de ellas.
    return [...document.querySelectorAll(selector)]
      .filter((e) => !e.closest('[role="radiogroup"], code, .previstos, .medida, .sr-only') && e.checkVisibility({ visibilityProperty: true }))
      .map((e) => {
        const r = e.getBoundingClientRect();
        const debajo = !e.closest('.barra') && r.top >= radios.bottom - 1 && r.left < radios.right && r.right > radios.left;
        const y = debajo ? r.top - radios.height : r.top;
        const que = e.tagName === 'BUTTON' ? `botón ${e.textContent!.trim().slice(0, 25)}` : String(e.getAttribute('class')).replace(/ (ausente|cambio)\b/g, '');
        // La barra fija se mide en la ventana: cuánto se desplazó la página hasta llegar no la mueve.
        const barra = e.closest('.barra');
        const desplazado = barra && ['fixed', 'sticky'].includes(getComputedStyle(barra).position) ? 0 : scrollY;
        return `${que}: ${[r.left + scrollX, y + desplazado, r.width, r.height].map(Math.round).join(',')}`;
      });
  });
for (const [ancho, alto] of [[390, 844], [1280, 720]] as const) {
  for (const hermanas of hermanadas) {
    const primero = hermanas[0]!;
    test(`pausa pendiente a ${ancho}×${alto}: cada bloque en el mismo sitio en ${hermanas.map((c) => c.nombre).join(', ')}`, async ({ page }) => {
      test.slow();
      await page.setViewportSize({ width: ancho, height: alto });
      let patron: string[] | null = null;
      for (const c of hermanas) {
        // Solo son comparables las que se detienen en la misma línea.
        if (c.visitas[c.pausa - 1]!.linea !== primero.visitas[primero.pausa - 1]!.linea) continue;
        await page.goto('about:blank');
        await abrir(page, ruta(c.capitulo, c.variante, 'exploracion'));
        for (let p = 1; p <= c.pausa; p += 1) await principal(page).click();
        await expect(paso(page)).toHaveValue(String(c.pausa));
        await expect(pregunta(page)).toBeVisible();
        await reposar(page);
        const vistos = await bloques(page);
        if (patron) expect.soft(vistos, c.nombre).toEqual(patron);
        else patron = vistos;
      }
    });
  }
}
