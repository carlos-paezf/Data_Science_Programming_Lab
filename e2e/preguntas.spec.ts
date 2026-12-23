// Bloque A: nada ajeno al código distingue éxito de fallo antes de responder; una pregunta por momento.
import type { Page } from '@playwright/test';
import { abrir, boton, cerrar, combo, cursor, ejecutar, expect, opciones, panel, paso, region, revelar, ruta, test } from './apoyo';
import { evaluacion, VARIANTES, variante } from './contrato';

const EXITO_FALLO = [
  ['tipos/entero', 'tipos/invalido'],
  ['tipos/texto', 'tipos/invalido'],
  ['indices/ultimo', 'indices/fuera'],
  ['indices/primero', 'indices/vacia'],
  ['referencias/alias', 'referencias/alias-fuera'],
  ['referencias/copia', 'referencias/copia-fuera'],
] as const;
const RESULTADOS = /IndexError|ValueError|TypeError|excepci[oó]n|se detiene|fuera de (su )?rango|no es un entero|'?777'?|\b21\b|\[2, ?0, ?3\]/i;

/** Preguntas a la vista en la cabecera y el contenido, sin las del panel de opciones ni diálogos. */
const preguntas = (page: Page) =>
  page.evaluate(() => {
    const vistas: string[] = [];
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      const e = n.parentElement!;
      if (!n.textContent!.includes('?') || e.closest('.sr-only, option, dialog, [role="radiogroup"], script')) continue;
      if (e.checkVisibility({ visibilityProperty: true, opacityProperty: true })) vistas.push(n.textContent!.trim());
    }
    return vistas;
  });

/** Todo lo observable ajeno al código y al dibujo de los datos. */
async function huella(page: Page) {
  const controles = await page.locator('button:visible, a:visible').evaluateAll((els) =>
    els.map((e) => `${(e.getAttribute('aria-label') ?? e.textContent ?? '').trim()}${e.matches(':disabled, [aria-disabled="true"]') ? ' (desactivado)' : ''}`),
  );
  return {
    contador: await paso(page).getAttribute('aria-valuetext'),
    maximo: await paso(page).getAttribute('max'),
    visibles: await page.getByText(/^(Línea \d+( de \d+)?|Sin ejecutar · \d+ líneas)$/).allInnerTexts(),
    controles,
    selector: await combo(page, 'Variante').locator('option').count(),
    anuncio: (await page.locator('[aria-live="polite"]').allInnerTexts()).join('')
      .replace(/-?\d+(?=\])|"[^"]*"|'[^']*'/g, '·')
      .replace(/i vale -?\d+/g, 'i vale ·')
      .replace(/Lista ([AB]): (sin elementos|índice [^.]*)\./g, 'Lista $1: ·.'),
  };
}

for (const [bien, mal] of EXITO_FALLO) {
  const a = variante(bien);
  const b = variante(mal);
  for (const modoCaso of ['presentacion', 'evaluacion'] as const) {
    test(`${modoCaso}: ${bien} y ${mal} no se distinguen antes de responder`, async ({ page }) => {
      const huellas = [];
      for (const v of [a, b]) {
        await page.goto('about:blank');
        await abrir(page, ruta(v.capitulo, v.variante, modoCaso));
        await page.evaluate(() => sessionStorage.clear());
        await page.reload();
        const momentos = [await (async () => { await paso(page).fill('0'); return huella(page); })()];
        for (let i = 0; i < v.pausa; i += 1) await page.keyboard.press('ArrowRight');
        expect(await cursor(page)).toBe(v.pausa);
        momentos.push(await huella(page));
        expect(momentos.at(-1)!.anuncio, 'el anuncio no dice el resultado').not.toMatch(RESULTADOS);
        huellas.push(momentos);
      }
      expect(huellas[1]).toEqual(huellas[0]);
    });
  }
}

