// En p* con la predicción pendiente nada delata el resultado: ni texto, ni árbol accesible, ni atributos, ni
// historial, ni el tamaño de las cajas entre variantes hermanas. En las 11 variantes y en los dos modos con compuerta.
import type { Page } from '@playwright/test';
import { capitulos } from '../src/content';
import { generarTraza } from '../src/domain';
import { abrir, abrirDetalles, BASES, boton, casos, combo, expect, opciones, paso, pasosReferencia, region, reposar, ruta, test } from './apoyo';
import { evaluacion, INDICES_EXPLICADOS, TERMINOS, variante } from './contrato';

/** Texto, atributos y árbol de accesibilidad completos. */
async function volcado(page: Page) {
  const html = await page.evaluate(() => document.documentElement.outerHTML);
  const atributos = await page.evaluate(() =>
    // Las reservas de líneas copian las notas del programa a la vista («copia superficial» no es el id «copia»).
    [...document.querySelectorAll('*')].filter((e) => !e.closest('.par-reservado')).flatMap((e) =>
      // d y viewBox son geometría; href y src de los recursos compilados llevan huellas.
      [...e.attributes].filter((a) => !['d', 'src', 'content'].includes(a.name)).map((a) => `${a.name}=${a.value}`),
    ),
  );
  const cdp = await page.context().newCDPSession(page);
  const { nodes } = await cdp.send('Accessibility.getFullAXTree');
  await cdp.detach();
  const ax = nodes
    .flatMap((n) => [n.name?.value, n.description?.value, n.value?.value, ...(n.properties ?? []).map((p) => p.value.value)])
    .filter((v) => typeof v === 'string' || typeof v === 'number')
    .join('\n');
  return { html, atributos, ax, url: page.url(), titulo: await page.title() };
}

const escapar = (s: string) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

/** Lo que revela algo, visto desde el paso `p` de una predicción pendiente. */
function prohibidos(capituloId: string, p: number, enEvaluacion: boolean) {
  const c = capitulos.find((x) => x.id === capituloId)!;
  const textos: [string, string][] = [
    ['regla', c.ampliacion.regla],
    ['error frecuente', c.ampliacion.errorFrecuente],
    ['ejemplo', c.ampliacion.ejemplo],
    ...c.ayudaDocente.map((t): [string, string] => ['ayuda docente', t]),
    ...Object.values(INDICES_EXPLICADOS).map((t): [string, string] => ['índice explicado', t]),
  ];
  for (const v of c.variantes) {
    // En Estudiar el selector nombra las variantes; en autoevaluación, solo «Versión N».
    if (enEvaluacion) textos.push(['etiqueta real', v.etiqueta]);
    textos.push(['propósito', v.proposito], ['justificación', v.prediccion.justificacion], ['comprobación', v.prediccion.comprobacion]);
    textos.push(['idea clave', v.cierre.idea], ['reto', v.transferencia.pregunta]);
    textos.push(...v.prediccion.opciones.map((o): [string, string] => ['comentario de opción', o.explicacion]));
    generarTraza(c.id, v.id).pasos.forEach(({ operacion }, i) => {
      // Antes de p*, Estudiar cuenta lo ya ejecutado; en p* pendiente y en autoevaluación, nada.
      if (!enEvaluacion && i < p - 1) return;
      const n = operacion.narracion;
      for (const t of [n.ocurrio, n.porque, n.cambio, n.siguiente, n.frase]) textos.push(['narración', t]);
      textos.push(['acción', operacion.accion]);
      if (operacion.cambio) textos.push(['cambio', operacion.cambio]);
    });
  }
  return textos;
}

