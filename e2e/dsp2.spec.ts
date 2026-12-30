// Los tres casos de DSP-2: recorridos desde el índice, predicción, retroceso, salida, excepciones, expresión, enlaces,
// recarga, autoevaluación y compuerta. Líneas y resultados esperados: escritos desde el encargo o tomados de la matriz
// hecha a mano y de la referencia CPython, nunca del motor.
import type { Page } from '@playwright/test';
import {
  abrir, avanzar, avanzarA, BASES, boton, caso, casos, esperarSalida, nuevos, comprobarRespuesta, contadorDe, copiarEnlace, expect, iniciar,
  lineaActiva, maximoPendiente, opciones, paso, ponerModo, pregunta, principal, region, reposar, revelar, rotuloAvance, ruta, test,
  type Caso, esperarCodigo,
} from './apoyo';
import { capitulos } from '../src/content';
import { varianteDe } from './contenido';
import { evaluacion, RETO_CORRECTA, SIGUIENTE, SITUACIONES, TITULOS, variante } from './contrato';

/** Los capítulos con forma nueva y su variante predeterminada salen de la matriz y del contenido. */
const NUEVOS = [...new Set(nuevos.map((c) => c.capitulo))] as (keyof typeof TITULOS)[];
const PRIMERA = Object.fromEntries(capitulos.map((c) => [c.id, c.variantePredeterminada]));
const reto = (page: Page) => page.locator('main details').filter({ hasText: 'Reto: aplica la idea en otra situación' });
const veredicto = (page: Page) => region(page, 'Predicción');
const definicion = (c: Caso) => varianteDe(c.capitulo, c.variante);

async function hastaLaPausa(page: Page, c: Caso) {
  for (let p = 1; p <= c.pausa; p += 1) await avanzarA(page, c, p);
  await expect(opciones(page)).toBeVisible();
}
async function hastaElFinal(page: Page, c: Caso, desde = c.pausa) {
  for (let p = desde + 1; p <= c.pasos; p += 1) await avanzarA(page, c, p);
  await expect(avanzar(page)).toHaveCount(0);
}
async function sinElegir(page: Page, c: Caso) {
  await expect(opciones(page).getByRole('radio', { checked: true })).toHaveCount(0);
  await expect(paso(page)).toHaveValue(String(c.pausa));
  await expect(veredicto(page)).not.toContainText(/Correcta\.|No es correcta|Respuesta:|Elegiste:|Pista \d de/);
}
/** Lo que se ve de un paso: contador, línea, memoria (con vuelta, decisión y ámbito) y salida. */
const foto = async (page: Page) => {
  await reposar(page);
  return {
    contador: await paso(page).getAttribute('aria-valuetext'),
    linea: await lineaActiva(page),
    diagrama: (await region(page, 'Diagrama').innerText()).replace(/\s+/g, ' '),
    texto: (await region(page, 'Diagrama').locator('p.sr-only').first().textContent())!,
  };
};

