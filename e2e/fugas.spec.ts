// En p* con la predicción pendiente nada delata el resultado: ni texto, ni árbol accesible, ni atributos, ni
// historial, ni el tamaño de las cajas entre variantes hermanas. En las 31 variantes y en los dos modos con compuerta.
import type { Page } from '@playwright/test';
import { abrir, abrirDetalles, BASES, boton, combo, esDelBanco, esperarSalida, expect, hermanadas, opciones, paso, pasosReferencia, ponerModo, region, reposar, ruta, test, todos, casos1, maximoPendiente } from './apoyo';
import { capituloDe, trazaDe } from './contenido';
import { evaluacion, INDICES_EXPLICADOS, terminosDe, variante } from './contrato';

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
  const c = capituloDe(capituloId);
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
    trazaDe(c.id, v.id).pasos.forEach(({ operacion }, i) => {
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
  const capitulo = capituloDe(capituloId);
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
  // Si el paso p es una llamada, el anuncio de la pregunta dice que la línea espera, como «Se ejecutó la línea N.»
  // en las demás formas (diseno-2 R5). Se permite esa frase y ninguna otra de la narración; no nombra ningún valor.
  const operacion = trazaDe(capituloId, varianteId).pasos[p - 1]?.operacion;
  const llamada = operacion?.detalle.clase === 'llamar' ? operacion.narracion.ocurrio : null;
  if (llamada) {
    expect(llamada).toMatch(/^La línea \d+ llamó a \w+\(\) y espera su resultado\.$/);
    await expect(page.locator('p.sr-only[aria-live]').filter({ hasText: llamada })).toHaveText(`${llamada} ${v_.prediccion.pregunta}`);
  }
  // Igual con el registro que el ciclo acaba de tomar: la franja lo muestra con la condición todavía sin evaluar.
  // Los registros de vueltas anteriores, al repasar hacia atrás, son datos de entrada ya visibles.
  const leidos = new Set(trazaDe(capituloId, varianteId).pasos.flatMap(({ operacion: o }) => (o.detalle.clase === 'tomar' ? [o.cambio] : [])));
  const conCondicion = todos.find((c) => c.nombre === `${capituloId}/${varianteId}`)!.codigo.some((l) => l.trimStart().startsWith('if '));
  if (operacion?.detalle.clase === 'tomar' && conCondicion) await expect(region(page, 'Diagrama')).toContainText(/Condición.*sin evaluar/s);
  const fugas = prohibidos(capituloId, p, enEvaluacion)
    .filter(([clase, t]) => t !== llamada && !(clase === 'cambio' && leidos.has(t)))
    .filter(([, t]) => t && !permitido.includes(t))
    .filter(([, t]) => v.html.includes(escapar(t)) || v.ax.includes(t))
    .map(([clase, t]) => `${clase}: ${t}`);
  expect([...new Set(fugas)], `fugas en ${capituloId}/${varianteId} paso ${p}`).toEqual([]);
  expect(v.html).not.toMatch(/class="[^"]*\b(correcta|incorrecta)\b|Correcta\.|No es correcta|Excepción del programa|Respuesta:|Elegiste:/);
  expect(v.ax).not.toMatch(/Correcta\.|Respuesta:|list index|list assignment|invalid literal|tuple index/);
  // Ningún nombre de error, salvo el botón de su propio término, que se ofrece igual en todas las variantes.
  const errores = capitulo.terminos.map((t) => t.termino).filter((t) => /Error$/.test(t));
  const sinSusTerminos = v.ax.split('\n').filter((l) => !errores.some((e) => l === e || l === `¿Qué significa «${e}»?`)).join('\n');
  // Las opciones quedan fuera: ofrecen todos los resultados, también los errores. El árbol accesible parte cada una en
  // varios textos, así que se aparta cada trozo suyo; un nombre de error suelto, sin más palabras, sigue contando.
  const llano = (s: string) => s.replace(/\s+/g, ' ').trim();
  const deOpciones = v_.prediccion.opciones.map((o) => llano(o.texto));
  const sinOpciones = sinSusTerminos.split('\n').filter((l) => !(!/^\w+Error$/.test(llano(l)) && deOpciones.some((o) => o.includes(llano(l))))).join('\n');
  expect(sinOpciones).not.toMatch(/\b\w+Error\b/);
  if (enEvaluacion) {
    const ids = capitulo.variantes.map((x) => x.id);
    // El medidor de términos lleva cada nombre en `data-hueco`. Solo se admite el de un término que se ofrece igual en
    // todas las variantes: no distingue cuál se está viendo, aunque el id de una coincida con parte de él.
    const comunes = ids.map((x) => terminosDe(capitulo.id, x)).reduce((a, b) => a.filter((t) => b.includes(t)));
    const conId = v.atributos
      // Los botones de términos son neutrales y algunos nombran «texto» o «entero».
      .filter((a) => !a.includes('¿Qué significa'))
      .filter((a) => !comunes.some((t) => a === `data-hueco=${t}`))
      // Clase de estilo genérica de «aún no hay nada», presente en todo capítulo; coincide con el id «sin-datos».
      .filter((a) => a !== 'class=sin-datos')
      .filter((a) => ids.some((id) => new RegExp(`(^|[^\\p{L}])${id}($|[^\\p{L}])`, 'u').test(a.slice(a.indexOf('=') + 1))));
    expect(conId, 'atributos con Variante.id').toEqual([]);
    expect(v.url).toMatch(/#\/caso\/[^/?]+\?modo=evaluacion&v=\d\d$/);
    expect(v.titulo).toBe(`${capitulo.titulo} · Data Science Programming Lab`);
    await expect(page.locator('summary').filter({ hasText: /^Ver detalles/ }), 'detalles en autoevaluación pendiente').toHaveCount(0);
  }
}

/** El diagrama muestra exactamente la evidencia del paso p (referencia CPython) y no rotula la respuesta (C1). */
async function evidencia(page: Page, capitulo: string, v: string, p: number) {
  const r = pasosReferencia(capitulo, v)[p - 1];
  const nombres = [...(r?.nombres ?? []), ...(r?.local?.nombres ?? [])] as { nombre: string; lista?: string; tupla?: string; diccionario?: string; dato?: string }[];
  // Las formas de DSP-1 dibujan los nombres en orden de creación; las compuestas, cada uno en su sitio reservado.
  if (casos1.some((c) => c.capitulo === capitulo))
    await expect(page.locator('[data-nombre] .identificador')).toHaveText(nombres.map((n) => n.nombre));
  else await expect.poll(async () => (await page.locator('[data-nombre] .identificador').allInnerTexts()).sort()).toEqual(nombres.map((n) => n.nombre).sort());
  const conObjeto = nombres.filter((n) => n.lista ?? n.tupla ?? n.diccionario ?? n.dato);
  // Con arreglos y tablas no hay flechas: cada nombre rotula el objeto al que llega.
  if (await page.locator('.lienzo.datos').count()) {
    await expect(page.locator('path[data-flecha]')).toHaveCount(0);
    for (const n of conObjeto) await expect(page.locator(`[data-objeto="${n.lista ?? n.dato}"] [data-nombre="${n.nombre}"]`)).toHaveCount(1);
  } else await expect(page.locator('path[data-flecha]')).toHaveCount(conObjeto.length);
  await expect(region(page, 'Diagrama')).not.toContainText(/misma lista|copia de A|cambió/);
  // «recibe» rotula el nombre al que el ciclo vuelve a dar un valor en el paso ya ejecutado. Solo puede llevarlo
  // un nombre que CPython vio cambiar entre p-1 y p, o la variable del `for` que toma otro elemento aunque sea
  // igual al anterior (un 4 tras otro 4); en las formas de DSP-1 no hay ninguno.
  const antes = pasosReferencia(capitulo, v)[p - 2];
  const previos = new Map([...(antes?.nombres ?? []), ...(antes?.local?.nombres ?? [])].map((n) => [n.nombre, JSON.stringify(n)]));
  const caso = todos.find((c) => c.nombre === `${capitulo}/${v}`)!;
  const visita = caso.visitas[p - 1];
  const tomada = visita && visita.vuelta !== null ? /^\s*for (\w+) in /.exec(caso.codigo[visita.linea - 1]!)?.[1] : undefined;
  const cambiados = casos1.some((c) => c.capitulo === capitulo)
    ? []
    : nombres.filter((n) => previos.has(n.nombre) && (n.nombre === tomada || previos.get(n.nombre) !== JSON.stringify(n))).map((n) => n.nombre);
  await expect(page.locator('[data-nombre]').filter({ hasText: 'recibe' }).locator('.identificador')).toHaveText(cambiados);
  // En la pausa puede haber salida: la que CPython había producido hasta ahí y ninguna más (R15.3).
  await esperarSalida(page, caso, p);
}

for (const caso of todos) {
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
    // El máximo no distingue variantes: con ciclos o llamadas no es el número de líneas.
    await expect(paso(page)).toHaveAttribute('max', String(maximoPendiente(caso)));
    await paso(page).fill(String(maximoPendiente(caso)));
    await expect(paso(page)).toHaveValue(String(caso.pausa));
    await expect(opciones(page).getByRole('radio', { checked: true })).toHaveCount(0);

    // Historial: solo la sentencia; sin contadores ni columna de cambio.
    await abrirDetalles(page);
    const filas = region(page, 'Historial').getByRole('listitem');
    expect((await filas.allInnerTexts()).map((t) => t.replace(/\s+/g, ' ').trim())).toEqual(
      // D3: «línea N», nunca «LN».
      caso.visitas.slice(0, caso.pausa).map(({ linea, vuelta }) => {
        const codigo = caso.codigo[linea - 1]!.trimStart().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        return expect.stringMatching(new RegExp(`^[Ll]ínea ${linea}${vuelta === null ? '' : ` · vuelta ${vuelta}`}\\W+${codigo}$`));
      }),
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
    // Con muchos términos, solo los de la línea en curso van primero; el resto, tras «Más términos».
    if (await boton(page, 'Más términos').count()) await boton(page, 'Más términos').click();
    // Cada término con `enCodigo` solo se ofrece si está en el programa.
    for (const t of terminosDe(v.capitulo, v.variante)) {
      await expect(page.getByRole('button', { name: `¿Qué significa «${t}»?` }), t).toHaveCount(1);
    }
  });
}