async function sinFugas(page: Page, capituloId: string, varianteId: string, p: number, enEvaluacion: boolean) {
  const capitulo = capitulos.find((c) => c.id === capituloId)!;
  const v_ = capitulo.variantes.find((v) => v.id === varianteId)!;
  const v = await volcado(page);
  // Lo que el contrato declara visible puede coincidir literalmente con un texto reservado.
  const permitido = [
    capitulo.titulo, capitulo.objetivo, capitulo.situacion, v_.consigna, v_.prediccion.pregunta,
    ...v_.prediccion.pistas,
    ...capitulo.terminos.map((t) => t.definicion),
    ...v_.prediccion.opciones.map((o) => o.texto),
    // Datos de entrada de todas las hermanas: el alto se reserva con ellos y ninguno es un resultado.
    ...capitulo.variantes.flatMap((x) => x.datosPrevistos.map((d) => `${d.nombre} = ${d.texto}`)),
  ].join('\n');
  const fugas = prohibidos(capituloId, p, enEvaluacion)
    .filter(([, t]) => t && !permitido.includes(t))
    .filter(([, t]) => v.html.includes(escapar(t)) || v.ax.includes(t))
    .map(([clase, t]) => `${clase}: ${t}`);
  expect([...new Set(fugas)], `fugas en ${capituloId}/${varianteId} paso ${p}`).toEqual([]);
  expect(v.html).not.toMatch(/class="[^"]*\b(correcta|incorrecta)\b|Correcta\.|No es correcta|Excepción del programa|Respuesta:|Elegiste:/);
  expect(v.ax).not.toMatch(/Correcta\.|Respuesta:|list index|list assignment|invalid literal/);
  if (enEvaluacion) {
    const ids = capitulo.variantes.map((x) => x.id);
    const conId = v.atributos
      // Los botones de términos son neutrales y algunos nombran «texto» o «entero».
      .filter((a) => !a.includes('¿Qué significa'))
      .filter((a) => ids.some((id) => new RegExp(`(^|[^\\p{L}])${id}($|[^\\p{L}])`, 'u').test(a.slice(a.indexOf('=') + 1))));
    expect(conId, 'atributos con Variante.id').toEqual([]);
    expect(v.url).toMatch(/#\/caso\/[a-z]+\?modo=evaluacion&v=\d\d$/);
    expect(v.titulo).toBe(`${capitulo.titulo} · Data Science Programming Lab`);
    await expect(page.locator('summary').filter({ hasText: /^Ver detalles/ }), 'detalles en autoevaluación pendiente').toHaveCount(0);
  }
}

/** El diagrama muestra exactamente la evidencia del paso p (referencia CPython) y no rotula la respuesta (C1). */
async function evidencia(page: Page, capitulo: string, v: string, p: number) {
  const r = pasosReferencia(capitulo, v)[p - 1];
  await expect(page.locator('[data-nombre] .identificador')).toHaveText((r?.nombres ?? []).map((n) => n.nombre));
  await expect(page.locator('path[data-flecha]')).toHaveCount((r?.nombres ?? []).filter((n) => n.tipo === 'list').length);
  await expect(region(page, 'Diagrama')).not.toContainText(/mismo objeto|copia de A|cambió/);
  await expect(page.locator('[aria-label="Salida"] pre')).toHaveCount(0);
}

for (const caso of casos) {
  test(`Estudiar en p* pendiente sin fugas: ${caso.nombre}`, { tag: '@critico' }, async ({ page }) => {
    await abrir(page, ruta(caso.capitulo, caso.variante, 'exploracion'));
    for (let i = 0; i < caso.pausa; i += 1) await page.keyboard.press('ArrowRight');
    await expect(paso(page)).toHaveValue(String(caso.pausa));
    await expect(opciones(page)).toBeVisible();
    await evidencia(page, caso.capitulo, caso.variante, caso.pausa);
    await sinFugas(page, caso.capitulo, caso.variante, caso.pausa, false);

    // La compuerta: → no hace nada, «Reproducir» está inhabilitado y el deslizador no pasa de p*.
    await page.keyboard.press('ArrowRight');
    await expect(boton(page, 'Reproducir')).toHaveAttribute('aria-disabled', 'true');
    await paso(page).fill(String(caso.codigo.length));
    await expect(paso(page)).toHaveValue(String(caso.pausa));
    await expect(opciones(page).getByRole('radio', { checked: true })).toHaveCount(0);

    // Historial: solo la sentencia; sin contadores ni columna de cambio.
    await abrirDetalles(page);
    const filas = region(page, 'Historial').getByRole('listitem');
    expect((await filas.allInnerTexts()).map((t) => t.replace(/\s+/g, ' ').trim())).toEqual(
      // D3: «línea N», nunca «LN».
      caso.codigo.slice(0, caso.pausa).map((c, i) => expect.stringMatching(new RegExp(`^[Ll]ínea ${i + 1}\\W+${c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`))),
    );
    await expect(page.locator('[data-metrica]')).toHaveCount(0);
    await expect(region(page, 'Antes y después').getByRole('columnheader', { name: /cambio/i })).toHaveCount(0);
    await sinFugas(page, caso.capitulo, caso.variante, caso.pausa, false);
  });

  test(`autoevaluación sin fugas del paso p* al 0: ${caso.nombre}`, { tag: '@critico' }, async ({ page }) => {
    const v = variante(caso.nombre);
    await abrir(page, evaluacion(v.capitulo, v.version));
    for (let i = 0; i < v.pausa; i += 1) await page.keyboard.press('ArrowRight');
    for (let p = v.pausa; p >= 0; p -= 1) {
      await expect(paso(page)).toHaveValue(String(p));
      await evidencia(page, v.capitulo, v.variante, p);
      await sinFugas(page, v.capitulo, v.variante, p, true);
      if (p) await boton(page, 'Retroceder').click();
    }
    await expect(combo(page, 'Variante').locator('option:checked')).toHaveText(v.neutra);
    // Los términos son los del contrato, iguales en todas las variantes del capítulo.
    for (const t of TERMINOS[v.capitulo].filter((x) => !['int()', '*', 'copy()', 'i'].includes(x))) {
      await expect(page.getByRole('button', { name: `¿Qué significa «${t}»?` }), t).toHaveCount(1);
    }
  });
}