// ---- 1. Recorridos completos desde el índice ----
for (const base of BASES) {
  for (const capitulo of NUEVOS) {
    test(`${base ? 'subruta' : 'raíz'}: del índice al reto y a la última variante de ${capitulo}`, { tag: '@critico' }, async ({ page }) => {
      test.slow();
      await page.goto(`./${base}`);
      await page.getByRole('link', { name: TITULOS[capitulo], exact: true }).click();
      await expect(page).toHaveURL(new RegExp(`modo=presentacion&v=${variante(`${capitulo}/${PRIMERA[capitulo]}`).version}$`));
      // La tarjeta abre Presentación; el recorrido con predicción y reto es el de Estudiar.
      await ponerModo(page, 'Estudiar');
      await expect(page).toHaveURL(new RegExp(`modo=exploracion&v=${variante(`${capitulo}/${PRIMERA[capitulo]}`).version}$`));
      await expect(page.getByText(SITUACIONES[capitulo])).toBeVisible();

      let v: string = PRIMERA[capitulo]!;
      const vistas: string[] = [];
      for (;;) {
        const c = caso(`${capitulo}/${v}`);
        vistas.push(v);
        await expect(pregunta(page)).toHaveText(definicion(c).consigna);
        await hastaLaPausa(page, c);
        await expect(pregunta(page)).toHaveText(definicion(c).prediccion.pregunta);
        await opciones(page).getByRole('radio', { name: definicion(c).prediccion.opciones.find((o) => !o.correcta)!.texto, exact: true }).check();
        await comprobarRespuesta(page).click();
        await expect(veredicto(page)).toContainText('No es correcta.');
        await boton(page, 'Volver a intentar').click();
        await sinElegir(page, c);
        await opciones(page).getByRole('radio', { name: definicion(c).prediccion.respuesta, exact: true }).check();
        await comprobarRespuesta(page).click();
        await expect(veredicto(page)).toContainText('Correcta.');
        await hastaElFinal(page, c);
        await expect(region(page, 'Explicación')).toContainText(c.excepcion ? 'El programa se detuvo' : 'Programa terminado');
        if (c.salida.length) await expect(region(page, 'Salida').locator('pre')).toHaveText(c.salida.join('\n'));
        else await expect(region(page, 'Salida')).toContainText('Sin salida');
        await expect(region(page, 'Explicación')).toContainText(definicion(c).cierre.idea);

        await reto(page).locator('summary').click();
        const bien = definicion(c).transferencia.opciones.find((o) => o.correcta)!;
        expect(bien.texto).toBe(RETO_CORRECTA[c.nombre]);
        await reto(page).getByRole('radio', { name: bien.texto, exact: true }).check();
        await reto(page).getByRole('button', { name: 'Comprobar el reto' }).click();
        await expect(reto(page)).toContainText(bien.explicacion);
        await reto(page).getByRole('button', { name: 'Repetir el reto' }).click();
        await expect(reto(page).getByRole('radio', { checked: true })).toHaveCount(0);

        if (await boton(page, 'Ver la idea clave').count()) await boton(page, 'Ver la idea clave').click();
        const siguiente = SIGUIENTE[c.nombre];
        if (!siguiente) break;
        await expect(principal(page)).toHaveText(siguiente[1]);
        // E1: la acción que cambia de ejercicio tiene que llevar 700 ms en pantalla.
        await page.waitForTimeout(750);
        await principal(page).click();
        v = siguiente[0];
        await expect(page).toHaveURL(new RegExp(`v=${variante(`${capitulo}/${v}`).version}$`));
        await expect(paso(page)).toHaveValue('0');
        await expect(pregunta(page)).toBeFocused();
      }
      expect(vistas.sort(), 'la cadena recorre todas').toEqual(nuevos.filter((c) => c.capitulo === capitulo).map((c) => c.variante).sort());
      await expect(principal(page)).toHaveText('Elegir otro caso');
      await page.waitForTimeout(750);
      await principal(page).click();
      await expect(page.getByRole('link', { name: TITULOS[capitulo], exact: true })).toBeVisible();
    });
  }
}

