// Enlaces con versión (sin cambios de formato), sesión guardada de §3 y entrada deliberada en autoevaluación.
import type { Browser, Page } from '@playwright/test';
import { abrir, BASES, boton, combo, copiarEnlace, ejecutar, elegir, expect, iniciar, modo, opciones, paso, pregunta, region, revelar, ruta, test, vigilarContexto, esperarCodigo } from './apoyo';
import { textoOpcion } from './contenido';
import { casaCadaUna, evaluacion, OPCIONES_REF1, OPCIONES_REF3, OPCIONES_VACIA, TITULOS, variante, VARIANTES, type Variante } from './contrato';
import { varianteDe } from './contenido';

const textosDeOpciones = async (page: Page) => (await opciones(page).locator('label').allInnerTexts()).map((t) => t.trim()).sort();
const irAPausa = async (page: Page, v: Variante) => {
  for (let i = 0; i < v.pausa; i += 1) await page.keyboard.press('ArrowRight');
  await expect(paso(page)).toHaveValue(String(v.pausa));
};

async function sinResponder(page: Page, v: Variante) {
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(v.titulo);
  await esperarCodigo(page, v.codigo);
  await expect(page.getByText(`Autoevaluación · ${v.neutra}`)).toBeVisible();
  await expect(pregunta(page)).toHaveText(v.pregunta);
  await expect(paso(page), 'abre en p*').toHaveValue(String(v.pausa));
  await expect(opciones(page).getByRole('radio', { checked: true })).toHaveCount(0);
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
      await abrir(page, ruta(v.capitulo, v.variante, 'exploracion', base));
      await iniciar(page);
      await irAPausa(page, v);
      const textos = await textosDeOpciones(page);
      const casa = (patrones: readonly RegExp[]) => expect(casaCadaUna(textos, patrones), textos.join(' | ')).toBe(true);
      if (v.nombre === 'indices/vacia') casa(OPCIONES_VACIA);
      else if (v.capitulo === 'referencias') casa(v.variante.endsWith('fuera') ? OPCIONES_REF3 : OPCIONES_REF1);
      else if (v.capitulo === 'indices') {
        expect(textos.filter((t) => /^Ninguna.*IndexError/.test(t))).toHaveLength(1);
        expect(textos.filter((t) => !t.startsWith('Ninguna'))).toHaveLength(3);
      } else if (v.capitulo === 'tipos') {
        expect(textos.filter((t) => t.includes('ValueError'))).toHaveLength(1);
        expect(textos.filter((t) => t.includes('tipo str'))).toHaveLength(2);
        expect(textos.filter((t) => t.includes('tipo int'))).toHaveLength(1);
      } else {
        // Formas nuevas: las opciones del programa de esta variante, en su orden.
        expect(textos).toEqual(varianteDe(v.capitulo, v.variante).prediccion.opciones.map((o) => o.texto).sort());
      }
      const cuantas = varianteDe(v.capitulo, v.variante).prediccion.opciones.length;
      expect(new Set(textos).size).toBe(cuantas);
      expect(textos).toHaveLength(cuantas);

      await copiarEnlace(page);
      await expect(page.getByText('Enlace copiado')).toBeVisible();
      const copiado = await page.evaluate(() => navigator.clipboard.readText());
      expect(copiado, 'barra = copiado').toBe(page.url());
      expect(copiado).toBe(`${baseURL}${base}#/caso/${v.capitulo}?modo=evaluacion&v=${v.version}`);

      const limpio = await contextoLimpio(browser, baseURL!);
      await limpio.page.goto(copiado);
      await sinResponder(limpio.page, v);
      await irAPausa(limpio.page, v);
      expect(await textosDeOpciones(limpio.page), 'mismas opciones').toEqual(textos);
      await limpio.context.close();
      expect(limpio.problemas).toEqual([]);
    });
  }
}

