// diseno-2 R15 y hallazgos de la candidata 2: lo que una clave o una posición ausente dibujan, y la recarga desde
// cada paso. Los casos salen de la forma y las operaciones de cada programa, no de su nombre.
import type { CDPSession, Page } from '@playwright/test';
import { abrir, abrirDetalles, boton, type Caso, casos, casosBanco, expect, paso, pasosReferencia, region, reposar, revelar, ruta, tamano, test, todos, velocidad } from './apoyo';
import { formaDe, lineasDe } from './contenido';

async function hasta(page: Page, c: Caso, p: number) {
  for (let n = 1; n <= p; n += 1) {
    if (n === c.pausa + 1) await revelar(page);
    await page.keyboard.press('ArrowRight');
  }
  await expect(paso(page)).toHaveValue(String(p));
  await reposar(page);
}

// ---- «no existe» en el diccionario: solo en el paso que falla, con la clave o la posición que se pidió ----
for (const c of todos.filter((x) => x.excepcion && formaDe(x.capitulo, x.variante) === 'diccionario')) {
  test(`«no existe» aparece solo al fallar y desaparece al retroceder: ${c.nombre}`, async ({ page }) => {
    const ops = lineasDe(c.capitulo, c.variante);
    const clave = ops.find((i) => i.op === 'leer-clave')!;
    const posicion = ops.find((i) => i.op === 'leer-posicion');
    const porClave = c.excepcion!.clase === 'KeyError';
    await abrir(page, ruta(c.capitulo, c.variante, 'exploracion'));
    const diagrama = region(page, 'Diagrama');
    const ausentes = diagrama.locator('.lienzo').getByText('no existe', { exact: true }).filter({ visible: true });
    await expect(ausentes).toHaveCount(0);
    await hasta(page, c, c.pasos - 1);
    await expect(ausentes, 'antes de la línea que falla').toHaveCount(0);
    if (c.pasos - 1 === c.pausa) await revelar(page);
    await page.keyboard.press('ArrowRight');
    await expect(paso(page)).toHaveValue(String(c.pasos));
    await reposar(page);
    await expect(ausentes).toHaveCount(1);
    await expect(ausentes).toBeVisible();
    if (porClave) {
      const entrada = diagrama.locator('.entrada.sin-clave');
      await expect(entrada.locator('.clave code')).toHaveText(`'${(clave as { clave: string }).clave}'`);
      await expect(entrada).toContainText('no existe');
    } else {
      const entrada = diagrama.locator('.entrada').filter({ has: page.locator('[data-celda="fantasma"]') });
      await expect(entrada.locator('.clave code')).toHaveText(`'${(clave as { clave: string }).clave}'`);
      await expect(entrada.locator('[data-celda="fantasma"] .pos')).toHaveText(String((posicion as { indice: number }).indice));
    }
    await paso(page).fill(String(c.pasos - 1));
    await reposar(page);
    await expect(ausentes, 'al retroceder').toHaveCount(0);
  });
}

// ---- Recarga desde cada paso: una variante publicada por forma (la de más pasos), las que fallan por clave y el banco ----
const POR_FORMA = [...new Set(casos.map((c) => formaDe(c.capitulo, c.variante)))].map(
  (f) => casos.filter((c) => formaDe(c.capitulo, c.variante) === f).sort((a, b) => b.pasos - a.pasos)[0]!,
);
const RECARGAS = [...new Set([...POR_FORMA, ...casos.filter((c) => c.excepcion?.clase === 'KeyError'), ...casosBanco])];
const foto = async (page: Page) => {
  await reposar(page);
  return {
    contador: await paso(page).getAttribute('aria-valuetext'),
    linea: await page.locator('[data-linea][aria-current="step"]').allTextContents(),
    diagrama: (await region(page, 'Diagrama').innerText()).replace(/\s+/g, ' '),
  };
};
for (const c of RECARGAS) {
  test(`recargar desde cada paso deja el mismo paso y el mismo diagrama: ${c.nombre} (${formaDe(c.capitulo, c.variante)})`, async ({ page }) => {
    test.setTimeout(30_000 + 6_000 * c.pasos);
    await abrir(page, ruta(c.capitulo, c.variante, 'exploracion'));
    for (let p = 0; p <= c.pasos; p += 1) {
      if (p) {
        if (p === c.pausa + 1) await revelar(page);
        await page.keyboard.press('ArrowRight');
      }
      await expect(paso(page)).toHaveValue(String(p));
      const antes = await foto(page);
      await page.reload();
      await expect(paso(page), `paso ${p} tras recargar`).toHaveValue(String(p));
      expect(await foto(page), `paso ${p}`).toEqual(antes);
    }
  });
}