// ---- 2. Secuencia de líneas de cada variante, escrita desde el diseño (P4 y P5) ----
const SECUENCIAS: Record<string, string> = {
  'coordenadas/sur-vertical': '1 2 3 4',
  'coordenadas/norte-vertical': '1 2 3 4',
  'coordenadas/sur-horizontal': '1 2 3 4',
  'coordenadas/sede-ausente': '1 2',
  'coordenadas/posicion-ausente': '1 2 3',
  'demoras/mayor': '1 2 3 4 5 3 4 3 4 3 4 5 3 6',
  'demoras/mayor-igual': '1 2 3 4 5 3 4 3 4 5 3 4 5 3 6',
  'demoras/sin-datos': '1 2 3 6',
  'promedio/varias': '1 5 6 2 4 6 7',
  'promedio/ninguna': '1 5 6 2 3 6 7',
  'promedio/un-cero': '1 5 6 2 4 6 7',
  'vector/lista-doble': '1 2 3 4 5',
  'vector/arreglo-doble': '1 2 3 4 5',
  'vector/arreglo-cero': '1 2 3 4 5',
  'ejes/eje-0': '1 2 3 4',
  'ejes/eje-1': '1 2 3 4',
  'ejes/sin-eje': '1 2 3 4',
  'seleccion/desde-80': '1 2 3 4 5 6 7',
  'seleccion/sobre-80': '1 2 3 4 5 6 7',
  'seleccion/desde-95': '1 2 3 4 5 6 7',
};
for (const c of nuevos) {
  test(`secuencia de líneas, y en cada paso solo la salida de CPython: ${c.nombre}`, async ({ page }) => {
    expect(SECUENCIAS[c.nombre], `Caso ${c.nombre}: escribe su secuencia de líneas en SECUENCIAS (e2e/dsp2.spec.ts)`).toBeDefined();
    const esperadas = SECUENCIAS[c.nombre]!.split(' ').map(Number);
    expect(c.visitas.map((v) => v.linea), 'matriz y diseño coinciden').toEqual(esperadas);
    await abrir(page, ruta(c.capitulo, c.variante));
    const vistas: number[] = [];
    for (let p = 1; p <= esperadas.length; p += 1) {
      await page.keyboard.press('ArrowRight');
      await expect(paso(page)).toHaveValue(String(p));
      const [linea] = await lineaActiva(page);
      vistas.push(Number(linea!.slice(1)));
      // Ni devolver un valor ni recibirlo escriben en la salida; un ciclo puede imprimir en cada vuelta.
      await esperarSalida(page, c, p);
    }
    expect(vistas).toEqual(esperadas);
    await page.keyboard.press('ArrowRight');
    await expect(paso(page), 'no hay más pasos').toHaveValue(String(esperadas.length));
  });
}