test('tras ver la demostración, la pausa de Estudiar tampoco rotula «misma lista» ni «copia de A» (C1)', async ({ page }) => {
  for (const v of ['alias', 'copia', 'alias-fuera', 'copia-fuera']) {
    await page.goto('about:blank');
    await abrir(page, ruta('referencias', v));
    await paso(page).fill('3');
    await ponerModo(page, 'Estudiar');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await expect(opciones(page)).toBeVisible();
    await expect(region(page, 'Diagrama'), v).not.toContainText(/misma lista|copia de A/);
  }
});

/** Variantes cuyo programa solo difiere en los datos: mismo capítulo y mismo código al tapar literales y signos. */
const HERMANAS = hermanadas.map((g) => g.map((c) => c.nombre));
/** Su pausa es otro punto del programa (p. ej. un ciclo sin vueltas): solo es comparable en el paso 0. */
// En la pausa se comparan las hermanas que han recorrido las mismas líneas: si una condición ya se decidió de otro
// modo (un 7 en el límite antes de la pausa), la memoria y el historial difieren por lo ejecutado, no por lo que viene.
const recorrido = (c: (typeof todos)[number]) => c.visitas.slice(0, c.pausa).map((x) => x.linea).join(' ');
const SOLO_PASO_0 = hermanadas.flatMap((g) => g.filter((c) => recorrido(c) !== recorrido(g[0]!)).map((c) => c.nombre));
/** DOM sin lo propio del programa: código, datos, enunciados, opciones y geometría de las flechas. */
const estructura = (page: Page, conDiagrama: boolean) =>
  page.locator('#root').evaluate((raiz, diagrama) => {
    const copia = raiz.cloneNode(true) as Element;
    const fuera = ['code', '.pregunta-vigente', '[role="radiogroup"]', '.sr-only', '.previstos', 'option', 'svg.flechas'];
    if (!diagrama) fuera.push('.lienzo');
    copia.querySelectorAll(fuera.join(',')).forEach((e) => e.replaceChildren());
    copia.querySelectorAll('*').forEach((e) => {
      for (const a of [...e.attributes]) {
        if (['id', 'for', 'style', 'd', 'value', 'href', 'max', 'name', 'aria-describedby', 'aria-labelledby', 'aria-controls'].includes(a.name)) e.removeAttribute(a.name);
      }
    });
    // Solo se neutralizan los datos citados y los números; las palabras se comparan.
    // `>` y `>=` son dato del programa: está a la vista en la línea 4.
    const neutro = (t: string) => t.replace(/(["'])[^"']*\1/g, 'S').replace(/-?\d+/g, 'N').replace(/>=/g, '>');
    const textos = document.createTreeWalker(copia, NodeFilter.SHOW_TEXT);
    while (textos.nextNode()) textos.currentNode.textContent = neutro(textos.currentNode.textContent!);
    copia.querySelectorAll('*').forEach((e) => {
      if (e instanceof SVGElement) return;
      for (const a of [...e.attributes]) if (a.name !== 'class') e.setAttribute(a.name, neutro(a.value));
    });
    return copia.innerHTML.replace(/></g, '>\n<').split('\n');
  }, conDiagrama);
/** Cajas reservadas: no dependen de qué variante hermana se ve. De cada línea, además, el código que se ve en ella. */
const cajas = (page: Page) =>
  page.evaluate(() => {
    const vistas = [...document.querySelectorAll('[aria-label="Pregunta"], [data-linea], [aria-label="Diagrama"], [aria-label="Salida"], .principal')].map((e, i) => {
      const r = e.getBoundingClientRect();
      const linea = e.hasAttribute('data-linea') ? [...e.querySelectorAll('code')].map((c) => c.textContent).join('\n') : null;
      return { clave: `${i} ${e.getAttribute('aria-label') ?? e.getAttribute('data-linea') ?? 'principal'}`, medida: [r.width, r.height].map((n) => Math.round(n)), linea };
    });
    return {
      medidas: Object.fromEntries(vistas.map((v) => [v.clave, v.medida])),
      lineas: Object.fromEntries(vistas.flatMap((v) => (v.linea === null ? [] : [[v.clave, v.linea]]))),
      datos: document.querySelector('.zona-pregunta .datos:not(.medida)')?.textContent ?? '',
    };
  });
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
        test.setTimeout(HERMANAS.length * 10_000); // Un recorrido por grupo: con el barrido hay muchos más grupos.
        // El banco se sirve solo en /banco/: no tiene subruta.
        for (const [primera, ...resto] of HERMANAS.filter((g) => !base || !esDelBanco(g[0]!.split('/')[0]!))) {
          await llevar(page, primera!, modoCaso, enPausa, base);
          const patron = await estructura(page, !enPausa);
          for (const otra of resto.filter((x) => !(enPausa && SOLO_PASO_0.includes(x)))) {
            await llevar(page, otra, modoCaso, enPausa, base);
            expect.soft(diferencias(patron, await estructura(page, !enPausa)), `${primera} / ${otra}`).toEqual([]);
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
      test.setTimeout(HERMANAS.length * 10_000); // Un recorrido por grupo: con el barrido hay muchos más grupos.
      await page.setViewportSize({ width: ancho, height: alto });
      for (const [primera, ...resto] of HERMANAS) {
        for (const enPausa of [false, true]) {
          await llevar(page, primera!, modoCaso, enPausa);
          const patron = await cajas(page);
          const datosPatron = await altoDatos(page);
          for (const otra of resto.filter((x) => !(enPausa && SOLO_PASO_0.includes(x)))) {
            await llevar(page, otra, modoCaso, enPausa);
            const hermana = await cajas(page);
            const esperado = { ...patron.medidas };
            const obtenido = { ...hermana.medidas };
            // R17.2: lo que se ve distinto puede ocupar distinto. Solo las líneas cuyo código difiere y los datos de
            // entrada si difieren; su diferencia de alto puede trasladarse, exacta, a la columna que los contiene.
            const distintas = Object.keys(patron.lineas).filter((k) => patron.lineas[k] !== hermana.lineas[k]);
            let delta = 0;
            for (const k of distintas) {
              delta += esperado[k]![1]! - obtenido[k]![1]!;
              delete esperado[k], delete obtenido[k];
            }
            const traslada = (nombre: string, d: number) => {
              const k = Object.keys(esperado).find((x) => x.endsWith(` ${nombre}`));
              if (k && d !== 0 && Math.abs(esperado[k]![1]! - obtenido[k]![1]! - d) <= 1) obtenido[k] = [obtenido[k]![0]!, esperado[k]![1]!];
            };
            traslada('Diagrama', delta);
            if (patron.datos !== hermana.datos) traslada('Pregunta', datosPatron - (await altoDatos(page)));
            expect.soft(obtenido, `${primera} / ${otra}, ${enPausa ? 'pausa' : 'paso 0'}`).toEqual(esperado);
          }
        }
      }
    });
  }
}
