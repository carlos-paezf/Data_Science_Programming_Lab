// Nada ajeno al código distingue éxito de fallo antes de responder; una pregunta por momento.
import type { Page } from '@playwright/test';
import { abrir, boton, cerrar, combo, cursor, expect, opciones, panel, paso, principal, pregunta, region, revelar, ruta, test } from './apoyo';
import { capitulos, glosario } from '../src/content';
import { varianteDe } from './contenido';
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

/** Todo lo observable ajeno al código y al dibujo de los datos. */
async function huella(page: Page, v: { pregunta: string }) {
  const controles = await page.locator('header button:visible, header a:visible, footer button:visible').evaluateAll((els) =>
    els.map((e) => `${(e.getAttribute('aria-label') ?? e.textContent ?? '').trim()}${e.matches(':disabled, [aria-disabled="true"]') ? ' (desactivado)' : ''}`),
  );
  return {
    contador: await paso(page).getAttribute('aria-valuetext'),
    maximo: await paso(page).getAttribute('max'),
    controles,
    selector: await combo(page, 'Variante').locator('option').count(),
    // La pregunta nombra la operación del programa, que ya está a la vista: se aparta antes de comparar.
    anuncio: (await page.locator('[aria-live="polite"]').allInnerTexts()).join('')
      .replace(v.pregunta, '·')
      .replace(/-?\d+(?=\])|"[^"]*"|'[^']*'/g, '·')
      .replace(/i vale -?\d+/g, 'i vale ·')
      .replace(/Lista ([AB]): (sin elementos|índice [^.]*)\./g, 'Lista $1: ·.'),
  };
}

/** Antes de responder hay términos neutrales, pero no la regla, el error frecuente, el ejemplo, el glosario ni la justificación. */
async function sinAmpliacion(page: Page, v: { capitulo: string; variante: string }) {
  const c = capitulos.find((x) => x.id === v.capitulo)!;
  const neutras = c.terminos.map((t) => t.definicion);
  const texto = await panel(page).textContent();
  const prohibidos = [
    c.ampliacion.regla, c.ampliacion.errorFrecuente, c.ampliacion.ejemplo,
    varianteDe(v.capitulo, v.variante).prediccion.justificacion,
    ...glosario.map((g) => g.definicion).filter((d) => !neutras.includes(d)),
  ];
  expect.soft(prohibidos.filter((t) => texto!.includes(t)), 'contenido que resuelve').toEqual([]);
  await expect.soft(panel(page).getByRole('heading', { name: 'Glosario' })).toHaveCount(0);
  await expect.soft(panel(page).locator('dt').filter({ hasText: /^(Regla|Error frecuente|Ejemplo)$/ })).toHaveCount(0);
}

for (const [bien, mal] of EXITO_FALLO) {
  const a = variante(bien);
  const b = variante(mal);
  for (const modoCaso of ['presentacion', 'exploracion', 'evaluacion'] as const) {
    test(`${modoCaso}: ${bien} y ${mal} no se distinguen antes de responder`, async ({ page }) => {
      const huellas = [];
      for (const v of [a, b]) {
        await page.goto('about:blank');
        await abrir(page, ruta(v.capitulo, v.variante, modoCaso));
        await page.evaluate(() => sessionStorage.clear());
        const momentos = [await huella(page, v)];
        for (let i = 0; i < v.pausa; i += 1) await page.keyboard.press('ArrowRight');
        expect(await cursor(page)).toBe(v.pausa);
        momentos.push(await huella(page, v));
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
    await expect(principal(page)).toBeEnabled();
    await expect(principal(page)).not.toHaveText(/Programa (terminado|detenido)|Ejecutar/);
  });

  test(`una sola pregunta, arriba, y cambia en p*: ${v.nombre}`, async ({ page }) => {
    for (const modoCaso of ['presentacion', 'exploracion']) {
      await page.goto('about:blank');
      await abrir(page, ruta(v.capitulo, v.variante, modoCaso));
      await expect(pregunta(page)).toHaveCount(1);
      await expect(pregunta(page), `${modoCaso}: consigna`).toHaveText(v.consigna);
      await expect(region(page, 'Pregunta').locator('.pregunta-vigente')).toHaveCount(1);
      await paso(page).fill(String(v.pausa));
      await expect(pregunta(page), `${modoCaso}: en p*`).toHaveText(v.pregunta);
      await expect(page.getByText(v.pregunta, { exact: true }), 'una sola vez a la vista').toHaveCount(1);
      await expect(page.locator('.panel-fase'), 'no se repite en el panel').not.toContainText(v.pregunta);
    }
    await page.goto('about:blank');
    await abrir(page, evaluacion(v.capitulo, v.version));
    await expect(pregunta(page), 'autoevaluación: siempre la pregunta').toHaveText(v.pregunta);
    await expect(page.getByText(v.consigna)).toHaveCount(0);
  });

  test(`Ayuda y ayuda docente en p* no dicen el resultado: ${v.nombre}`, async ({ page }) => {
    await abrir(page, ruta(v.capitulo, v.variante));
    await paso(page).fill(String(v.pausa));
    for (const nombre of ['Ayuda', 'Ayuda docente']) {
      await boton(page, nombre).click();
      if (nombre === 'Ayuda docente') expect.soft(await panel(page).innerText(), nombre).not.toMatch(RESULTADOS);
      else await sinAmpliacion(page, v);
      await cerrar(page);
    }
    await paso(page).fill(String(v.pausa + 1));
    await boton(page, 'Ayuda').click();
    await expect(panel(page)).toContainText(/error frecuente/i);
    await expect(panel(page)).toContainText(/ejemplo/i);
    await expect(panel(page)).toContainText(/glosario/i);
  });

  test(`en Estudiar, la Ayuda completa llega al resolver: ${v.nombre}`, async ({ page }) => {
    await abrir(page, ruta(v.capitulo, v.variante, 'exploracion'));
    for (let i = 0; i < v.pausa; i += 1) await page.keyboard.press('ArrowRight');
    await boton(page, 'Ayuda').click();
    await sinAmpliacion(page, v);
    await cerrar(page);
    await revelar(page);
    await boton(page, 'Ayuda').click();
    await expect(panel(page)).toContainText(/error frecuente/i);
    await expect(panel(page)).toContainText(/glosario/i);
    await expect(opciones(page)).toHaveCount(0);
  });
}

for (const v of VARIANTES.filter((x) => x.capitulo !== 'tipos')) {
  test(`rótulos negativos solo tras L3, sin mover las celdas: ${v.nombre}`, async ({ page }) => {
    await abrir(page, ruta(v.capitulo, v.variante, 'presentacion'));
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
