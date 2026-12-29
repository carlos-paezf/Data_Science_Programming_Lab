// Nada ajeno al código distingue éxito de fallo antes de responder; una pregunta por momento.
import type { Page } from '@playwright/test';
import { abrir, boton, cerrar, combo, cursor, expect, maximoPresentacion, objetivo, opciones, panel, paso, principal, pregunta, region, revelar, ruta, test, contadorDe, pasosReferencia } from './apoyo';
import { glosario } from '../src/content';
import { capituloDe, lineaDeIndice, varianteDe } from './contenido';
import { evaluacion, VARIANTES, VARIANTES_BANCO, variante } from './contrato';

const EXITO_FALLO = [
  ['tipos/entero', 'tipos/invalido'],
  ['tipos/texto', 'tipos/invalido'],
  ['indices/ultimo', 'indices/fuera'],
  ['indices/primero', 'indices/vacia'],
  ['referencias/alias', 'referencias/alias-fuera'],
  ['referencias/copia', 'referencias/copia-fuera'],
] as const;
const AVISOS = /IndexError|ValueError|TypeError|KeyError|excepci[oó]n|se detiene|fuera de (su )?rango|no es un entero/i;
// Los resultados literales valen solo para su caso: otro puede escribir 21 en sus datos.
const LITERALES: Partial<Record<string, RegExp>> = { tipos: /'?777'?|\b21\b/, referencias: /\[2, ?0, ?3\]/ };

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
  const c = capituloDe(v.capitulo);
  const neutras = c.terminos.map((t) => t.definicion);
  const texto = await panel(page).textContent();
  const prohibidos = [
    c.ampliacion.regla, c.ampliacion.errorFrecuente, c.ampliacion.ejemplo,
    varianteDe(v.capitulo, v.variante).prediccion.justificacion,
    // Una definición del caso puede empezar igual que la del glosario: lo que dice el término propio está permitido.
    ...glosario.map((g) => g.definicion).filter((d) => !neutras.some((n) => n.includes(d))),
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
      const huellas: Awaited<ReturnType<typeof huella>>[][] = [];
      for (const v of [a, b]) {
        await page.goto('about:blank');
        await abrir(page, ruta(v.capitulo, v.variante, modoCaso));
        await page.evaluate(() => sessionStorage.clear());
        const momentos = [await huella(page, v)];
        for (let i = 0; i < v.pausa; i += 1) await page.keyboard.press('ArrowRight');
        expect(await cursor(page)).toBe(v.pausa);
        momentos.push(await huella(page, v));
        for (const patron of [AVISOS, LITERALES[v.capitulo]])
          if (patron) expect(momentos.at(-1)!.anuncio, 'el anuncio no dice el resultado').not.toMatch(patron);
        huellas.push(momentos);
      }
      // DSP-2.1: en Presentación el anuncio explica cada paso con sus datos y no hay predicción que proteger. Se exige
      // que no anuncie el desenlace (arriba) y que los controles no lo delaten.
      const comparable = (m: typeof huellas) => (modoCaso === 'presentacion' ? m.map((x) => x.map(({ anuncio: _, ...resto }) => resto)) : m);
      expect(comparable(huellas)[1]).toEqual(comparable(huellas)[0]);
    });
  }
}