for (const v of VARIANTES) {
  test(`contador por líneas y salto al final: ${v.nombre}`, async ({ page }) => {
    await abrir(page, ruta(v.capitulo, v.variante));
    await expect(paso(page)).toHaveAttribute('max', String(v.lineas));
    await expect(paso(page)).toHaveAttribute('aria-valuetext', `Sin ejecutar · ${v.lineas} líneas`);
    await expect(page.getByText(`Sin ejecutar · ${v.lineas} líneas`, { exact: true })).toBeVisible();
    await paso(page).fill(String(v.lineas));
    const llega = v.fallo ?? v.lineas;
    await expect(paso(page)).toHaveValue(String(llega));
    await expect(paso(page)).toHaveAttribute('aria-valuetext', `Línea ${llega} de ${v.lineas}`);
    await expect(page.getByText(`Línea ${llega} de ${v.lineas}`, { exact: true })).toBeVisible();
    await expect(ejecutar(page)).toHaveText(v.fallo ? 'Programa detenido' : 'Programa terminado');
    await expect(ejecutar(page)).toBeDisabled();
  });

  test(`consigna al abrir y una sola pregunta en la pausa: ${v.nombre}`, async ({ page }) => {
    await abrir(page, ruta(v.capitulo, v.variante));
    expect(await preguntas(page)).toEqual([v.consigna]);
    await paso(page).fill(String(v.pausa));
    expect(await preguntas(page)).toEqual([v.pregunta]);
    await page.goto('about:blank');
    await abrir(page, evaluacion(v.capitulo, v.version));
    expect(await preguntas(page), 'bloqueada: solo la pregunta').toEqual([v.pregunta]);
    await expect(ejecutar(page)).toHaveText('Responde para continuar');
    await expect(ejecutar(page)).toBeDisabled();
    await paso(page).fill('0');
    await expect(paso(page), 'bloqueada en el paso 0').toHaveAttribute('aria-valuetext', 'Sin ejecutar');
    await revelar(page);
    await expect(page.getByText(v.consigna)).toBeHidden();
  });

  test(`guía y ayuda abiertas en p* no dicen el resultado: ${v.nombre}`, async ({ page }) => {
    await abrir(page, ruta(v.capitulo, v.variante));
    // Sin pausa activa, para que la guía muestre el paso.
    await boton(page, 'Opciones').click();
    await page.getByRole('checkbox', { name: 'Pausar en la predicción' }).uncheck();
    await cerrar(page);
    await paso(page).fill(String(v.pausa));
    await boton(page, 'Ayuda docente').click();
    expect.soft(await panel(page).innerText(), 'ayuda docente').not.toMatch(RESULTADOS);
    await cerrar(page);
    await boton(page, 'Guía de repaso').click();
    const guia = await panel(page).innerText();
    expect.soft(guia, 'regla, error y ejemplo aún no').not.toMatch(/error frecuente\s*\n|ejemplo\s*\n/i);
    expect.soft(guia, 'línea que lo explica').toContain('La regla, el ejemplo y el glosario aparecen después de la predicción.');
    await expect.soft(panel(page).getByRole('heading', { name: 'Glosario' }), 'glosario aún no').toHaveCount(0);
    await cerrar(page);
    await paso(page).fill(String(v.pausa + 1));
    await boton(page, 'Guía de repaso').click();
    await expect(panel(page)).toContainText(/error frecuente/i);
    await expect(panel(page)).toContainText(/ejemplo/i);
    await expect(panel(page).getByRole('heading', { name: 'Glosario' })).toBeVisible();
  });
}

for (const v of VARIANTES.filter((x) => x.capitulo !== 'tipos')) {
  test(`rótulos negativos solo tras L3, sin mover las celdas: ${v.nombre}`, async ({ page }) => {
    await abrir(page, ruta(v.capitulo, v.variante, 'exploracion'));
    const diagrama = region(page, 'Diagrama');
    const celdas = diagrama.locator('[data-celda]:not([data-celda="fantasma"])');
    const negativos = () => diagrama.locator('[data-celda]:not([data-celda="fantasma"])').evaluateAll((els) =>
      els.flatMap((e) => [...e.querySelectorAll('*')])
        .filter((e) => /^[-−]\d+$/.test(e.textContent!.trim()) && e.checkVisibility({ visibilityProperty: true, opacityProperty: true })).length,
    );
    const cajas = () => celdas.evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return [r.width, r.height].map(Math.round).join('×'); }));
    const descripcion = diagrama.locator('p.sr-only');
    const n = v.variante === 'vacia' ? 0 : 3;
    for (let p = 1; p <= 2; p += 1) {
      await paso(page).fill(String(p));
      expect(await negativos(), `L${p}`).toBe(0);
      expect(await descripcion.innerText()).not.toMatch(/[-−][23]\b/);
    }
    const antes = await cajas();
    await paso(page).fill('3');
    expect(await negativos(), 'L3').toBeGreaterThanOrEqual(n);
    if (n) {
      expect(await descripcion.innerText()).toMatch(/[-−]3/);
      expect((await cajas()).slice(0, antes.length), 'el espacio estaba reservado').toEqual(antes);
    }
    await paso(page).fill('2');
    expect(await negativos(), 'al retroceder').toBe(0);
    await expect(opciones(page)).toHaveCount(0);
  });
}