test('las versiones van intercaladas y el selector de autoevaluación se ordena por versión', async ({ page }) => {
  for (const capitulo of Object.keys(TITULOS) as (keyof typeof TITULOS)[]) {
    const delCapitulo = VARIANTES.filter((v) => v.capitulo === capitulo).sort((a, b) => a.version.localeCompare(b.version));
    await page.goto('about:blank');
    await abrir(page, evaluacion(capitulo, '01'));
    await expect(combo(page, 'Variante').locator('option')).toHaveText(delCapitulo.map((v) => v.neutra));
    for (const v of delCapitulo) {
      await combo(page, 'Variante').selectOption({ label: v.neutra });
      await expect(page).toHaveURL(new RegExp(`modo=evaluacion&v=${v.version}$`));
      await esperarCodigo(page, v.codigo);
      await expect(opciones(page).getByRole('radio', { checked: true })).toHaveCount(0);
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
    await sinResponder(page, v);
    await expect(page, 'se normaliza a v').toHaveURL(new RegExp(`#/caso/referencias\\?modo=evaluacion&v=${v.version}$`));
  }
});

// Las versiones hermanas ofrecen exactamente las mismas opciones: el texto no delata cuál se está viendo.
test('las opciones no distinguen entre versiones hermanas', async ({ page }) => {
  const de = async (capitulo: 'referencias' | 'indices', version: string) => {
    await page.goto('about:blank');
    await abrir(page, evaluacion(capitulo, version));
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    return textosDeOpciones(page);
  };
  for (const [capitulo, versiones] of [['referencias', ['03', '02']], ['referencias', ['01', '04']], ['indices', ['01', '03', '04']]] as const) {
    const primera = await de(capitulo, versiones[0]);
    for (const version of versiones.slice(1)) expect(await de(capitulo, version), `${capitulo} v=${version}`).toEqual(primera);
  }
});

// §3: solo se restaura si la ruta nombra la versión y coinciden variante y modo.
for (const [nombre, hash, restaura] of [
  ['la misma versión', '#/caso/referencias?modo=exploracion&v=02', true],
  ['enlace antiguo de la variante', '#/caso/referencias?variante=copia&modo=exploracion', true],
  ['sin versión', '#/caso/referencias?modo=exploracion', false],
  ['otro modo', '#/caso/referencias?modo=evaluacion&v=02', false],
  ['otra versión', '#/caso/referencias?modo=exploracion&v=04', false],
] as const) {
  test(`sesión guardada y llega ${nombre}`, async ({ page }) => {
    await abrir(page, ruta('referencias', 'copia', 'exploracion'));
    await ejecutar(page).click();
    await ejecutar(page).click();
    await elegir(page, textoOpcion('referencias', 'copia'));
    await page.evaluate(() => (location.hash = '#/'));
    await page.evaluate((h) => (location.hash = h), hash);
    // La autoevaluación abre en p*; lo que distingue que no se restauró es que no hay opción marcada.
    await expect(paso(page)).toHaveValue(restaura || hash.includes('evaluacion') ? '2' : '0');
    if (!restaura) await expect(page.locator('input[type="radio"]:checked')).toHaveCount(0);
    if (restaura) await expect(opciones(page).getByRole('radio', { name: textoOpcion('referencias', 'copia'), exact: true })).toBeChecked();
  });
}

test('una ruta no válida muestra el error y no toca lo guardado', async ({ page }) => {
  await abrir(page, ruta('referencias', 'copia', 'exploracion'));
  await ejecutar(page).click();
  await ejecutar(page).click();
  await revelar(page);
  await page.evaluate(() => (location.hash = '#/caso/referencias?modo=zzz'));
  await expect(page.getByRole('alert')).toBeVisible();
  await page.evaluate(() => (location.hash = '#/caso/referencias?modo=exploracion&v=02'));
  await expect(region(page, 'Predicción')).toContainText('Viste la explicación sin responder.');
});

// §2 y §3: lo guardado se valida entero; lo manipulado no abre nada que no se haya resuelto.
for (const [nombre, cambio] of [
  ['cursor fuera del límite', { cursor: 9 }],
  ['cursor no entero', { cursor: 1.5 }],
  ['opción inexistente', { opcion: 'zz' }],
  ['comprobada sin opción', { resolucion: 'comprobada', opcion: null }],
] as const) {
  test(`dspl:estudio con ${nombre}: se descarta sin romper`, async ({ page }) => {
    await abrir(page, ruta('referencias', 'copia', 'exploracion'));
    await ejecutar(page).click();
    await page.evaluate((c) => {
      const clave = Object.keys(sessionStorage).find((k) => k.startsWith('dspl:estudio'))!;
      const dato = JSON.parse(sessionStorage.getItem(clave)!);
      Object.assign(dato.referencias.copia.exploracion, c);
      sessionStorage.setItem(clave, JSON.stringify(dato));
    }, cambio);
    await page.reload();
    await expect(paso(page)).toHaveValue('0');
    await expect(page.getByRole('alert')).toHaveCount(0);
    await expect(boton(page, 'Volver a intentar')).toHaveCount(0);
  });
}

test('dspl:estudio con otra variante: se descarta sin romper', async ({ page }) => {
  await abrir(page, ruta('referencias', 'copia', 'exploracion'));
  await ejecutar(page).click();
  await page.evaluate(() => {
    const dato = JSON.parse(sessionStorage.getItem('dspl:estudio')!);
    sessionStorage.setItem('dspl:estudio', JSON.stringify({ referencias: { nada: dato.referencias.copia } }));
  });
  await page.reload();
  await expect(paso(page)).toHaveValue('0');
  await expect(page.getByRole('alert')).toHaveCount(0);
});

test('lo guardado con el formato anterior se retoma, con su estudio de origen', async ({ page }) => {
  await abrir(page, ruta('referencias', 'copia', 'exploracion'));
  await page.evaluate(() => {
    const origen = { varianteId: 'alias', cursor: 1, resolucion: 'pendiente', opcionElegida: null, pistas: 0 };
    const anterior = { varianteId: 'copia', modo: 'evaluacion', cursor: 2, resolucion: 'comprobada', opcion: 'o2', pistas: 0, origen };
    sessionStorage.setItem('dspl:estudio', JSON.stringify({ referencias: anterior }));
  });
  await page.goto('about:blank');
  await abrir(page, ruta('referencias', 'copia', 'evaluacion'));
  await expect(region(page, 'Predicción')).toContainText('Elegiste:');
  await abrir(page, ruta('referencias', 'alias', 'exploracion'));
  await expect(paso(page)).toHaveValue('1');
});

test('v también vale fuera de la autoevaluación', async ({ page }) => {
  for (const m of ['presentacion', 'exploracion']) {
    await page.goto('about:blank');
    await abrir(page, `./#/caso/referencias?modo=${m}&v=02`);
    await esperarCodigo(page, copia.codigo);
    await expect(page).toHaveURL(new RegExp(`modo=${m}&v=02$`));
  }
});

for (const [nombre, consulta] of [
  ['v sin ceros', 'modo=evaluacion&v=2'],
  ['v inexistente', 'modo=evaluacion&v=09'],
  ['v vacío', 'modo=evaluacion&v='],
  ['v repetido', 'modo=evaluacion&v=02&v=03'],
  ['v y variante', 'modo=evaluacion&v=02&variante=copia'],
  ['v y variante en presentación', 'variante=copia&modo=presentacion&v=02'],
  ['v inexistente en Estudiar', 'modo=exploracion&v=2'],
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

for (const inicial of ['Presentación', 'Estudiar'] as const) {
  test(`las flechas en «Modo» desde ${inicial} nunca entran en autoevaluación`, async ({ page }) => {
    await abrir(page, ruta('referencias', 'alias', inicial === 'Presentación' ? 'presentacion' : 'exploracion'));
    await boton(page, 'Opciones').click();
    await expect(page.getByRole('radiogroup', { name: 'Modo' }).getByRole('radio')).toHaveCount(2);
    await modo(page, inicial).focus();
    for (const tecla of ['ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'End', 'Home']) {
      await page.keyboard.press(tecla);
      // Si elegir un modo cerrara el diálogo, se vuelve a abrir.
      if (!(await page.locator('dialog:modal').count())) {
        await boton(page, 'Opciones').click();
        await page.getByRole('radiogroup', { name: 'Modo' }).getByRole('radio', { checked: true }).focus();
      }
      await expect(page.getByRole('radiogroup', { name: 'Modo' }).getByRole('radio', { checked: true })).toHaveCount(1);
      await expect(boton(page, 'Volver a estudiar')).toHaveCount(0);
    }
    expect(page.url()).not.toContain('evaluacion');
  });
}

for (const tecla of ['Enter', 'Space'] as const) {
  test(`«Autoevaluarme» con ${tecla} mantenida lleva a la pregunta y no encadena`, async ({ page }) => {
    await abrir(page, ruta('tipos', 'texto', 'exploracion'));
    await boton(page, 'Opciones').click();
    await boton(page, 'Autoevaluarme').focus();
    for (let i = 0; i < 5; i += 1) await page.keyboard.down(tecla);
    await page.keyboard.up(tecla);
    await expect(boton(page, 'Volver a estudiar')).toBeVisible();
    await expect(page.locator('dialog:modal')).toHaveCount(0);
    await expect(page.locator(':focus')).toHaveText(variante('tipos/texto').pregunta);
    await expect(paso(page)).toHaveValue('1');
    await expect(opciones(page).getByRole('radio', { checked: true })).toHaveCount(0);
    await expect(boton(page, 'Volver a intentar')).toHaveCount(0);
  });
}