// ---- Lo que ya existía no desaparece a mitad de la transición: se lee el valor anterior o el nuevo ----
const PUNTOS = [0.25, 0.5, 0.65];
/** Nombres (con su ámbito), celdas y señales de la franja: opacidad efectiva y lo que de verdad se lee. */
const lectura = (page: Page, raiz: string) =>
  page.locator(raiz).evaluate((escena) => {
    const alfa = (color: string) => (color === 'transparent' ? 0 : Number(/rgba\(.*,\s*([\d.]+)\)/.exec(color)?.[1] ?? 1));
    const opacidad = (e: Element | null) => {
      let total = 1;
      for (; e && e !== escena.parentElement; e = e.parentElement) total *= Number(getComputedStyle(e).opacity);
      return total;
    };
    const legible = (e: Element | null): string => {
      if (!e) return '';
      const propio = getComputedStyle(e);
      const antes = getComputedStyle(e, '::before');
      const tapa = e.hasAttribute('data-antes') && antes.content !== 'none' && Number(antes.opacity) > 0;
      if (tapa) return antes.content.replace(/ \/ ""$/, '').slice(1, -1).replace(/\\(["\\])/g, '$1');
      // «no aplica» es solo para lector de pantalla: a la vista queda la raya, que es lo que releva.
      return propio.visibility === 'visible' && alfa(propio.color) > 0 ? e.textContent!.trim().replace(/no aplica$/, '') : '';
    };
    const cosas: Record<string, { opacidad: number; texto: string }> = {};
    const anotar = (clave: string, caja: Element, valor: Element | null) => {
      const visible = getComputedStyle(caja).visibility === 'visible';
      cosas[clave] = { opacidad: visible ? opacidad(valor ?? caja) : 0, texto: legible(valor ?? caja.querySelector('.identificador')) };
    };
    escena.querySelectorAll('.nombre:not(.medida)').forEach((n) => {
      const ambito = n.closest('.ambito.dentro') ? 'dentro:' : '';
      anotar(`nombre ${ambito}${n.getAttribute('data-nombre')}`, n, n.querySelector('.escalar > code'));
    });
    escena.querySelectorAll('.lista [data-celda]:not([data-celda="fantasma"])').forEach((c) => {
      anotar(`celda ${c.closest('[data-lista]')!.getAttribute('data-lista')}${c.getAttribute('data-celda')}`, c, c.querySelector('.valor'));
    });
    escena.querySelectorAll('[data-senal]').forEach((s) => anotar(`señal ${s.getAttribute('data-senal')}`, s, s.querySelector('dd')));
    escena.querySelectorAll('.salida pre').forEach((s) => anotar('salida', s, s));
    return cosas;
  });

/** Da un paso con las animaciones en pausa y compara, en cada punto, con lo que había y lo que queda. */
async function transicion(page: Page, raices: string[], avanzar: () => Promise<void>, rotulo: string) {
  await reposar(page);
  const antes = await Promise.all(raices.map((r) => lectura(page, r)));
  await avanzar();
  const fotos: Awaited<ReturnType<typeof lectura>>[][] = [];
  for (const f of PUNTOS) {
    await page.evaluate((fraccion) => {
      for (const a of document.getAnimations()) {
        const escena = ((a.effect as KeyframeEffect).target as Element).closest('.escenario');
        if (!escena) continue;
        const t = getComputedStyle(escena).getPropertyValue('--t').trim();
        a.pause();
        a.currentTime = fraccion * parseFloat(t) * (t.endsWith('ms') ? 1 : 1000);
      }
    }, f);
    fotos.push(await Promise.all(raices.map((r) => lectura(page, r))));
  }
  await reposar(page);
  const despues = await Promise.all(raices.map((r) => lectura(page, r)));
  raices.forEach((_, i) => {
    for (const [clave, fin] of Object.entries(despues[i]!)) {
      const previo = antes[i]![clave];
      // Solo lo que ya existía: lo nuevo aparece como aparezca.
      if (!previo) continue;
      PUNTOS.forEach((f, k) => {
        const x = fotos[k]![i]![clave]!;
        const donde = `${rotulo}, lado ${i}, ${clave} al ${f * 100} %`;
        expect.soft(x.opacidad, `${donde}: opacidad`).toBe(1);
        expect.soft([previo.texto, fin.texto], `${donde}: se lee el valor anterior o el nuevo`).toContain(x.texto);
      });
    }
    // La franja no se adelanta: si el registro leído ya es el nuevo, el nombre del diagrama también.
    for (const [k, foto] of fotos.entries()) {
      const senal = foto[i]!['señal leido'];
      if (!senal || senal.texto === antes[i]!['señal leido']?.texto) continue;
      const nombre = /^(\S+) = /.exec(senal.texto)?.[1];
      const clave = `nombre ${nombre}`;
      if (!nombre || !antes[i]![clave]) continue;
      expect.soft(foto[i]![clave]!.texto, `${rotulo}, ${PUNTOS[k]! * 100} %: la franja no se adelanta a «${nombre}»`).toBe(despues[i]![clave]!.texto);
    }
  });
}

for (const c of todos) {
  test(`al reasignar, lo que existía sigue a la vista durante la transición: ${c.nombre}`, async ({ page }) => {
    test.setTimeout(60_000 + 8_000 * c.pasos);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await abrir(page, ruta(c.capitulo, c.variante, 'exploracion'));
    const principal = '.caso > main .rejilla > .escenario';
    for (let p = 1; p <= c.pasos; p += 1) {
      if (p === c.pausa + 1) await revelar(page);
      await transicion(page, [principal], async () => {
        await page.keyboard.press('ArrowRight');
        await expect(paso(page)).toHaveValue(String(p));
      }, `paso ${p}`);
    }
    const abridor = page.getByRole('button', { name: /^Comparar/ });
    if (!(await abridor.count())) return;
    await abridor.first().click();
    const dialogo = page.locator('dialog.comparador');
    await expect(dialogo).toBeVisible();
    const avance = dialogo.locator('button[data-foco]');
    // Desde el principio de la comparación: también los momentos anteriores al punto de retorno.
    const atras = dialogo.getByRole('button', { name: 'Retroceder' });
    while ((await atras.getAttribute('aria-disabled')) !== 'true') await atras.click();
    for (let m = 1; await avance.count(); m += 1) {
      await transicion(page, ['dialog.comparador .lado:nth-child(1) .escenario', 'dialog.comparador .lado:nth-child(2) .escenario'],
        () => avance.click(), `comparación, momento ${m}`);
    }
  });
}

// ---- La franja del ciclo releva entera: en cualquier instante es la fila anterior o la nueva, a la vez que el diagrama ----
const INSTANTES = [0.05, 0.25, 0.5, 0.65, 0.69, 0.71, 0.81, 0.83, 0.95];
const ESCENA = '.caso > main .rejilla > .escenario';
/** Lo que se lee en cada señal y en cada nombre del diagrama. */
async function filaYNombres(page: Page) {
  const leido = Object.entries(await lectura(page, ESCENA));
  const de = (prefijo: string) => Object.fromEntries(leido.filter(([k]) => k.startsWith(prefijo)).map(([k, v]) => [k, v.texto]));
  return { franja: de('señal '), nombres: de('nombre ') };
}
const fijar = (page: Page, fraccion: number) =>
  page.evaluate((f) => {
    for (const a of document.getAnimations()) {
      const escena = ((a.effect as KeyframeEffect).target as Element).closest('.escenario');
      if (!escena) continue;
      const t = getComputedStyle(escena).getPropertyValue('--t').trim();
      a.pause();
      a.currentTime = f * parseFloat(t) * (t.endsWith('ms') ? 1 : 1000);
    }
  }, fraccion);

for (const c of todos.filter((x) => lineasDe(x.capitulo, x.variante).some((i) => i.op === 'para'))) {
  for (const v of ['1', '0.5'] as const) {
    test(`la franja nunca mezcla dos filas: ${c.nombre} a ${v}×`, async ({ page }) => {
      test.setTimeout(60_000 + 6_000 * c.pasos);
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await abrir(page, ruta(c.capitulo, c.variante, 'exploracion'));
      if (v !== '1') await velocidad(page, v);
      let relevos = 0;
      for (let p = 1; p <= c.pasos; p += 1) {
        if (p === c.pausa + 1) await revelar(page);
        await reposar(page);
        const antes = await filaYNombres(page);
        await page.keyboard.press('ArrowRight');
        await expect(paso(page)).toHaveValue(String(p));
        const fotos: Awaited<ReturnType<typeof filaYNombres>>[] = [];
        for (const f of INSTANTES) {
          await fijar(page, f);
          fotos.push(await filaYNombres(page));
        }
        await reposar(page);
        const despues = await filaYNombres(page);
        // Antes del primer paso de la franja no hay fila anterior.
        if (!Object.keys(antes.franja).length) continue;
        const cambia = JSON.stringify(antes.franja) !== JSON.stringify(despues.franja);
        if (cambia && fotos.some((x) => JSON.stringify(x.franja) === JSON.stringify(antes.franja))) relevos += 1;
        for (const [k, x] of fotos.entries()) {
          const donde = `paso ${p} al ${INSTANTES[k]! * 100} %`;
          expect.soft([antes.franja, despues.franja], `${donde}: la fila entera`).toContainEqual(x.franja);
          // Con el diagrama: si la fila ya es la nueva, los nombres que cambian también, y al revés.
          const cambiados = Object.keys(antes.nombres).filter((n) => n in despues.nombres && antes.nombres[n] !== despues.nombres[n]);
          if (!cambia) continue;
          const nueva = JSON.stringify(x.franja) === JSON.stringify(despues.franja);
          for (const n of cambiados) expect.soft(x.nombres[n], `${donde}: «${n}» releva con la franja`).toBe((nueva ? despues : antes).nombres[n]);
        }
      }
      expect(relevos, 'hubo relevos que comprobar').toBeGreaterThan(0);
    });
  }
}

// ---- Sin ligaduras en lo monoespaciado: se lee lo que se escribe (>= no es «≥») ----
/** Elementos y pseudoelementos con la fuente de `--mono` que aún admiten ligaduras. */
const conLigaduras = (page: Page) =>
  page.evaluate(() => {
    const mono = (s: CSSStyleDeclaration) => /monospace/.test(s.fontFamily);
    let vistos = 0;
    const mal = new Set<string>();
    for (const e of document.querySelectorAll('.dspl, .dspl *')) {
      for (const pseudo of ['', '::before', '::after']) {
        const s = getComputedStyle(e, pseudo || null);
        if (!mono(s) || (pseudo && ['none', 'normal'].includes(s.content))) continue;
        vistos += 1;
        if (s.fontVariantLigatures !== 'none') mal.add(`${e.tagName.toLowerCase()}.${e.getAttribute('class') ?? ''}${pseudo}`);
      }
    }
    return { vistos, mal: [...mal] };
  });

for (const c of RECARGAS) {
  test(`sin ligaduras en lo monoespaciado: ${c.nombre}`, async ({ page }) => {
    await abrir(page, ruta(c.capitulo, c.variante));
    await paso(page).fill(String(c.pasos));
    await reposar(page);
    await abrirDetalles(page);
    const { vistos, mal } = await conLigaduras(page);
    expect(vistos, 'elementos con la fuente monoespaciada').toBeGreaterThan(0);
    expect(mal).toEqual([]);
  });
}

// ---- «Antes y después»: una variable llamada como una fila del programa no la pisa ----
const HOMONIMAS = todos.filter((c) => lineasDe(c.capitulo, c.variante).some((i) => 'destino' in i && i.destino === 'salida') && c.salida.length);
for (const c of HOMONIMAS) {
  test(`la variable «salida» y la salida impresa son dos filas: ${c.nombre}`, async ({ page }) => {
    await abrir(page, ruta(c.capitulo, c.variante));
    await paso(page).fill(String(c.pasos));
    await abrirDetalles(page);
    const tabla = region(page, 'Antes y después');
    const fila = (nombre: RegExp) => tabla.getByRole('row').filter({ has: page.getByRole('rowheader', { name: nombre }) });
    await expect(fila(/^variable salida/)).toHaveCount(1);
    await expect(fila(/^salida/)).toHaveCount(1);
    // La variable se muestra como su repr y la salida impresa, como texto: un str lleva comillas solo en la primera.
    // Los textos admitidos no tienen comillas ni barras invertidas (validador), así que su repr son dos apóstrofos.
    const final = pasosReferencia(c.capitulo, c.variante).at(-1)!.nombres.find((n) => n.nombre === 'salida')!;
    await expect(fila(/^variable salida/).getByRole('cell').last()).toHaveText(final.tipo === 'str' ? `'${String(final.valor)}'` : c.salida.join(' / '));
    await expect(fila(/^salida/).getByRole('cell').first()).toHaveText('ninguna');
    await expect(fila(/^salida/).getByRole('cell').last()).toHaveText(c.salida.join(' / '));
  });
}
test('hay algún caso con una variable llamada como la salida', () => expect(HOMONIMAS.length).toBeGreaterThan(0));

// ---- Durante el avance no hay estados a medias: lo ausente con su aviso, sin celdas en blanco ni flechas sin nombre ----
const FRACCIONES = [0.05, 0.25, 0.5, 0.65, 0.9];
/** Lo que en este instante se ve a medias en el diagrama. */
const aMedias = (page: Page) =>
  page.locator(`${ESCENA} .lienzo`).evaluate((lienzo) => {
    const alfa = (color: string) => (color === 'transparent' ? 0 : Number(/rgba\(.*,\s*([\d.]+)\)/.exec(color)?.[1] ?? 1));
    const visible = (e: Element | null) => {
      if (!e || getComputedStyle(e).visibility !== 'visible') return false;
      for (let a: Element | null = e; a && a !== lienzo.parentElement; a = a.parentElement) if (Number(getComputedStyle(a).opacity) === 0) return false;
      return true;
    };
    /** El texto que de verdad se lee: el propio, el anterior que aún lo tapa o el que pone la hoja de estilo. */
    const lee = (e: Element | null) => {
      if (!e || !visible(e)) return '';
      const antes = getComputedStyle(e, '::before');
      const puesto = antes.content.startsWith('"') && Number(antes.opacity) > 0 ? antes.content.replace(/ \/ ""$/, '').slice(1, -1) : '';
      return puesto || (alfa(getComputedStyle(e).color) > 0 ? e.textContent!.trim() : '');
    };
    const mal: string[] = [];
    // (a) Una clave o una posición que no existe no se lee sin su «no existe».
    for (const e of lienzo.querySelectorAll('.entrada.sin-clave')) {
      if (lee(e.querySelector('.clave code')) && lee(e.querySelector('.celda .valor')) !== 'no existe') mal.push('clave ausente sin «no existe»');
    }
    for (const e of lienzo.querySelectorAll('[data-celda="fantasma"]')) {
      if (lee(e.querySelector('.pos')) && lee(e.querySelector('.valor')) !== 'no existe') mal.push('posición ausente sin «no existe»');
    }
    // (b) Ninguna celda a la vista está en blanco, y una lista sin celdas a la vista dice que no tiene elementos.
    for (const celda of lienzo.querySelectorAll('.celda[data-celda]')) {
      if (visible(celda.querySelector('.valor')) && !lee(celda.querySelector('.valor'))) mal.push(`celda ${celda.getAttribute('data-celda')} en blanco`);
    }
    for (const lista of lienzo.querySelectorAll('.lista')) {
      if (!visible(lista.querySelector('.celdas'))) continue;
      const celdas = [...lista.querySelectorAll('.celda[data-celda]:not([data-celda="fantasma"])')].some((c) => lee(c.querySelector('.valor')));
      const aviso = [...lista.querySelectorAll('.hueco')].some((h) => lee(h) === 'lista sin elementos');
      if (!celdas && !aviso) mal.push(`lista ${lista.getAttribute('data-lista')} sin celdas ni aviso`);
    }
    // (c) Ninguna flecha a la vista sale de un nombre que no se ve.
    for (const trazo of lienzo.querySelectorAll('path[data-flecha]')) {
      const s = getComputedStyle(trazo);
      if (Number(s.opacity) === 0 || Math.abs(parseFloat(s.strokeDashoffset)) >= 1) continue;
      const nombre = trazo.getAttribute('data-flecha')!;
      if (!visible(lienzo.querySelector(`[data-origen="${nombre}"]`))) mal.push(`flecha de «${nombre}» antes que su nombre`);
    }
    return mal;
  });

for (const c of todos) {
  test(`ningún estado a medias durante el avance: ${c.nombre}`, async ({ page }) => {
    test.setTimeout(30_000 + 6_000 * c.pasos);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await abrir(page, ruta(c.capitulo, c.variante, 'exploracion'));
    const hallados: string[] = [];
    for (let p = 1; p <= c.pasos; p += 1) {
      if (p === c.pausa + 1) await revelar(page);
      await reposar(page);
      await page.keyboard.press('ArrowRight');
      await expect(paso(page)).toHaveValue(String(p));
      for (const f of FRACCIONES) {
        await fijar(page, f);
        hallados.push(...(await aMedias(page)).map((x) => `paso ${p} al ${f * 100} %: ${x}`));
      }
    }
    await reposar(page);
    hallados.push(...(await aMedias(page)).map((x) => `en reposo: ${x}`));
    expect(hallados).toEqual([]);
  });
}

// ---- Lo que recibe un lector de pantalla: el valor anterior nunca tiene texto accesible ----
/** La franja y los contadores, por su nombre accesible; y lo que cada uno dice según su propio texto. */
const ZONAS = ['Vuelta en curso', 'Contadores'];
const vigentes = (page: Page) =>
  page.evaluate(() => {
    const textos: string[] = [];
    for (const zona of document.querySelectorAll('.caso .decision, .caso .contadores')) {
      const paseo = document.createTreeWalker(zona, NodeFilter.SHOW_TEXT);
      while (paseo.nextNode()) textos.push(paseo.currentNode.textContent!.trim());
    }
    return textos;
  });
/** Un solo volcado del árbol accesible: los textos no ignorados que cuelgan de esas zonas. */
async function accesibles(cdp: CDPSession): Promise<string[]> {
  const { nodes } = await cdp.send('Accessibility.getFullAXTree');
  const porId = new Map(nodes.map((n) => [n.nodeId, n]));
  const textos: string[] = [];
  const bajar = (id: string) => {
    const n = porId.get(id);
    if (!n) return;
    if (!n.ignored && n.role?.value === 'StaticText') textos.push(String(n.name?.value ?? '').trim());
    for (const hijo of n.childIds ?? []) bajar(hijo);
  };
  for (const n of nodes) if (!n.ignored && ZONAS.includes(String(n.name?.value)) && n.role?.value !== 'StaticText') bajar(n.nodeId);
  return textos.filter(Boolean);
}

for (const c of todos) {
  test(`árbol accesible sin valores anteriores: ${c.nombre}`, async ({ page }) => {
    test.setTimeout(30_000 + 3_000 * c.pasos);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await abrir(page, ruta(c.capitulo, c.variante, 'exploracion'));
    const cdp = await page.context().newCDPSession(page);
    let volcados = 0;
    /** Anota lo que sobra; las comprobaciones son de una vez, sin esperas. */
    const mal: string[] = [];
    const mirar = async (rotulo: string) => {
      const actual = await vigentes(page);
      const oidos = await accesibles(cdp);
      volcados += oidos.length;
      const sobran = oidos.filter((t) => !actual.includes(t));
      if (sobran.length) mal.push(`${rotulo}: se oye ${sobran.join(' · ')}`);
      return actual.join('|');
    };
    const llegado = async (p: number) => {
      await expect(paso(page)).toHaveValue(String(p));
      await reposar(page);
    };
    let detalles = false;
    let previo = '';
    for (let p = 1; p <= c.pasos; p += 1) {
      if (p === c.pausa + 1) await revelar(page);
      await page.keyboard.press('ArrowRight');
      await expect(paso(page)).toHaveValue(String(p));
      await fijar(page, 0.5);
      await mirar(`paso ${p} a media animación`);
      await reposar(page);
      // Los contadores solo existen con la predicción resuelta: los detalles se abren una vez.
      if (!detalles && (await page.locator('main details summary', { hasText: /^Ver detalles/ }).count())) {
        await abrirDetalles(page);
        detalles = true;
      }
      const ahora = await mirar(`paso ${p} al avanzar`);
      // Recargar solo donde la franja o los contadores dicen algo distinto que en el paso anterior.
      if (ahora !== previo) {
        await page.reload();
        await llegado(p);
        detalles = false;
        if (await page.locator('main details summary', { hasText: /^Ver detalles/ }).count()) {
          await abrirDetalles(page);
          detalles = true;
        }
        await mirar(`paso ${p} al recargar`);
      }
      previo = ahora;
    }
    for (let p = c.pasos - 1; p >= 0; p -= 1) {
      await boton(page, 'Retroceder').click();
      await llegado(p);
      await mirar(`paso ${p} al retroceder`);
    }
    for (let p = 1; p <= c.pasos; p += 1) {
      await paso(page).fill(String(p));
      await llegado(p);
      await mirar(`paso ${p} por deslizador`);
    }
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await paso(page).fill('0');
    for (let p = 1; p <= c.pasos; p += 1) {
      await page.keyboard.press('ArrowRight');
      await expect(paso(page)).toHaveValue(String(p));
      await mirar(`paso ${p} con movimiento reducido`);
    }
    expect(volcados, 'el árbol accesible trajo textos que comparar').toBeGreaterThan(0);
    expect(mal).toEqual([]);
  });
}

// ---- «Más términos» no cambia la escala del diagrama, ni al abrirlo ni en el paso siguiente ----
const escalaDe = (page: Page) => page.locator(`${ESCENA} .lienzo`).evaluate((e) => (e as HTMLElement).style.getPropertyValue('--z'));
for (const c of todos) {
  test(`--z no cambia al abrir «Más términos»: ${c.nombre}`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await abrir(page, ruta(c.capitulo, c.variante, 'exploracion'));
    for (let p = 1; p <= c.pausa; p += 1) await page.keyboard.press('ArrowRight');
    await expect(paso(page)).toHaveValue(String(c.pausa));
    await reposar(page);
    const mas = boton(page, 'Más términos');
    if (!(await mas.count())) return;
    const antes = await escalaDe(page);
    await mas.click();
    // Se recalcula como al cambiar el alto de la ventana, sin esperar al paso siguiente.
    await page.evaluate(() => window.dispatchEvent(new Event('resize')));
    await reposar(page);
    expect.soft(await escalaDe(page), 'con la lista abierta').toBe(antes);
    await revelar(page);
    await page.keyboard.press('ArrowRight');
    await expect(paso(page)).toHaveValue(String(c.pausa + 1));
    await reposar(page);
    expect.soft(await escalaDe(page), 'en el paso siguiente').toBe(antes);
  });
}

// ---- La barra inferior: constante en pantalla estrecha; a 390 px, no más alta que antes ----
const ANCHA = 'body, body button, body select, body input { font-family: Verdana, "DejaVu Sans", sans-serif !important }';
/** Altos de la barra en los pasos 0 a `pasos`. */
async function altosDeBarra(page: Page, pasos: number) {
  const altos: number[] = [];
  for (let p = 0; p <= pasos; p += 1) {
    await paso(page).fill(String(p));
    await reposar(page);
    altos.push(await page.locator('.barra').evaluate((b) => Math.round(b.getBoundingClientRect().height)));
  }
  return altos;
}
/** Lo que queda bajo la barra con la página desplazada hasta el final. */
const tapado = (page: Page) =>
  page.evaluate(() => {
    window.scrollTo(0, document.documentElement.scrollHeight);
    const barra = document.querySelector('.barra')!.getBoundingClientRect();
    return [...document.querySelectorAll('.caso .escenario, .caso .salida, .caso .panel-fase, .caso [data-idea], .caso .codigo, .caso .recorrido')]
      .filter((e) => {
        const r = e.getBoundingClientRect();
        return r.height > 0 && r.bottom > barra.top + 1 && r.top < barra.bottom - 1;
      })
      .map((e) => e.className);
  });
for (const ancha of [false, true]) {
  test.describe(`barra, fuente ${ancha ? 'ancha' : 'del sistema'}`, () => {
    test.use({ bypassCSP: ancha });
    const preparar = async (page: Page, c: (typeof todos)[number], ancho: number, alto: number) => {
      await page.setViewportSize({ width: ancho, height: alto });
      await abrir(page, ruta(c.capitulo, c.variante));
      if (ancha) await page.addStyleTag({ content: ANCHA });
    };
    const conCiclo = (c: (typeof todos)[number]) => lineasDe(c.capitulo, c.variante).some((i) => i.op === 'para');
    for (const c of todos.filter(conCiclo)) {
      // Hasta el penúltimo paso. En el último el botón ofrece otra acción y la barra puede crecer, sin tapar nada.
      test(`la barra no cambia de alto entre pasos a 320×640 al 140 %: ${c.nombre}`, async ({ page }, info) => {
        await preparar(page, c, 320, 640);
        await tamano(page, '140');
        const altos = await altosDeBarra(page, c.pasos);
        info.annotations.push({ type: 'alto de la barra', description: altos.join(', ') });
        console.log(`BARRA ${c.nombre} ${ancha ? 'ancha' : 'sistema'} -> ${altos.join(', ')}`);
        expect(new Set(altos.slice(0, -1)).size, altos.join(', ')).toBe(1);
        expect(await tapado(page), 'en el último paso la barra no tapa nada').toEqual([]);
      });
    }
    for (const c of todos) {
      // Ese espacio es de la pregunta y del diagrama: 62 px, o 78 con un contador de ciclo o de llamada.
      const limite = lineasDe(c.capitulo, c.variante).some((i) => i.op === 'para' || i.op === 'definir') ? 78 : 62;
      test(`la barra a 390×844 no pasa de ${limite} px: ${c.nombre}`, async ({ page }) => {
        await preparar(page, c, 390, 844);
        const altos = await altosDeBarra(page, c.pasos);
        console.log(`BARRA390 ${c.nombre} ${ancha ? 'ancha' : 'sistema'} -> ${altos.join(', ')}`);
        expect(Math.max(...altos), altos.join(', ')).toBeLessThanOrEqual(limite);
      });
    }
  });
}

// ---- Las cajas miden igual se llegue como se llegue ----
/** Ancho y alto de nombres, valores, tipos, celdas y franja, en reposo. */
const medidas = async (page: Page) => {
  await reposar(page);
  return page.evaluate(() =>
    [...document.querySelectorAll('.caso .nombre, .caso .nombre code, .caso .tipo, .caso .celda, .caso .valor, .caso .decision, .caso .senal dt, .caso .senal dd')]
      .filter((e) => e.getClientRects().length)
      .map((e) => {
        const r = e.getBoundingClientRect();
        return `${e.tagName.toLowerCase()}.${e.getAttribute('class') ?? ''} «${e.textContent}» ${Math.round(r.width * 10) / 10}×${Math.round(r.height * 10) / 10}`;
      }),
  );
};
const primeraDiferencia = (a: string[], b: string[]) => {
  for (let i = 0; i < Math.max(a.length, b.length); i += 1) if (a[i] !== b[i]) return `${a[i]}  ≠  ${b[i]}`;
  return null;
};

for (const c of todos) {
  test(`cada paso mide igual al avanzar y al retroceder: ${c.nombre}`, async ({ page }) => {
    test.setTimeout(30_000 + 4_000 * c.pasos);
    const mal: string[] = [];
    let cajas = 0;
    const avanzar = async (p: number) => {
      if (p) await page.keyboard.press('ArrowRight');
      await expect(paso(page)).toHaveValue(String(p));
      return medidas(page);
    };
    for (const [ancho, alto] of [[390, 844], [1280, 720]] as const) {
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await page.setViewportSize({ width: ancho, height: alto });
      await page.goto('about:blank');
      await abrir(page, ruta(c.capitulo, c.variante));
      // El último paso lo dice la traza: el máximo del deslizador es común a las hermanas.
      const ida: string[][] = [];
      for (let p = 0; p <= c.pasos; p += 1) ida.push(await avanzar(p));
      cajas += ida.flat().length;
      for (let p = c.pasos - 1; p >= 0; p -= 1) {
        await page.keyboard.press('ArrowLeft');
        await expect(paso(page)).toHaveValue(String(p));
        const d = primeraDiferencia(ida[p]!, await medidas(page));
        if (d) mal.push(`${ancho}px paso ${p}, retroceso: ${d}`);
      }
      // Con movimiento reducido, avanzando, las mismas medidas.
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto('about:blank');
      await abrir(page, ruta(c.capitulo, c.variante));
      for (let p = 0; p <= c.pasos; p += 1) {
        const d = primeraDiferencia(ida[p]!, await avanzar(p));
        if (d) mal.push(`${ancho}px paso ${p}, movimiento reducido: ${d}`);
      }
    }
    expect(cajas, 'hay cajas que comparar').toBeGreaterThan(0);
    expect(mal).toEqual([]);
  });
}

// ---- El ciclo que se agota y el valor devuelto ----
for (const c of todos.filter((x) => lineasDe(x.capitulo, x.variante).some((i) => i.op === 'para'))) {
  test(`el anuncio dice que el ciclo terminó, y no en la pausa: ${c.nombre}`, async ({ page }) => {
    await abrir(page, ruta(c.capitulo, c.variante, 'exploracion'));
    const anuncio = page.locator('main > p.sr-only');
    const termina = /el ciclo termina/;
    let agotados = 0;
    for (let p = 1; p <= c.pasos; p += 1) {
      if (p === c.pausa + 1) {
        await expect(anuncio, 'en la pausa no se anticipa').not.toContainText(termina);
        await revelar(page);
      }
      await page.keyboard.press('ArrowRight');
      await expect(paso(page)).toHaveValue(String(p));
      // La explicación a la vista no existe en todos los pasos: se lee la que haya.
      const visible = (await region(page, 'Explicación').allTextContents()).join(' ');
      if (termina.test(visible)) {
        agotados += 1;
        await expect(anuncio, `paso ${p}`).toContainText(termina);
      } else await expect(anuncio, `paso ${p}`).not.toContainText(termina);
    }
    expect(agotados, 'el ciclo se agota una vez').toBe(1);
  });
}

for (const c of todos.filter((x) => lineasDe(x.capitulo, x.variante).some((i) => i.op === 'devolver-media' || i.op === 'devolver-none'))) {
  test(`«Devuelto» y su valor entran a la vez: ${c.nombre}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await abrir(page, ruta(c.capitulo, c.variante, 'exploracion'));
    let vistos = 0;
    for (let p = 1; p <= c.pasos; p += 1) {
      if (p === c.pausa + 1) await revelar(page);
      await page.keyboard.press('ArrowRight');
      await expect(paso(page)).toHaveValue(String(p));
      const animaciones = await page.evaluate(() => {
        const caja = document.querySelector('.caso .devuelto.cambio');
        return caja && [caja.getAnimations().length, ...[...caja.children].map((h) => h.getAnimations().length)];
      });
      if (!animaciones) continue;
      vistos += 1;
      // La caja entra entera; ni el rótulo ni el valor llevan animación propia.
      expect(animaciones, `paso ${p}`).toEqual([1, 0, 0, 0]);
    }
    expect(vistos, 'hay un paso que devuelve').toBeGreaterThan(0);
  });
}

// ---- El término del error que se ve, y el contador de un print repetido ----
for (const c of todos.filter((x) => x.excepcion)) {
  for (const [ancho, alto] of [[1280, 720], [1024, 768]] as const) {
    test(`el término del error va el primero: ${c.nombre} a ${ancho}×${alto}`, async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: alto });
      await abrir(page, ruta(c.capitulo, c.variante, 'exploracion'));
      const primero = page.locator('.zona-pregunta .terminos ul:not(.medida) > li > button').first();
      const suyo = `¿Qué significa «${c.excepcion!.clase}»?`;
      for (let p = 1; p <= c.pasos; p += 1) {
        if (p === c.pausa + 1) await revelar(page);
        await page.keyboard.press('ArrowRight');
        await expect(paso(page)).toHaveValue(String(p));
      }
      await expect(primero).toHaveAttribute('aria-label', suyo);
      await expect(primero).toBeInViewport({ ratio: 1 });
    });
  }
}

/** Un solo print puede ocupar varios renglones (una serie): se cuentan las líneas que imprimen, no los renglones. */
const impresiones = (c: Caso) => c.visitas.filter((v) => lineasDe(c.capitulo, c.variante).some((i) => i.id === `L${v.linea}` && i.op === 'imprimir')).length;
for (const c of todos.filter((x) => impresiones(x) > 1)) {
  test(`desde el segundo print el contador cambia con la salida: ${c.nombre}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await abrir(page, ruta(c.capitulo, c.variante, 'exploracion'));
    // Los contadores no se ven con la predicción pendiente y un segundo print puede caer antes de la pausa: se
    // resuelve primero y se recorre desde el principio.
    for (let p = 1; p <= c.pausa; p += 1) await page.keyboard.press('ArrowRight');
    await revelar(page);
    await paso(page).fill('0');
    let impresas = 0;
    let repetidas = 0;
    for (let p = 1; p <= c.pasos; p += 1) {
      await page.keyboard.press('ArrowRight');
      await expect(paso(page)).toHaveValue(String(p));
      if (await page.locator('main details summary', { hasText: /^Ver detalles/ }).count()) await abrirDetalles(page);
      const salida = (await page.locator('.caso .salida pre').allTextContents()).join('');
      const ahora = salida ? salida.split('\n').length : 0;
      if (ahora > impresas && impresas > 0) {
        repetidas += 1;
        await expect(page.locator('[data-metrica="impresiones"] dd'), `paso ${p}`).toHaveText(String(ahora));
        await expect(page.locator('[data-metrica="impresiones"] [data-antes]'), `paso ${p}`).toHaveCount(0);
      }
      impresas = ahora;
    }
    expect(repetidas, 'hay un segundo print').toBeGreaterThan(0);
  });
}

// ---- Una lista vacía cabe en su sitio ----
/** El aviso dentro de su caja, ninguna flecha encima y la página sin desplazamiento lateral. */
const avisoDeListaVacia = (page: Page) =>
  page.evaluate(() => {
    const mal: string[] = [];
    let avisos = 0;
    let salientes = 0;
    // El aviso que se va (solo existe al avanzar, con animación) no puede asomar de la lista: ensancharía la página
    // aunque no se vea. El deslizador no anima, así que la clase se pone mientras se mide.
    const escenario = document.querySelector('.escenario')!;
    const animaba = escenario.classList.contains('anima');
    escenario.classList.add('anima');
    for (const hueco of document.querySelectorAll<HTMLElement>('.escenario .estructura .celdas > .hueco.saliente')) {
      if (getComputedStyle(hueco, '::before').content === 'none') continue;
      salientes += 1;
      // Sin barrido no hay lista tan estrecha que lo haga asomar: la causa, un solo renglón, se ve en cualquiera.
      if (getComputedStyle(hueco).whiteSpace === 'nowrap') mal.push('el aviso saliente no parte renglones');
      const h = hueco.getBoundingClientRect();
      const c = hueco.parentElement!.getBoundingClientRect();
      const fuera = Math.max(c.left - h.left, h.right - c.right, c.top - h.top, h.bottom - c.bottom);
      if (fuera > 0.5 || hueco.scrollWidth > hueco.clientWidth + 1) mal.push(`el aviso saliente asoma de su lista (caja ${fuera.toFixed(1)} px, contenido ${hueco.scrollWidth - hueco.clientWidth} px)`);
    }
    escenario.classList.toggle('anima', animaba);
    for (const hueco of document.querySelectorAll('.escenario .celdas > .hueco:not(.saliente)')) {
      if (!hueco.checkVisibility({ visibilityProperty: true })) continue;
      avisos += 1;
      const rango = document.createRange();
      rango.selectNodeContents(hueco);
      const textos = [...rango.getClientRects()];
      const c = hueco.parentElement!.getBoundingClientRect();
      const sale = Math.max(...textos.map((t) => Math.max(c.left - t.left, t.right - c.right, c.top - t.top, t.bottom - c.bottom)));
      if (sale > 0.5) mal.push(`el aviso se sale ${sale.toFixed(1)} px de su caja de ${Math.round(c.width)} px`);
      for (const flecha of document.querySelectorAll<SVGPathElement>('svg.flechas path[data-flecha]')) {
        const matriz = flecha.getScreenCTM()!;
        for (let i = 0; i <= flecha.getTotalLength(); i += 1) {
          const q = flecha.getPointAtLength(i).matrixTransform(matriz);
          if (textos.some((t) => q.x > t.left + 0.5 && q.x < t.right - 0.5 && q.y > t.top + 0.5 && q.y < t.bottom - 0.5)) {
            mal.push(`la flecha ${flecha.dataset['flecha']} cruza el aviso`);
            break;
          }
        }
      }
    }
    const ancho = document.documentElement.clientWidth;
    const sobra = document.documentElement.scrollWidth - ancho;
    if (sobra > 0) {
      const fuera = [...document.querySelectorAll('#root *')].filter(
        (e) => e.getBoundingClientRect().right > ancho + 0.5 && ![...e.children].some((h) => h.getBoundingClientRect().right > ancho + 0.5),
      );
      mal.push(`${sobra} px de desplazamiento lateral: ${fuera.slice(0, 3).map((e) => `${e.tagName.toLowerCase()}.${e.getAttribute('class')} «${e.textContent!.slice(0, 30)}»`).join(' ; ')}`);
    }
    return { mal, avisos, salientes };
  });

for (const ancha of [false, true]) {
  test.describe(`lista vacía, fuente ${ancha ? 'ancha' : 'del sistema'}`, () => {
    test.use({ bypassCSP: ancha });
    // Los casos con un ciclo que agrega a otra lista, que puede quedarse vacía; el barrido añade sus mezclas.
    for (const c of todos.filter((x) => lineasDe(x.capitulo, x.variante).some((i) => i.op === 'agregar'))) {
      test(`el aviso de lista vacía cabe en su sitio: ${c.nombre}`, async ({ page }) => {
        test.setTimeout(30_000 + 6_000 * c.pasos);
        const mal = new Set<string>();
        let avisos = 0;
        for (const [ancho, alto] of [[320, 640], [390, 844], [1280, 720]] as const) {
          for (const texto of ['100', '140']) {
            await page.setViewportSize({ width: ancho, height: alto });
            await page.goto('about:blank');
            await abrir(page, ruta(c.capitulo, c.variante));
            if (ancha) await page.addStyleTag({ content: ANCHA });
            await tamano(page, texto);
            let antes = 0;
            for (let p = 0; p <= c.pasos; p += 1) {
              await paso(page).fill(String(p));
              await reposar(page);
              const visto = await avisoDeListaVacia(page);
              avisos += visto.avisos;
              // Si desaparece un aviso, el que se va se ha medido.
              if (p > 0 && visto.avisos < antes) expect(visto.salientes, `se vio el aviso saliente en el paso ${p}`).toBeGreaterThan(0);
              antes = visto.avisos;
              for (const m of visto.mal) mal.add(`${ancho}×${alto} ${texto} %, paso ${p}: ${m}`);
            }
          }
        }
        expect(avisos, 'alguna lista se ve vacía').toBeGreaterThan(0);
        expect([...mal]).toEqual([]);
      });
    }
  });
}