// ---- 3. Predicción: opciones, distractores, pistas y explicación sin responder ----
/** Lo que una pista no puede decir: el resultado, ni el nombre de la excepción. */
const DELATA: Record<string, RegExp> = {
  coordenadas: /KeyError|IndexError|se detiene|recibe \d/,
  demoras: /\[\s*\d|se agrega el 10|se omite el 10|muestra \[/i,
  promedio: /\b(4\.0|0\.0|None)\b|[Dd]evuelve \d/,
  vector: /\[\s*\d|se repite|cada valor se multiplica|tres ceros/i,
  ejes: /\[\s*\d|\b25\b|por columna|por fila\b/i,
  seleccion: /\b[ABC]\b|[Vv]acía|[Cc]onserva/,
};
for (const c of nuevos) {
  test(`cada opción con su explicación, las pistas y reintento limpio: ${c.nombre}`, async ({ page }) => {
    test.slow();
    const p = definicion(c).prediccion;
    await abrir(page, ruta(c.capitulo, c.variante, 'exploracion'));
    await hastaLaPausa(page, c);
    await expect(opciones(page).locator('label')).toHaveText(p.opciones.map((o) => o.texto));
    expect(p.opciones.length, 'entre tres y cuatro opciones').toBeGreaterThanOrEqual(3);
    expect(p.opciones.length).toBeLessThanOrEqual(4);
    expect(p.opciones.filter((o) => o.correcta)).toHaveLength(1);
    expect(new Set(p.opciones.map((o) => o.explicacion)).size, 'cada opción con su propia explicación').toBe(p.opciones.length);

    for (let n = 1; n <= p.pistas.length; n += 1) {
      await boton(page, 'Pedir una pista').click();
      await expect(veredicto(page)).toContainText(`Pista ${n} de ${p.pistas.length}`);
    }
    expect(p.pistas.length, 'al menos una pista').toBeGreaterThan(0);
    const delata = DELATA[c.capitulo];
    expect(delata, `Caso ${c.capitulo}: escribe en DELATA (e2e/dsp2.spec.ts) lo que sus pistas no pueden decir`).toBeDefined();
    for (const pista of p.pistas) {
      expect(pista).not.toMatch(delata!);
      expect(pista).not.toContain(p.respuesta);
    }
    await expect(paso(page), 'las pistas no avanzan').toHaveValue(String(c.pausa));
    await expect(veredicto(page)).not.toContainText(/Correcta\.|No es correcta|Respuesta:/);

    await boton(page, 'Ver explicación').click();
    await expect(veredicto(page)).toContainText('Viste la explicación sin responder.');
    await expect(veredicto(page)).toContainText('Respuesta:');
    await expect(veredicto(page)).not.toContainText(/Correcta\.|No es correcta|Elegiste:/);
    await expect(page.locator('.eleccion.correcta')).toHaveCount(0);

    for (const o of p.opciones) {
      await boton(page, 'Volver a intentar').click();
      await sinElegir(page, c);
      await expect(pregunta(page)).toBeFocused();
      await opciones(page).getByRole('radio', { name: o.texto, exact: true }).check();
      await comprobarRespuesta(page).click();
      const eleccion = veredicto(page).locator('.eleccion');
      await expect(eleccion).toContainText(o.texto);
      await expect(eleccion).toContainText(o.explicacion);
      await expect(eleccion.locator('.veredicto')).toHaveText(o.correcta ? 'Correcta.' : 'No es correcta.');
      if (o.correcta) await expect(veredicto(page)).not.toContainText('Respuesta:');
      else await expect(veredicto(page)).toContainText('Respuesta:');
      await expect(paso(page), 'responder no avanza').toHaveValue(String(c.pausa));
    }
  });
}

// ---- 4. Retroceder desde cada paso reconstruye el estado ----
for (const c of nuevos) {
  test(`retroceder y volver a avanzar en cada paso reconstruye el estado: ${c.nombre}`, async ({ page }) => {
    test.slow();
    await abrir(page, ruta(c.capitulo, c.variante));
    const vistos = [await foto(page)];
    for (let p = 1; p <= c.pasos; p += 1) {
      await page.keyboard.press('ArrowRight');
      await expect(paso(page)).toHaveValue(String(p));
      vistos.push(await foto(page));
      await page.keyboard.press('ArrowLeft');
      expect(await foto(page), `atrás desde ${p}`).toEqual(vistos[p - 1]);
      await page.keyboard.press('ArrowRight');
      expect(await foto(page), `otra vez ${p}`).toEqual(vistos[p]);
    }
    for (let p = c.pasos - 1; p >= 0; p -= 1) {
      await boton(page, 'Retroceder').click();
      expect(await foto(page), `repaso ${p}`).toEqual(vistos[p]);
    }
  });
}

test('promedio: el ámbito local aparece con la llamada, desaparece al recibir y vuelve al retroceder', async ({ page }) => {
  await abrir(page, ruta('promedio', 'varias'));
  const dentro = region(page, 'Diagrama').locator('.ambito.dentro [data-nombre]');
  const devuelto = region(page, 'Diagrama').locator('.devuelto code');
  const media = region(page, 'Diagrama').locator('[data-nombre="media"]');
  // [paso, nombres locales, devuelto, existe media]
  const tabla = [[2, 0, '', 0], [3, 1, '', 0], [5, 1, '4.0', 0], [6, 0, '', 1], [5, 1, '4.0', 0], [2, 0, '', 0], [6, 0, '', 1]] as const;
  for (const [p, locales, valor, conMedia] of tabla) {
    await paso(page).fill('7');
    await paso(page).fill(String(p));
    await expect(dentro, `paso ${p}`).toHaveCount(locales);
    if (valor) await expect(devuelto).toHaveText(valor);
    else await expect(devuelto).toHaveCount(0);
    await expect(media).toHaveCount(conMedia);
    await expect(region(page, 'Salida').locator('pre')).toHaveCount(0);
  }
});

test('demoras: la vuelta, el registro, la condición y lo agregado se reconstruyen al saltar hacia atrás', async ({ page }) => {
  await abrir(page, ruta('demoras', 'mayor'));
  const senal = (s: string) => region(page, 'Diagrama').locator(`[data-senal="${s}"] dd`);
  // [paso, registro, condición, agregado]
  const tabla = [
    [5, /minutos = 12 · vuelta 1/, /12 > 10 → verdadero/, /12 en aceptados/],
    [7, /minutos = 8 · vuelta 2/, /8 > 10 → falso/, /ninguno en esta vuelta/],
    [8, /minutos = 10 · vuelta 3/, /10 > 10 · sin evaluar/, /sin decidir/],
    [9, /minutos = 10 · vuelta 3/, /10 > 10 → falso/, /ninguno en esta vuelta/],
  ] as const;
  for (const [p, leido, condicion, agregado] of [...tabla, ...[...tabla].reverse()]) {
    await paso(page).fill('14');
    await expect(senal('leido')).toContainText('ciclo terminado');
    await paso(page).fill(String(p));
    await expect(senal('leido'), `paso ${p}`).toHaveText(leido);
    await expect(senal('condicion'), `paso ${p}`).toHaveText(condicion);
    await expect(senal('agregado'), `paso ${p}`).toHaveText(agregado);
  }
});

test('coordenadas: la línea 2 señala la entrada y la línea 3 la posición pedida', async ({ page }) => {
  for (const [v, clave, posicion] of [['sur-vertical', 'S', 1], ['norte-vertical', 'N', 1], ['sur-horizontal', 'S', 0]] as const) {
    await page.goto('about:blank');
    await abrir(page, ruta('coordenadas', v));
    const diagrama = region(page, 'Diagrama');
    await paso(page).fill('2');
    await expect(diagrama.locator('.entrada.lee .clave')).toContainText(`clave '${clave}'`);
    await expect(diagrama.locator('.tupla .celda.lee')).toHaveCount(0);
    await paso(page).fill('3');
    await expect(diagrama.locator('.tupla .celda.lee')).toHaveCount(1);
    await expect(diagrama.locator('.tupla .celda.lee')).toHaveAttribute('data-celda', String(posicion));
  }
});

// ---- 5. Excepciones del programa, distintas de un fallo del sitio ----
for (const [v, linea, texto, valida] of [
  ['sede-ausente', 2, "KeyError: 'E'", 'norte-vertical'],
  ['posicion-ausente', 3, 'IndexError: tuple index out of range', 'sur-horizontal'],
] as const) {
  test(`${v}: excepción esperada en L${linea} y acción a una consulta válida`, async ({ page }) => {
    const c = caso(`coordenadas/${v}`);
    await abrir(page, ruta('coordenadas', v, 'exploracion'));
    await hastaLaPausa(page, c);
    await revelar(page);
    await hastaElFinal(page, c);
    await expect(paso(page)).toHaveValue(String(linea));
    const fin = region(page, 'Explicación');
    await expect(fin).toContainText('El programa se detuvo');
    await expect(fin).toContainText('Es una excepción esperada del ejemplo, no un fallo del sitio.');
    await expect(page.locator('.excepcion code')).toHaveText(texto);
    await expect(page.getByText('Excepción del programa de ejemplo')).toBeVisible();
    // Un fallo del sitio se anunciaría como alerta.
    await expect(page.getByRole('alert')).toHaveCount(0);
    await expect(region(page, 'Salida').locator('pre')).toHaveCount(0);
    await expect(region(page, 'Diagrama').locator('[data-nombre="valor"]')).toHaveCount(0);
    await expect(region(page, 'Diagrama').locator('[data-nombre="punto"]')).toHaveCount(linea === 2 ? 0 : 1);

    if (await boton(page, 'Ver la idea clave').count()) await boton(page, 'Ver la idea clave').click();
    await expect(principal(page)).toHaveText(SIGUIENTE[c.nombre]![1]);
    await page.waitForTimeout(750);
    await principal(page).click();
    const otra = caso(`coordenadas/${valida}`);
    await esperarCodigo(page, otra.codigo);
    expect(otra.excepcion).toBeNull();
    await hastaLaPausa(page, otra);
    await revelar(page);
    await hastaElFinal(page, otra);
    await expect(region(page, 'Salida').locator('pre')).toHaveText(otra.salida.join('\n'));
    await expect(page.locator('.excepcion code')).toHaveCount(0);
  });
}

// ---- 6. Expresión compacta, solo tras resolver ----
for (const c of casos.filter((x) => definicion(x).expresion)) {
  test(`expresión compacta tras resolver: ${c.nombre}`, async ({ page }) => {
    const e = definicion(c).expresion!;
    await abrir(page, ruta(c.capitulo, c.variante, 'exploracion'));
    const grupo = page.getByRole('group', { name: 'Partes de la línea' });
    await expect(grupo).toHaveCount(0);
    await hastaLaPausa(page, c);
    await expect(grupo, 'con la predicción pendiente').toHaveCount(0);
    for (const t of e.tramos) expect(await page.content()).not.toContain(t.selecciona);
    await revelar(page);
    // Cada tramo es un trozo del programa de esta variante: una clave o un índice de otra no lo sería.
    for (const t of e.tramos) expect(c.codigo.join('\n'), t.codigo).toContain(t.codigo);
    await expect(grupo.getByRole('button')).toHaveText(e.tramos.map((t) => t.codigo));
    for (const t of e.tramos) {
      const b = grupo.getByRole('button', { name: t.codigo, exact: true });
      await b.click();
      await expect(b).toHaveAttribute('aria-pressed', 'true');
      await expect(grupo.getByRole('button', { pressed: true })).toHaveCount(1);
      await expect(page.locator('.expresion [role="status"]')).toHaveText(t.selecciona);
    }
    await expect(paso(page), 'no mueve el programa').toHaveValue(String(c.pausa));
    await hastaElFinal(page, c);
    await expect(grupo).toBeVisible();
  });
}

for (const c of casos.filter((x) => definicion(x).expresion)) {
  test(`expresión en Presentación, entera sin pulsar: ${c.nombre}`, async ({ page }) => {
    const e = definicion(c).expresion!;
    await abrir(page, ruta(c.capitulo, c.variante));
    const lista = page.getByRole('list', { name: 'Partes de la línea' });
    await expect(lista, 'antes del final').toHaveCount(0);
    await paso(page).fill(String(c.pasos));
    await expect(lista).toBeVisible();
    await expect(page.locator('.expresion .intro')).toHaveText(e.intro);
    await expect(lista.getByRole('listitem')).toHaveText(e.tramos.map((t) => `${t.codigo} ${t.selecciona}`));
    for (const li of await lista.getByRole('listitem').all()) await expect(li).toBeVisible();
    await expect(page.locator('.expresion button'), 'no hay nada que pulsar').toHaveCount(0);
  });
}

// ---- 7. Enlaces de los tres modos en una sesión limpia ----
for (const base of BASES) {
  for (const c of nuevos) {
    test(`${base ? 'subruta' : 'raíz'}: enlaces con v en sesión limpia, sin elección: ${c.nombre}`, async ({ context }) => {
      await context.grantPermissions(['clipboard-read', 'clipboard-write']);
      const v = variante(c.nombre);
      for (const [modoCaso, url] of [
        ['exploracion', ruta(c.capitulo, c.variante, 'exploracion', base)],
        ['presentacion', ruta(c.capitulo, c.variante, 'presentacion', base)],
        ['evaluacion', evaluacion(c.capitulo, v.version, base)],
      ] as const) {
        const nueva = await context.newPage();
        await nueva.goto(url);
        await expect(nueva.locator('[data-linea] code')).toHaveText(c.codigo.map((l) => new RegExp(l.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))));
        await expect(nueva).toHaveURL(new RegExp(`/${base}#/caso/${c.capitulo}\\?modo=${modoCaso}&v=${v.version}$`));
        await expect(paso(nueva)).toHaveValue(modoCaso === 'evaluacion' ? String(c.pausa) : '0');
        await expect(nueva.getByRole('radio', { checked: true, name: /./ }).and(nueva.locator('[name="prediccion"]'))).toHaveCount(0);
        await expect(nueva.locator('.eleccion')).toHaveCount(0);
        await copiarEnlace(nueva);
        await expect.poll(() => nueva.evaluate(() => navigator.clipboard.readText())).toBe(nueva.url());
        await nueva.close();
      }
    });
  }
}

// ---- 8. Recarga en la pausa y tras responder ----
for (const c of [caso('coordenadas/posicion-ausente'), caso('demoras/mayor'), caso('promedio/varias')]) {
  for (const modoCaso of ['exploracion', 'evaluacion'] as const) {
    test(`recargar no cambia de paso ni de vuelta (${modoCaso}): ${c.nombre}`, async ({ page }) => {
      const p = definicion(c).prediccion;
      await abrir(page, modoCaso === 'evaluacion' ? evaluacion(c.capitulo, variante(c.nombre).version) : ruta(c.capitulo, c.variante, modoCaso));
      if (modoCaso === 'exploracion') await hastaLaPausa(page, c);
      await opciones(page).getByRole('radio', { name: p.opciones[1]!.texto, exact: true }).check();
      await boton(page, 'Pedir una pista').click();
      const enPausa = await foto(page);
      expect(enPausa.contador).toBe(contadorDe(c, c.pausa));
      await page.reload();
      await expect(opciones(page).getByRole('radio', { name: p.opciones[1]!.texto, exact: true })).toBeChecked();
      await expect(veredicto(page)).toContainText(`Pista 1 de ${p.pistas.length}`);
      await expect(veredicto(page)).not.toContainText(/Correcta\.|No es correcta|Respuesta:/);
      expect(await foto(page)).toEqual(enPausa);

      await comprobarRespuesta(page).click();
      await expect(veredicto(page)).toContainText('Elegiste:');
      const respondida = await veredicto(page).locator('.eleccion').innerText();
      await page.reload();
      await expect(veredicto(page).locator('.eleccion')).toHaveText(respondida.replace(/\s+/g, ' '), { useInnerText: true });
      expect(await foto(page)).toEqual(enPausa);

      // Más adelante, también dentro de una vuelta o de la llamada.
      const hasta = Math.min(c.pausa + 2, c.pasos);
      for (let n = c.pausa + 1; n <= hasta; n += 1) await avanzarA(page, c, n);
      const despues = await foto(page);
      expect(despues.contador).toBe(contadorDe(c, hasta));
      await page.reload();
      await expect(paso(page)).toHaveValue(String(hasta));
      expect(await foto(page)).toEqual(despues);
    });
  }
}

// ---- 9. Origen y salida de la autoevaluación ----
for (const c of [caso('coordenadas/sur-vertical'), caso('demoras/mayor'), caso('promedio/varias')]) {
  test(`autoevaluarse y salir devuelve al punto de origen: ${c.nombre}`, async ({ page }) => {
    await abrir(page, ruta(c.capitulo, c.variante, 'exploracion'));
    await avanzarA(page, c, 1);
    const origen = c.pausa > 1 ? 2 : 1;
    if (origen === 2) await avanzarA(page, c, 2);
    const antes = await foto(page);
    await iniciar(page);
    await expect(paso(page), 'abre en la predicción').toHaveValue(String(c.pausa));
    await expect(paso(page)).toHaveAttribute('max', String(maximoPendiente(c)));
    await expect(opciones(page).getByRole('radio', { checked: true })).toHaveCount(0);
    await opciones(page).getByRole('radio').first().check();
    await boton(page, 'Volver a estudiar').click();
    await expect(page).toHaveURL(/modo=exploracion&v=\d\d$/);
    await expect(paso(page)).toHaveValue(String(origen));
    expect(await foto(page)).toEqual(antes);
  });
}

// ---- 10. La compuerta: ningún control pasa de la pausa ----
for (const c of nuevos) {
  for (const modoCaso of ['exploracion', 'evaluacion'] as const) {
    test(`teclado, deslizador y reproducción no cruzan la pausa (${modoCaso}): ${c.nombre}`, async ({ page }) => {
      await page.clock.install();
      await abrir(page, modoCaso === 'evaluacion' ? evaluacion(c.capitulo, variante(c.nombre).version) : ruta(c.capitulo, c.variante, modoCaso));
      const quieto = async (que: string) => {
        await expect(paso(page), que).toHaveValue(String(c.pausa));
        await expect(page.locator('.eleccion'), que).toHaveCount(0);
        await esperarSalida(page, c, c.pausa, `${que}: salida`);
        await expect(page.getByRole('button', { name: /^Comparar con/ }), que).toHaveCount(0);
        await expect(paso(page), que).toHaveAttribute('max', String(maximoPendiente(c)));
      };
      await paso(page).fill('0');
      // Desde el principio, la reproducción se detiene sola en la pausa.
      await boton(page, 'Reproducir').click();
      for (let i = 0; i < c.pausa + 3; i += 1) await page.clock.runFor(20_000);
      await quieto('reproducción');
      await expect(boton(page, 'Reproducir')).toHaveAttribute('aria-disabled', 'true');
      await boton(page, 'Reproducir').click({ force: true });
      await page.clock.runFor(60_000);
      await quieto('reproducir inhabilitado');

      await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
      for (const tecla of ['ArrowRight', 'ArrowRight', 'Space', 'Enter']) await page.keyboard.press(tecla);
      await page.clock.runFor(60_000);
      await quieto('atajos');
      await paso(page).focus();
      for (const tecla of ['End', 'PageUp', 'ArrowUp', 'ArrowRight']) await page.keyboard.press(tecla);
      await quieto('teclado en el deslizador');
      await paso(page).fill(String(maximoPendiente(c)));
      await quieto('deslizador al máximo');
      await page.keyboard.press('Home');
      await expect(paso(page)).toHaveValue('0');
      await page.keyboard.press('End');
      await quieto('Inicio y Fin');
      await opciones(page).getByRole('radio').first().focus();
      for (const tecla of ['Space', 'ArrowDown', 'ArrowRight']) await page.keyboard.press(tecla);
      await quieto('dentro de las opciones');
    });
  }
}

/** Todo lo observable de un paso sin lo que el propio programa ya muestra (el signo de la línea 4). */
async function huella(page: Page) {
  await reposar(page);
  const neutro = (t: string) => t.replace(/>=/g, '>').replace(/\s+/g, ' ');
  return {
    diagrama: neutro(await region(page, 'Diagrama').innerText()),
    lector: neutro((await region(page, 'Diagrama').locator('p.sr-only').first().textContent())!),
    anuncio: neutro((await page.locator('main > p.sr-only').textContent())!),
    contador: await paso(page).getAttribute('aria-valuetext'),
    max: await paso(page).getAttribute('max'),
    accion: await principal(page).innerText(),
    metricas: await page.locator('[data-metrica]').count(),
    cajas: await page.evaluate(() =>
      [...document.querySelectorAll('[aria-label="Pregunta"], [data-linea], [aria-label="Diagrama"], [aria-label="Salida"], .decision, .lienzo, .principal, input[type="range"]')]
        .map((e) => {
          const r = e.getBoundingClientRect();
          return [e.getAttribute('aria-label') ?? e.getAttribute('data-linea') ?? e.className, Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)].join(' ');
        }),
    ),
  };
}
for (const [ancho, alto] of [[1280, 720], [390, 844], [320, 640]] as const) {
  test(`demoras 01 y 02 son indistinguibles en cada paso hasta la pausa a ${ancho}px`, { tag: '@critico' }, async ({ page }) => {
    await page.setViewportSize({ width: ancho, height: alto });
    const de = async (v: string) => {
      await page.goto('about:blank');
      await abrir(page, ruta('demoras', v, 'exploracion'));
      const huellas = [await huella(page)];
      for (let p = 1; p <= 8; p += 1) {
        await page.keyboard.press('ArrowRight');
        await expect(paso(page)).toHaveValue(String(p));
        await page.evaluate(() => window.scrollTo(0, 0));
        huellas.push(await huella(page));
      }
      await page.evaluate(() => sessionStorage.clear());
      return huellas;
    };
    const [a, b] = [await de('mayor'), await de('mayor-igual')];
    for (let p = 0; p <= 8; p += 1) expect.soft(b[p], `paso ${p}`).toEqual(a[p]);
  });
}

test('en Presentación la acción de «recibir» dice «Volver a la línea 6» y lleva a ella', async ({ page }) => {
  const c = caso('promedio/ninguna');
  await abrir(page, ruta('promedio', 'ninguna'));
  await paso(page).fill('5');
  await expect(principal(page)).toHaveText(rotuloAvance(c, 6));
  await expect(principal(page)).toHaveText('Volver a la línea 6');
  await principal(page).click();
  expect(await lineaActiva(page)).toEqual(['L6']);
  await expect(region(page, 'Diagrama').locator('[data-nombre="media"]')).toContainText('None');
  await expect(region(page, 'Salida').locator('pre')).toHaveCount(0);
});