for (const v of [...VARIANTES, ...VARIANTES_BANCO]) {
  test(`contador y salto al final: ${v.nombre}`, async ({ page }) => {
    await abrir(page, ruta(v.capitulo, v.variante));
    const maximo = maximoPresentacion(v);
    await expect(paso(page)).toHaveAttribute('max', String(maximo));
    await expect(paso(page)).toHaveAttribute('aria-valuetext', contadorDe(v, 0));
    await expect(page.getByText(contadorDe(v, 0), { exact: true })).toBeVisible();
    await paso(page).fill(String(maximo));
    await expect(paso(page)).toHaveValue(String(v.pasos));
    await expect(paso(page)).toHaveAttribute('aria-valuetext', contadorDe(v, v.pasos));
    await expect(page.getByText(contadorDe(v, v.pasos), { exact: true })).toBeVisible();
    await expect(principal(page)).toBeEnabled();
    await expect(principal(page)).not.toHaveText(/Programa (terminado|detenido)|Ejecutar/);
  });

  test(`un solo enunciado arriba; la pregunta solo en la práctica y cambia en p*: ${v.nombre}`, async ({ page }) => {
    const proposito = varianteDe(v.capitulo, v.variante).proposito;
    await abrir(page, ruta(v.capitulo, v.variante));
    for (const p of [0, v.pausa]) {
      await paso(page).fill(String(p));
      await expect(objetivo(page)).toContainText(proposito);
      await expect(page.getByText(proposito, { exact: true }).filter({ visible: true }), 'una sola vez a la vista').toHaveCount(1);
      await expect(page.locator('.panel-fase'), 'no se repite en el panel').not.toContainText(proposito);
      await expect(page.getByText(v.pregunta, { exact: true })).toHaveCount(0);
      await expect(page.getByText(v.consigna, { exact: true })).toHaveCount(0);
    }
    await page.goto('about:blank');
    await abrir(page, ruta(v.capitulo, v.variante, 'exploracion'));
    await expect(pregunta(page)).toHaveCount(1);
    await expect(pregunta(page), 'consigna').toHaveText(v.consigna);
    await expect(region(page, 'Pregunta').locator('.pregunta-vigente')).toHaveCount(1);
    await paso(page).fill(String(v.pausa));
    await expect(pregunta(page), 'en p*').toHaveText(v.pregunta);
    await expect(page.getByText(v.pregunta, { exact: true }), 'una sola vez a la vista').toHaveCount(1);
    await expect(page.locator('.panel-fase'), 'no se repite en el panel').not.toContainText(v.pregunta);
    await page.goto('about:blank');
    await abrir(page, evaluacion(v.capitulo, v.version));
    await expect(pregunta(page), 'autoevaluación: siempre la pregunta').toHaveText(v.pregunta);
    await expect(page.getByText(v.consigna)).toHaveCount(0);
  });

  test(`Presentación: la ayuda docente no dice el resultado y la Ayuda no cambia al cruzar p*: ${v.nombre}`, async ({ page }) => {
    await abrir(page, ruta(v.capitulo, v.variante));
    await paso(page).fill(String(v.pausa));
    await boton(page, 'Ayuda docente').click();
    const dicho = await panel(page).innerText();
    for (const patron of [AVISOS, LITERALES[v.capitulo]]) if (patron) expect.soft(dicho, 'Ayuda docente').not.toMatch(patron);
    await cerrar(page);
    const ayuda = async () => {
      await boton(page, 'Ayuda').click();
      await expect(panel(page)).toContainText(/error frecuente/i);
      await expect(panel(page)).toContainText(/ejemplo/i);
      await expect(panel(page)).toContainText(/glosario/i);
      const texto = await panel(page).innerText();
      await cerrar(page);
      return texto;
    };
    const enElPunto = await ayuda();
    await paso(page).fill(String(v.pausa + 1));
    expect(await ayuda()).toBe(enElPunto);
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
    await expect(panel(page)).toContainText(/ejemplo/i);
    await expect(panel(page)).toContainText(/glosario/i);
    await expect(opciones(page)).toHaveCount(0);
  });
}

// Solo las listas a las que el programa accede por índice tienen índices negativos.
for (const v of [...VARIANTES, ...VARIANTES_BANCO].filter((x) => lineaDeIndice(x.capitulo, x.variante) > 0)) {
  test(`rótulos negativos solo tras el acceso por índice, sin mover las celdas: ${v.nombre}`, async ({ page }) => {
    const acceso = v.visitas.findIndex((x) => x.linea === lineaDeIndice(v.capitulo, v.variante)) + 1;
    await abrir(page, ruta(v.capitulo, v.variante, 'presentacion'));
    const diagrama = region(page, 'Diagrama');
    const celdas = diagrama.locator('[data-celda]:not([data-celda="fantasma"])');
    const negativos = () => diagrama.locator('[data-celda]:not([data-celda="fantasma"])').evaluateAll((els) =>
      // Solo los rótulos de posición: un elemento negativo de la lista no es un índice.
      els.flatMap((e) => [...e.querySelectorAll('.pos, .pos *')])
        .filter((e) => /^[-−]\d+$/.test(e.textContent!.trim()) && e.checkVisibility({ visibilityProperty: true, opacityProperty: true })).length,
    );
    const cajas = () => celdas.evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return [r.width, r.height].map(Math.round).join('×'); }));
    const descripcion = diagrama.locator('p.sr-only');
    // La lista más corta que CPython ve en el paso del acceso: cada una rotula al menos sus posiciones.
    const n = Math.min(...Object.values(pasosReferencia(v.capitulo, v.variante)[acceso - 1]!.listas).map((l) => l.elementos.length));
    // Como los dice `describirEstado`, «índice 0 o -3»: el valor de una variable negativa no es un rótulo.
    const negativo = (hasta: number) => new RegExp(`\\d o [-−](${Array.from({ length: hasta - 1 }, (_, i) => i + 2).join('|')})\\b`);
    for (let p = 1; p < acceso; p += 1) {
      await paso(page).fill(String(p));
      expect(await negativos(), `L${p}`).toBe(0);
      if (n > 1) expect(await descripcion.innerText()).not.toMatch(negativo(n));
    }
    const antes = await cajas();
    await paso(page).fill(String(acceso));
    expect(await negativos(), 'en el acceso').toBeGreaterThanOrEqual(n);
    if (n) {
      expect(await descripcion.innerText()).toContain(`${n}`);
      expect(await descripcion.innerText()).toMatch(new RegExp(`\\d o [-−]${n}\\b`));
      expect((await cajas()).slice(0, antes.length), 'el espacio estaba reservado').toEqual(antes);
    }
    await paso(page).fill(String(acceso - 1));
    expect(await negativos(), 'al retroceder').toBe(0);
    await expect(opciones(page)).toHaveCount(0);
  });
}
