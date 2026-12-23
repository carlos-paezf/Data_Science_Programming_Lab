// Bloque B: enlaces con versión, tabla del apartado 3 y entrada deliberada en evaluación.
import type { Browser, Page } from '@playwright/test';
import { abrir, BASES, boton, combo, cursor, desplegar, expect, iniciar, modo, opciones, paso, region, revelar, ruta, test, vigilarContexto } from './apoyo';
import { casaCadaUna, evaluacion, OPCIONES_REF1, OPCIONES_REF3, OPCIONES_VACIA, TITULOS, variante, VARIANTES, type Variante } from './contrato';

const AVISO = /predicci[oó]n bloqueada/i;
const enlaceConflicto = (page: Page, neutra?: string) =>
  page.getByRole('link', { name: neutra ? `Abrir la evaluación de la ${neutra} en otra pestaña` : /^Abrir la evaluación de la Versión \d+ en otra pestaña$/ });
const versionVisible = (page: Page, v: Variante) => expect(page.getByText(`Evaluación formativa · ${v.neutra}`)).toBeVisible();
const textosDeOpciones = async (page: Page) => (await opciones(page).locator('label').allInnerTexts()).map((t) => t.trim()).sort();
const ir = (page: Page, hash: string) => page.evaluate((h) => (location.hash = h.replace(/^\.\/[^#]*/, '')), hash);

/** Bloqueada, en el programa pedido y sin selección. */
async function bloqueada(page: Page, v: Variante) {
  await expect(boton(page, 'Revelar respuesta')).toBeVisible();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(v.titulo);
  await expect(page.locator('[data-linea] code')).toHaveText(v.codigo);
  await versionVisible(page, v);
  await expect(paso(page)).toHaveValue(String(v.pausa));
  await expect(paso(page)).toHaveAttribute('max', String(v.pausa));
  await expect(paso(page)).toHaveAttribute('aria-valuetext', `Línea ${v.pausa}`);
  await expect(opciones(page).getByRole('radio', { checked: true })).toHaveCount(0);
}

/** Ni la URL ni el DOM bloqueado nombran el resultado ni la variante. */
async function sinPistas(page: Page, v: Variante) {
  expect(new URL(page.url()).hash).toBe(`#/caso/${v.capitulo}?modo=evaluacion&v=${v.version}`);
  const dom = await page.evaluate(() => document.documentElement.outerHTML);
  const cdp = await page.context().newCDPSession(page);
  const { nodes } = await cdp.send('Accessibility.getFullAXTree');
  await cdp.detach();
  const arbol = nodes.map((n) => `${n.name?.value ?? ''} ${n.description?.value ?? ''} ${n.value?.value ?? ''}`).join('\n');
  for (const hermana of VARIANTES.filter((x) => x.capitulo === v.capitulo)) {
    expect.soft(dom.includes(hermana.etiqueta) || arbol.includes(hermana.etiqueta), `etiqueta real «${hermana.etiqueta}»`).toBe(false);
    if (hermana.excepcion) expect.soft(dom, 'mensaje de la excepción').not.toContain(hermana.excepcion.mensaje);
  }
  expect.soft(dom).not.toMatch(/class="[^"]*\b(correcta|incorrecta)\b|Elegiste:|Respuesta:|Ver las demás alternativas/);
}

async function contextoLimpio(browser: Browser, baseURL: string) {
  const context = await browser.newContext({ baseURL, viewport: { width: 1280, height: 720 } });
  const problemas = await vigilarContexto(context, baseURL);
  return { context, problemas, page: await context.newPage() };
}

for (const base of BASES) {
  for (const v of VARIANTES) {
    test(`${base ? 'subruta' : 'raíz'}: enlace copiado abre el mismo programa en un contexto limpio (${v.nombre})`, async ({ page, context, browser, baseURL }) => {
      await context.grantPermissions(['clipboard-read', 'clipboard-write']);
      await abrir(page, ruta(v.capitulo, v.variante, 'presentacion', base));
      await iniciar(page);
      await bloqueada(page, v);
      await sinPistas(page, v);
      const textos = await textosDeOpciones(page);
      const casa = (patrones: readonly RegExp[]) => expect(casaCadaUna(textos, patrones), textos.join(' | ')).toBe(true);
      if (v.nombre === 'indices/vacia') casa(OPCIONES_VACIA);
      else if (v.capitulo === 'referencias') casa(v.variante.endsWith('fuera') ? OPCIONES_REF3 : OPCIONES_REF1);
      else if (v.capitulo === 'indices') {
        expect(textos.filter((t) => /^Ninguna.*IndexError/.test(t))).toHaveLength(1);
        expect(textos.filter((t) => !t.startsWith('Ninguna'))).toHaveLength(3);
      } else {
        expect(textos.filter((t) => t.includes('ValueError'))).toHaveLength(1);
        expect(textos.filter((t) => t.includes('tipo str'))).toHaveLength(2);
        expect(textos.filter((t) => t.includes('tipo int'))).toHaveLength(1);
      }
      expect(new Set(textos).size).toBe(4);
      expect(textos).toHaveLength(4);

      await desplegar(page);
      await boton(page, 'Copiar enlace').click();
      await expect(page.getByText('Enlace copiado')).toBeVisible();
      const copiado = await page.evaluate(() => navigator.clipboard.readText());
      expect(copiado, 'barra = copiado').toBe(page.url());
      expect(copiado).toBe(`${baseURL}${base}#/caso/${v.capitulo}?modo=evaluacion&v=${v.version}`);

      const limpio = await contextoLimpio(browser, baseURL!);
      await limpio.page.goto(copiado);
      await bloqueada(limpio.page, v);
      await sinPistas(limpio.page, v);
      expect(await textosDeOpciones(limpio.page), 'mismas opciones').toEqual(textos);
      await limpio.page.reload();
      await bloqueada(limpio.page, v);
      await limpio.context.close();
      expect(limpio.problemas).toEqual([]);
    });
  }
}

test('las versiones van intercaladas y el selector de evaluación se ordena por versión', async ({ page }) => {
  for (const capitulo of ['tipos', 'indices', 'referencias'] as const) {
    const delCapitulo = VARIANTES.filter((v) => v.capitulo === capitulo).sort((a, b) => a.version.localeCompare(b.version));
    await page.goto('about:blank');
    await abrir(page, evaluacion(capitulo, '01'));
    await expect(combo(page, 'Variante').locator('option')).toHaveText(delCapitulo.map((v) => v.neutra));
    for (const v of delCapitulo) {
      await combo(page, 'Variante').selectOption({ label: v.neutra });
      await bloqueada(page, v);
      await expect(page).toHaveURL(new RegExp(`modo=evaluacion&v=${v.version}$`));
    }
  }
});

const alias = variante('referencias/alias'); // predeterminada, versión 03
const copia = variante('referencias/copia'); // versión 02

test('sin nada guardado: con versión, sin versión y enlace antiguo con y sin variante', async ({ page }) => {
  for (const [hash, v] of [
    [evaluacion('referencias', '02'), copia],
    [evaluacion('referencias'), alias],
    ['./#/caso/referencias?modo=evaluacion&variante=copia', copia],
    ['./#/caso/referencias?variante=copia&modo=evaluacion', copia],
  ] as const) {
    await page.goto('./');
    await page.evaluate(() => sessionStorage.clear());
    await page.goto('about:blank');
    await abrir(page, hash);
    await bloqueada(page, v);
    await expect(page, 'se normaliza a v').toHaveURL(new RegExp(`#/caso/referencias\\?modo=evaluacion&v=${v.version}$`));
    await expect(enlaceConflicto(page)).toHaveCount(0);
  }
});

// Las versiones hermanas ofrecen exactamente las mismas opciones: el texto no delata cuál se está viendo.
test('las opciones no distinguen entre versiones hermanas', async ({ page }) => {
  const de = async (capitulo: string, version: string) => {
    await page.goto('about:blank');
    await abrir(page, evaluacion(capitulo as Variante['capitulo'], version));
    return textosDeOpciones(page);
  };
  for (const [capitulo, versiones] of [['referencias', ['03', '02']], ['referencias', ['01', '04']], ['indices', ['01', '03', '04']]] as const) {
    const primera = await de(capitulo, versiones[0]);
    for (const version of versiones.slice(1)) expect(await de(capitulo, version), `${capitulo} v=${version}`).toEqual(primera);
  }
});

test('bloqueada X, llega la evaluación de X: conserva la selección y no avisa', async ({ page }) => {
  await abrir(page, evaluacion('referencias', '02'));
  await opciones(page).getByRole('radio', { name: copia ? OPCIONES_REF1[1] : '' }).check();
  await page.reload();
  await expect(opciones(page).getByRole('radio', { name: OPCIONES_REF1[1] })).toBeChecked();
  await expect(page.getByText(AVISO)).toHaveCount(0);
  await expect(enlaceConflicto(page)).toHaveCount(0);
});

for (const base of BASES) {
  test(`${base ? 'subruta' : 'raíz'}: bloqueada X resiste sin versión, otro modo, ruta no válida, historial y recarga, con aviso`, async ({ page }) => {
    await abrir(page, evaluacion('referencias', '02', base));
    await opciones(page).getByRole('radio', { name: OPCIONES_REF1[0] }).check();
    for (const hash of ['#/caso/referencias', '#/caso/referencias?modo=evaluacion', '#/caso/referencias?modo=presentacion', '#/caso/referencias?variante=copia&modo=exploracion', '#/caso/referencias?modo=zzz', '#/caso/referencias?v=2']) {
      await ir(page, './#/');
      await ir(page, hash);
      await expect(page.getByRole('status'), hash).toContainText(AVISO);
      await expect(page.locator('[data-linea="L2"] code'), hash).toHaveText('prueba = cupos.copy()');
      await expect(opciones(page).getByRole('radio', { name: OPCIONES_REF1[0] })).toBeChecked();
      await expect(page, hash).toHaveURL(/modo=evaluacion&v=02$/);
    }
    await page.goBack();
    await expect(page).toHaveURL(/#\/$|modo=evaluacion&v=02$/);
    await page.goForward();
    await expect(page).toHaveURL(/modo=evaluacion&v=02$/);
    await page.reload();
    await expect(page.locator('[data-linea="L2"] code')).toHaveText('prueba = cupos.copy()');
    await expect(boton(page, 'Revelar respuesta')).toBeVisible();
  });
}

for (const base of BASES) {
  for (const [nombre, hash] of [
    ['evaluación con v', '#/caso/referencias?modo=evaluacion&v=03'],
    ['evaluación con variante (enlace antiguo)', '#/caso/referencias?modo=evaluacion&variante=alias'],
    ['presentación con variante', '#/caso/referencias?variante=alias&modo=presentacion'],
    ['exploración con v', '#/caso/referencias?v=03&modo=exploracion'],
  ] as const) {
    test(`${base ? 'subruta' : 'raíz'}: conflicto al pedir otra versión (${nombre}): aviso, pestaña aislada y recarga`, async ({ page, context }) => {
      await abrir(page, evaluacion('referencias', '02', base));
      await opciones(page).getByRole('radio', { name: OPCIONES_REF1[0] }).check();
      await ir(page, './#/');
      await ir(page, hash);
      const enlace = enlaceConflicto(page, alias.neutra);
      for (const fase of ['al llegar', 'tras recargar']) {
        await expect(enlace, fase).toBeVisible();
        await expect(enlace).toHaveAttribute('target', '_blank');
        await expect(enlace).toHaveAttribute('rel', /noopener/);
        await expect(page.locator('[data-linea="L2"] code')).toHaveText('prueba = cupos.copy()');
        await expect(opciones(page).getByRole('radio', { name: OPCIONES_REF1[0] })).toBeChecked();
        await expect(page, 'el conflicto no viaja en la URL').toHaveURL(/#\/caso\/referencias\?modo=evaluacion&v=02$/);
        if (fase === 'al llegar') await page.reload();
      }
      const [otra] = await Promise.all([context.waitForEvent('page'), enlace.click()]);
      await bloqueada(otra, alias);
      expect(await otra.evaluate(() => sessionStorage.getItem('dspl:evaluacion') ?? ''), 'sessionStorage propio').not.toMatch(/"(varianteId)":"copia"/);
      expect(new URL(otra.url()).pathname).toBe(`/${base}`);
      await expect(enlaceConflicto(otra)).toHaveCount(0);
      await expect(opciones(page).getByRole('radio', { name: OPCIONES_REF1[0] }), 'la primera no cambia').toBeChecked();
    });
  }
}

test('el conflicto desaparece al revelar y al cambiar de versión', async ({ page }) => {
  for (const salida of ['revelar', 'cambiar'] as const) {
    await page.goto('./');
    await page.evaluate(() => sessionStorage.clear());
    await page.goto('about:blank');
    await abrir(page, evaluacion('referencias', '02'));
    await ir(page, './#/caso/referencias?modo=evaluacion&v=03');
    await expect(enlaceConflicto(page)).toBeVisible();
    if (salida === 'revelar') await revelar(page);
    else await combo(page, 'Variante').selectOption({ label: 'Versión 4' });
    await expect(enlaceConflicto(page)).toHaveCount(0);
  }
});

for (const [nombre, v, llega, esperada] of [
  ['evaluación de X explícita', copia, '#/caso/referencias?modo=evaluacion&v=02', 'revelada'],
  ['sin versión con X predeterminada', alias, '#/caso/referencias?modo=evaluacion', 'revelada'],
  ['enlace antiguo de X', copia, '#/caso/referencias?modo=evaluacion&variante=copia', 'revelada'],
  ['sin versión con X no predeterminada (S10)', copia, '#/caso/referencias?modo=evaluacion', alias],
  ['evaluación de otra versión', copia, '#/caso/referencias?modo=evaluacion&v=04', variante('referencias/copia-fuera')],
  ['enlace antiguo de otra variante', alias, '#/caso/referencias?modo=evaluacion&variante=copia', copia],
] as const) {
  test(`revelada X, llega ${nombre}`, async ({ page }) => {
    await abrir(page, evaluacion('referencias', v.version));
    await revelar(page);
    await ir(page, './#/');
    await ir(page, llega);
    if (esperada === 'revelada') {
      await expect(boton(page, 'Nueva predicción')).toBeVisible();
      await versionVisible(page, v);
    } else await bloqueada(page, esperada);
    await expect(enlaceConflicto(page)).toHaveCount(0);
  });
}

test('revelada X, llega otro modo: se abre y la revelación se olvida', async ({ page }) => {
  await abrir(page, evaluacion('referencias', '02'));
  await revelar(page);
  await ir(page, './#/caso/referencias?variante=alias&modo=exploracion');
  await expect(modo(page, 'Exploración')).toBeChecked();
  await expect(region(page, 'Predicción')).toHaveCount(0);
  await ir(page, './#/caso/referencias?modo=evaluacion&v=02');
  await bloqueada(page, copia);
});

test('revelada X y ruta no válida: se muestra el error y se conserva lo guardado', async ({ page }) => {
  await abrir(page, evaluacion('referencias', '02'));
  await revelar(page);
  await ir(page, './#/caso/referencias?modo=zzz');
  await expect(page.getByRole('alert')).toBeVisible();
  await ir(page, './#/caso/referencias?modo=evaluacion&v=02');
  await expect(boton(page, 'Nueva predicción')).toBeVisible();
});

test('salir de la evaluación solo revelada: pasa a Presentación y conserva la línea', async ({ page }) => {
  await abrir(page, evaluacion('referencias', '02'));
  await expect(boton(page, 'Salir de la evaluación')).toHaveCount(0);
  await expect(page.getByRole('radiogroup', { name: 'Modo' })).toHaveCount(0);
  await expect(boton(page, 'Iniciar evaluación')).toHaveCount(0);
  await revelar(page);
  await expect(page.getByRole('radiogroup', { name: 'Modo' })).toHaveCount(0);
  await boton(page, 'Salir de la evaluación').click();
  await expect(modo(page, 'Presentación')).toBeChecked();
  expect(await cursor(page)).toBe(2);
  await expect(page).toHaveURL(/modo=presentacion&v=02$/);
});

for (const [nombre, consulta] of [
  ['v sin ceros', 'modo=evaluacion&v=2'],
  ['v inexistente', 'modo=evaluacion&v=09'],
  ['v vacío', 'modo=evaluacion&v='],
  ['v repetido', 'modo=evaluacion&v=02&v=03'],
  ['v y variante', 'modo=evaluacion&v=02&variante=copia'],
  ['v y variante en presentación', 'variante=copia&modo=presentacion&v=02'],
  ['v inexistente en exploración', 'modo=exploracion&v=2'],
] as const) {
  for (const base of BASES) {
    test(`${base ? 'subruta' : 'raíz'}: ${nombre} es un error recuperable`, async ({ page }) => {
      await page.goto(`./${base}#/caso/referencias?${consulta}`);
      await expect(page.getByRole('alert')).toBeVisible();
      await expect(page.getByRole('slider')).toHaveCount(0);
      await page.getByRole('link', { name: /con los valores predeterminados/ }).click();
      await expect(paso(page)).toBeVisible();
    });
  }
}

test('v también vale fuera de la evaluación', async ({ page }) => {
  for (const m of ['presentacion', 'exploracion']) {
    await page.goto('about:blank');
    await abrir(page, `./#/caso/referencias?modo=${m}&v=02`);
    await expect(page.locator('[data-linea] code')).toHaveText(copia.codigo);
    await expect(page).toHaveURL(new RegExp(`modo=${m}&v=02$`));
  }
});

for (const inicial of ['Presentación', 'Exploración'] as const) {
  test(`las flechas en «Modo» desde ${inicial} nunca entran en evaluación`, async ({ page }) => {
    await abrir(page, ruta('referencias', 'alias', inicial === 'Presentación' ? 'presentacion' : 'exploracion'));
    await expect(page.getByRole('radiogroup', { name: 'Modo' }).getByRole('radio')).toHaveCount(2);
    await modo(page, inicial).focus();
    for (const tecla of ['ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'End', 'Home']) {
      await page.keyboard.press(tecla);
      await expect(page.getByRole('radiogroup', { name: 'Modo' }).getByRole('radio', { checked: true })).toHaveCount(1);
      await expect(region(page, 'Predicción')).toHaveCount(0);
    }
    expect(await page.evaluate(() => sessionStorage.getItem('dspl:evaluacion'))).toBeNull();
  });
}

for (const tecla of ['Enter', 'Space'] as const) {
  test(`«Iniciar evaluación» con ${tecla} mantenida lleva a la pregunta y no encadena`, async ({ page }) => {
    await abrir(page, ruta('tipos', 'texto'));
    await boton(page, 'Iniciar evaluación').focus();
    for (let i = 0; i < 5; i += 1) await page.keyboard.down(tecla);
    await page.keyboard.up(tecla);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(TITULOS.tipos);
    await expect(boton(page, 'Revelar respuesta')).toBeVisible();
    await expect(page.locator(':focus')).toHaveText(variante('tipos/texto').pregunta);
    await expect(boton(page, 'Confirmar revelación')).toHaveCount(0);
    await expect(opciones(page).getByRole('radio', { checked: true })).toHaveCount(0);
  });
}
