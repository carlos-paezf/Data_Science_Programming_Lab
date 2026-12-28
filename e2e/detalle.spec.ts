// El dibujo de cada transformación contra valores escritos aquí, no tomados del motor.
import { casos1, expect, paso, ruta, test, abrir, region, sinPausa } from './apoyo';

test('repetición: tres bloques y el resultado', async ({ page }) => {
  await abrir(page, ruta('tipos', 'texto'));
  await paso(page).fill('2');
  await expect(page.locator('[data-bloque]')).toHaveText(["'7'", "'7'", "'7'"]);
  await expect(page.locator('.bloque.resultado')).toHaveText("'777'");
  await expect(page.locator('.transformacion')).toContainText("'7' * 3");
});

test('conversión: texto, entero, factor y producto; la inválida no produce número', async ({ page }) => {
  await abrir(page, ruta('tipos', 'entero'));
  await paso(page).fill('2');
  await expect(page.locator('.transformacion .bloque')).toHaveText(["'7'", '7', '21']);
  await expect(page.locator('.transformacion')).toContainText('× 3 =');
  await page.goto('about:blank');
  await abrir(page, ruta('tipos', 'invalido'));
  await paso(page).fill('2');
  await expect(page.locator('.transformacion .bloque')).toHaveText(["'7x'"]);
  await expect(page.locator('.transformacion')).toContainText('no es un entero');
});

/** Celdas (lista + posición) que cumplen un selector o contienen un texto. */
const celdas = (els: Element[], { selector, texto }: { selector?: string; texto?: string }) =>
  els
    .filter((e) => (selector ? e.matches(selector) : e.textContent!.includes(texto!)))
    .map((e) => `${e.closest('[data-lista]')!.getAttribute('data-lista')}${e.getAttribute('data-celda')}`);

for (const [capitulo, variante, p, lee, cambio] of [
  ['indices', 'ultimo', 3, ['A2'], []],
  ['indices', 'primero', 3, ['A0'], []],
  ['indices', 'fuera', 3, [], []],
  ['indices', 'vacia', 3, [], []],
  ['referencias', 'alias', 3, [], ['A1']],
  ['referencias', 'copia', 3, [], ['B1']],
  ['referencias', 'alias-fuera', 3, [], []],
  ['referencias', 'copia-fuera', 3, [], []],
] as const) {
  test(`celda resaltada y «cambió»: ${capitulo}/${variante}`, async ({ page }) => {
    await abrir(page, ruta(capitulo, variante));
    await paso(page).fill(String(p));
    const todas = page.locator('[data-lista] [data-celda]');
    expect(await todas.evaluateAll(celdas, { selector: '.lee' }), 'celda leída').toEqual(lee);
    expect(await todas.evaluateAll(celdas, { selector: '.cambio' }), 'celda escrita').toEqual(cambio);
    expect(await todas.evaluateAll(celdas, { texto: 'cambió 1 → 0' }), 'rótulo «cambió»').toEqual(cambio);
  });
}

// R3b-4: rótulos del diagrama y frase de lectura, escritos a mano a partir de cada programa.
/** `nombre:rótulo` en los nombres, `lista:rótulo` en el título de la lista, `lista+posición:rótulo` en las celdas. */
const asigna = (nombre: string) => [`${nombre}:nuevo`];
const paradas = asigna('paradas');
const cupos = asigna('cupos');
const lecturaIndice = ['paradas:lee', 'i:lee'];
const alias = ['cupos:lee', 'prueba:nuevo', 'A:misma lista'];
const copia = ['cupos:lee', 'prueba:nuevo', 'B:copia de A'];
const escribe = ['prueba:lee'];
const ROTULOS: Record<string, string[][]> = {
  'tipos/texto': [asigna('unidades'), ['unidades:lee', 'resultado:nuevo'], ['resultado:lee']],
  'tipos/entero': [asigna('unidades'), ['unidades:lee', 'resultado:nuevo'], ['resultado:lee']],
  'tipos/invalido': [asigna('unidades'), ['unidades:lee']],
  'indices/ultimo': [paradas, asigna('i'), [...lecturaIndice, 'destino:nuevo', 'A2:lee'], ['destino:lee']],
  'indices/primero': [paradas, asigna('i'), [...lecturaIndice, 'destino:nuevo', 'A0:lee'], ['destino:lee']],
  'indices/fuera': [paradas, asigna('i'), lecturaIndice],
  'indices/vacia': [paradas, asigna('i'), lecturaIndice],
  'referencias/alias': [cupos, alias, escribe, ['cupos:lee']],
  'referencias/copia': [cupos, copia, escribe, ['cupos:lee']],
  'referencias/alias-fuera': [cupos, alias, escribe],
  'referencias/copia-fuera': [cupos, copia, escribe],
};
const LECTURAS: Record<string, RegExp> = {
  'indices/ultimo': /índice -1 cuenta desde el final.*posición 2/,
  'indices/primero': /índice 0 señala la posición 0/,
};

// Tabla escrita para DSP-1. Las señales de las formas nuevas (entrada, posición, vuelta, ámbito) las vigila dsp2.spec.ts.
for (const caso of casos1) {
  test(`rótulos «lee», «nuevo», «misma lista» y «copia de A»: ${caso.nombre}`, async ({ page }) => {
    await abrir(page, ruta(caso.capitulo, caso.variante));
    // En la pausa (fase de pregunta) no se rotula la relación: C1 se comprueba en fugas.spec.ts.
    await sinPausa(page);
    const esperado = ROTULOS[caso.nombre]!;
    expect(esperado).toHaveLength(caso.pasos);
    for (const [i, rotulos] of esperado.entries()) {
      await paso(page).fill(String(i + 1));
      const visibles = await page.locator('[aria-label="Diagrama"] .rotulo').evaluateAll((els) =>
        els
          .map((e) => {
            const celda = e.closest('[data-celda]');
            const lista = e.closest('[data-lista]')?.getAttribute('data-lista');
            const dueno = celda ? `${lista}${celda.getAttribute('data-celda')}` : (e.closest('[data-nombre]')?.getAttribute('data-nombre') ?? lista);
            return `${dueno}:${e.textContent!.trim()}`;
          })
          // La celda escrita tiene su propia comprobación arriba.
          .filter((r) => !r.includes(':cambió')),
      );
      expect.soft(visibles.sort(), `paso ${i + 1}`).toEqual([...rotulos].sort());
    }
    const frase = LECTURAS[caso.nombre];
    if (frase) {
      await paso(page).fill('3');
      await expect(region(page, 'Explicación')).toContainText(frase);
    }
  });
}