test('Presentación en la pausa tampoco rotula «mismo objeto» ni «copia de A» (C1)', async ({ page }) => {
  for (const v of ['alias', 'copia', 'alias-fuera', 'copia-fuera']) {
    await page.goto('about:blank');
    await abrir(page, ruta('referencias', v));
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await expect(region(page, 'Predicción')).toContainText('Comenta tu respuesta antes de ejecutar la línea 3');
    await expect(opciones(page)).toHaveCount(0);
    await expect(region(page, 'Diagrama'), v).not.toContainText(/mismo objeto|copia de A/);
  }
});

/** Variantes cuyo programa solo difiere en los datos. tipos/texto tiene otro código y queda fuera. */
const HERMANAS = [
  ['tipos/invalido', 'tipos/entero'],
  ['indices/ultimo', 'indices/fuera', 'indices/primero', 'indices/vacia'],
  ['referencias/alias', 'referencias/alias-fuera'],
  ['referencias/copia', 'referencias/copia-fuera'],
];
/** DOM sin lo propio del programa: código, datos, enunciados, opciones y geometría de las flechas. */
const estructura = (page: Page, conDiagrama: boolean, sinReserva: boolean) =>
  page.locator('#root').evaluate((raiz, [diagrama, reserva]) => {
    const copia = raiz.cloneNode(true) as Element;
    // `paradas = []` no es `paradas = [..]`: la reserva de líneas copia el código que ya está a la vista.
    if (reserva) copia.querySelectorAll('.par-reservado [data-hueco]').forEach((e) => e.removeAttribute('data-hueco'));
    const fuera = ['code', '.pregunta-vigente', '[role="radiogroup"]', '.sr-only', '.previstos', 'option', 'svg.flechas'];
    if (!diagrama) fuera.push('.lienzo');
    copia.querySelectorAll(fuera.join(',')).forEach((e) => e.replaceChildren());
    copia.querySelectorAll('*').forEach((e) => {
      for (const a of [...e.attributes]) {
        if (['id', 'for', 'style', 'd', 'value', 'href', 'max', 'name', 'aria-describedby', 'aria-labelledby', 'aria-controls'].includes(a.name)) e.removeAttribute(a.name);
      }
    });
    // Solo se neutralizan los datos citados y los números; las palabras se comparan.
    const neutro = (t: string) => t.replace(/(["'])[^"']*\1/g, 'S').replace(/-?\d+/g, 'N');
    const textos = document.createTreeWalker(copia, NodeFilter.SHOW_TEXT);
    while (textos.nextNode()) textos.currentNode.textContent = neutro(textos.currentNode.textContent!);
    copia.querySelectorAll('*').forEach((e) => {
      if (e instanceof SVGElement) return;
      for (const a of [...e.attributes]) if (a.name !== 'class') e.setAttribute(a.name, neutro(a.value));
    });
    return copia.innerHTML.replace(/></g, '>\n<').split('\n');
  }, [conDiagrama, sinReserva] as const);
/** Cajas reservadas: no dependen de qué variante hermana se ve. */
const cajas = (page: Page) =>
  page.evaluate(() =>
    Object.fromEntries(
      [...document.querySelectorAll('[aria-label="Pregunta"], [data-linea], [aria-label="Diagrama"], [aria-label="Salida"], .principal')].map((e, i) => {
        const r = e.getBoundingClientRect();
        return [`${i} ${e.getAttribute('aria-label') ?? e.getAttribute('data-linea') ?? 'principal'}`, [r.width, r.height].map((n) => Math.round(n))];
      }),
    ),
  );
const diferencias = (a: string[], b: string[]) => {
  const out: string[] = [];
  for (let i = 0; i < Math.max(a.length, b.length) && out.length < 4; i += 1) if (a[i] !== b[i]) out.push(`${a[i]}  ≠  ${b[i]}`);
  return out;
};

async function llevar(page: Page, nombre: string, modoCaso: 'exploracion' | 'evaluacion', enPausa: boolean, base = '') {
  const v = variante(nombre);
  await page.goto('about:blank');
  await abrir(page, modoCaso === 'evaluacion' ? evaluacion(v.capitulo, v.version, base) : ruta(v.capitulo, v.variante, modoCaso, base));
  for (let i = 0; enPausa && i < v.pausa; i += 1) await page.keyboard.press('ArrowRight');
  // D5: la autoevaluación abre en p*; el paso 0 se alcanza repasando hacia atrás.
  if (!enPausa && modoCaso === 'evaluacion') await paso(page).fill('0');
  await expect(paso(page)).toHaveValue(String(enPausa ? v.pausa : 0));
  await reposar(page);
  await page.evaluate(() => sessionStorage.clear());
}

for (const base of BASES) {
  for (const modoCaso of ['exploracion', 'evaluacion'] as const) {
    for (const enPausa of [false, true]) {
      test(`${base ? 'subruta' : 'raíz'}: el DOM no distingue hermanas (${modoCaso}, ${enPausa ? 'pausa' : 'paso 0'})`, { tag: '@critico' }, async ({ page }) => {
        for (const [primera, ...resto] of HERMANAS) {
          await llevar(page, primera!, modoCaso, enPausa, base);
          const patron = await estructura(page, !enPausa, false);
          const patronSinReserva = await estructura(page, !enPausa, true);
          for (const otra of resto) {
            await llevar(page, otra, modoCaso, enPausa, base);
            const vacia = otra === 'indices/vacia';
            expect.soft(diferencias(vacia ? patronSinReserva : patron, await estructura(page, !enPausa, vacia)), `${primera} / ${otra}`).toEqual([]);
          }
        }
      });
    }
  }
}

// Alto del bloque de datos de entrada, que repite a la vista lo que dice el código.
const altoDatos = (page: Page) => page.evaluate(() => document.querySelector('.zona-pregunta .contexto')?.getBoundingClientRect().height ?? 0);

for (const [ancho, alto] of [[1280, 720], [390, 844], [320, 640]] as const) {
  for (const modoCaso of ['exploracion', 'evaluacion'] as const) {
    test(`las cajas miden igual entre hermanas (${modoCaso}, ${ancho}px)`, async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: alto });
      for (const [primera, ...resto] of HERMANAS) {
        for (const enPausa of [false, true]) {
          await llevar(page, primera!, modoCaso, enPausa);
          const patron = await cajas(page);
          const datos = await altoDatos(page);
          for (const otra of resto) {
            await llevar(page, otra, modoCaso, enPausa);
            const obtenido = await cajas(page);
            const esperado = { ...patron };
            // La línea 1 de la lista vacía es más corta a la vista; las demás cajas siguen iguales.
            // Su diferencia de alto puede trasladarse, exacta, a la columna del diagrama; nada más.
            if (otra === 'indices/vacia') {
              const l1 = Object.keys(esperado).find((k) => k.endsWith(' L1'))!;
              const delta = esperado[l1]![1]! - obtenido[l1]![1]!;
              const d = Object.keys(esperado).find((k) => k.endsWith(' Diagrama'))!;
              if (Math.abs(esperado[d]![1]! - obtenido[d]![1]! - delta) <= 1) obtenido[d] = esperado[d]!;
              delete esperado[l1], delete obtenido[l1];
              // «paradas = []» también acorta los datos de entrada: la pregunta difiere justo en eso.
              const q = Object.keys(esperado).find((k) => k.endsWith(' Pregunta'));
              if (q && Math.abs(esperado[q]![1]! - obtenido[q]![1]! - (datos - (await altoDatos(page)))) <= 1) obtenido[q] = [obtenido[q]![0]!, esperado[q]![1]!];
            }
            expect.soft(obtenido, `${primera} / ${otra}, ${enPausa ? 'pausa' : 'paso 0'}`).toEqual(esperado);
          }
        }
      }
    });
  }
}
